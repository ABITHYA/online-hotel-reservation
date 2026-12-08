
import "server-only";
import crypto from "node:crypto";
import { AppError } from "@/lib/utils/errors";
import { verifyOfferToken } from "@/lib/security/offerToken";
import { encryptField, hashField } from "@/lib/security/fieldCrypto";
import { LITEAPI_PREBOOK_USE_PAYMENT_SDK } from "@/lib/services/booking/payment-architecture.mjs";
import {
  prebookOffer,
  checkValidatedToken,
  comparePrebookTerms,
  extractPrebookTerms,
} from "@/lib/services/liteapi/prebook";
import {
  claimPrebook,
  getPrebookForUser,
  markPrebookActive,
  markPrebookFailed,
  expirePrebook,
  confirmPrebook
} from "@/lib/db/prebooks.repo";

// PROVISIONAL: replace with measured supplier prebook validity
export const PREBOOK_TTL_SECONDS = 10 * 60;
const STALE_CREATING_MS = 2 * 60 * 1000;

const isPast = (ts) => Boolean(ts) && new Date(ts).getTime() <= Date.now();

// What the browser may see: never supplier IDs, encrypted values or raw responses
export function toPublicPrebook(row) {
  const snap = row.snapshot ?? {};
  const finalTerms = extractPrebookTerms(row.supplier_response);
  const supplierTotal = finalTerms
    ? { amount: finalTerms.total, currency: finalTerms.currency }
    : snap.price?.supplierTotal ?? null;

  return {
    id: row.id,
    status: row.status,
    requiresConfirmation: row.status === "needs_confirmation",
    changes: Array.isArray(row.changes) ? row.changes : [],
    previousPrice: snap.price?.supplierTotal ?? null,
    expiresAt: row.expires_at,
    hotelId: row.hotel_supplier_id,
    stay: row.stay,
    rooms: (snap.rooms ?? []).map((r) => ({
      occupancyNumber: r.occupancyNumber,
      name: r.name,
      boardName: r.boardName,
      adults: r.adults,
      childrenAges: r.childrenAges,
      refundableTag: r.refundableTag,
      cancellationPolicies: r.policies
    })),
    price: snap.price ? { ...snap.price, supplierTotal } : null,
    cancellationTerms: finalTerms?.rooms ?? null,
    createdAt: row.created_at
  };
}

// Owner-only read with lazy expiry
export async function getOwnedPrebook(id, user) {
  let row = await getPrebookForUser(id, user.id);

  if (!row) {
    throw new AppError("PREBOOK_NOT_FOUND", "Reservation not found", 404);
  }

  if (
    (row.status === "active" || row.status === "needs_confirmation") &&
    isPast(row.expires_at)
  ) {
    row = (await expirePrebook(row.id)) ?? {
      ...row,
      status: "expired"
    };
  }

  return row;
}

// Resolve an existing request using the same validated token
async function resolveExisting(row) {
  if (
    (row.status === "active" || row.status === "needs_confirmation") &&
    isPast(row.expires_at)
  ) {
    await expirePrebook(row.id);

    throw new AppError(
      "PREBOOK_EXPIRED",
      "This reservation hold has expired. Please validate the offer again",
      409
    );
  }

  if (row.status === "active" || row.status === "needs_confirmation") {
    return row;
  }

  if (row.status === "creating") {
    if (
      Date.now() - new Date(row.created_at).getTime() >
      STALE_CREATING_MS
    ) {
      await markPrebookFailed(row.id, {
        code: "STALE",
        message: "Reservation attempt did not finish"
      });

      throw new AppError(
        "PREBOOK_FAILED",
        "The earlier attempt did not finish. Please validate the offer again",
        409
      );
    }

    throw new AppError(
      "PREBOOK_IN_PROGRESS",
      "This reservation is already being created",
      409
    );
  }

  if (row.status === "failed") {
    throw new AppError(
      "PREBOOK_FAILED",
      "The earlier attempt failed. Please validate the offer again",
      409,
      { failureCode: row.failure_code }
    );
  }

  throw new AppError(
    row.status === "consumed" ? "PREBOOK_CONSUMED" : "PREBOOK_EXPIRED",
    "This reservation can no longer be used. Please validate the offer again",
    409
  );
}

export async function createPrebook({ user, offerToken, acceptChange }) {
  const payload = verifyOfferToken(offerToken);

  checkValidatedToken(payload, { acceptChange });

  const snapshot = payload.snapshot;
  const tokenHash = crypto
    .createHash("sha256")
    .update(offerToken)
    .digest("hex");

  // Unique user + token hash prevents duplicate supplier prebooks
  const { prebook: row, created } = await claimPrebook({
    user_id: user.id,
    offer_token_hash: tokenHash,
    hotel_supplier_id: payload.hotelId,
    stay: payload.stay,
    snapshot,
    currency: snapshot.price.supplierTotal.currency ?? null,
    supplier_total: snapshot.price.supplierTotal.amount,
    requires_confirmation: Boolean(payload.confirmRequired)
  });

  if (!created) {
    return {
      prebook: await resolveExisting(row),
      created: false
    };
  }

  let result;

  try {
    result = await prebookOffer({
      offerId: snapshot.offerId,
      usePaymentSdk: LITEAPI_PREBOOK_USE_PAYMENT_SDK
    });
  } catch (e) {
    await markPrebookFailed(row.id, {
      code: e?.code,
      message: e?.message
    }).catch(() => null);

    throw e;
  }

  const verification = comparePrebookTerms(snapshot, result.terms);
  const needsConfirmation = verification.changes.length > 0;

  const expiresAt = new Date(
    Date.now() + PREBOOK_TTL_SECONDS * 1000
  ).toISOString();

  let updated;

  try {
    updated = await markPrebookActive(
      row.id,
      needsConfirmation ? "needs_confirmation" : "active",
      {
        supplier_prebook_id: result.prebookId,

        transaction_id_enc: result.transactionId
          ? encryptField(
              result.transactionId,
              `prebooks|transaction_id|${row.id}`
            )
          : null,

        transaction_id_hash: result.transactionId
          ? hashField(result.transactionId)
          : null,

        supplier_response: result.sanitized,
        changes: verification.changes,
        requires_confirmation: needsConfirmation,
        supplier_total: result.terms.total,
        currency: result.terms.currency,

        confirmed_at: payload.confirmRequired && !needsConfirmation
          ? new Date().toISOString()
          : null,

        expires_at: expiresAt
      }
    );
  } catch (e) {
    // Supplier prebook exists, but saving it failed
    console.error("[prebook] saved nothing after supplier success", e?.code);

    throw new AppError(
      "PREBOOK_PERSIST_FAILED",
      "We could not save your reservation. Please try again",
      500
    );
  }

  if (!updated) {
    throw new AppError(
      "PREBOOK_STATE_CONFLICT",
      "The reservation changed while it was being created",
      409
    );
  }

  return {
    prebook: updated,
    created: true
  };
}

export async function acceptPrebookChanges({ id, user }) {
  const row = await getOwnedPrebook(id, user);

  if (row.status === "active" && row.confirmed_at) {
    return row;
  }

  if (row.status !== "needs_confirmation") {
    throw new AppError(
      "NOTHING_TO_CONFIRM",
      "There is nothing to confirm for this reservation",
      409,
      { status: row.status }
    );
  }

  const updated = await confirmPrebook(row.id, user.id);

  if (!updated) {
    throw new AppError(
      "PREBOOK_STATE_CONFLICT",
      "The reservation changed. Please reload it",
      409
    );
  }

  return updated;
}
