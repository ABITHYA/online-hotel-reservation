
import "server-only";

import { liteapiRequest } from "./client";
import { AppError } from "@/lib/utils/errors";
import { extractPrebookTerms, PREBOOK_PATHS, readPath } from "./prebook-terms.mjs";

export { PREBOOK_PATHS, readPath };

const DROP_KEY = /^(secretKey|transactionId)$|secret|password/i;

export function findString(value, key, depth = 0) {
  if (!value || typeof value !== "object" || depth > 8) return null;

  if (typeof value[key] === "string" && value[key].trim() !== "") {
    return value[key];
  }

  for (const v of Object.values(value)) {
    const found = findString(v, key, depth + 1);
    if (found) return found;
  }

  return null;
}

// A copy safe to store: secrets and transaction ID are removed everywhere
export function sanitizeResponse(value, depth = 0) {
  if (depth > 10) return null;

  if (Array.isArray(value)) {
    return value.slice(0, 50).map((v) => sanitizeResponse(v, depth + 1));
  }

  if (value && typeof value === "object") {
    const out = {};

    for (const [k, v] of Object.entries(value)) {
      if (DROP_KEY.test(k)) continue;
      out[k] = sanitizeResponse(v, depth + 1);
    }

    return out;
  }

  return typeof value === "string" && value.length > 500
    ? value.slice(0, 500)
    : value;
}

// The token must be validated, and changed terms must be explicitly accepted
export function checkValidatedToken(payload, { acceptChange = false } = {}) {
  const snapshot = payload?.snapshot;

  if (
    payload?.kind !== "validated" ||
    !payload.hotelId ||
    !payload.stay ||
    typeof snapshot?.offerId !== "string" ||
    !snapshot?.price?.supplierTotal
  ) {
    throw new AppError(
      "VALIDATED_TOKEN_REQUIRED",
      "Please validate this offer before reserving it",
      400
    );
  }

  if (payload.confirmRequired === true && acceptChange !== true) {
    throw new AppError(
      "CONFIRMATION_REQUIRED",
      "The price or terms changed. Please review and confirm the new offer",
      409,
      {
        previousTotal: payload.previousTotal ?? null,
        currentTotal: snapshot.price.supplierTotal
      }
    );
  }
}

export function normalizePrebookResponse(raw, paths = PREBOOK_PATHS) {
  const invalid = () =>
    new AppError(
      "SUPPLIER_INVALID_RESPONSE",
      "Hotel supplier returned an unexpected response",
      502
    );

  if (!raw || typeof raw !== "object") throw invalid();

  // LiteAPI can report problems inside an HTTP 200 body
  if (raw.error) {
    const err = new AppError(
      "OFFER_UNAVAILABLE",
      "This room is no longer available. Please search again",
      409
    );

    err.supplierCode = Number(raw.error?.code) || null;
    throw err;
  }

  const prebookId = findString(raw, "prebookId");
  if (!prebookId) throw invalid();

  const terms = extractPrebookTerms(raw, paths);
  if (paths?.total && !terms) {
    throw invalid();
  }

  return {
    prebookId,
    transactionId: findString(raw, "transactionId"),
    secretKey: findString(raw, "secretKey"),
    sanitized: sanitizeResponse(raw),
    terms
  };
}

// Compares supplier price, if configured, with the validated snapshot
export function comparePrebookTerms(snapshot, terms) {
  if (
    !terms ||
    !Number.isFinite(terms.total) ||
    terms.total <= 0 ||
    typeof terms.currency !== "string" ||
    !/^[A-Z]{3}$/.test(terms.currency)
  ) {
    return { verified: false, changes: [] };
  }

  const expected = snapshot.price.supplierTotal;
  const changes = [];

  if (terms.currency && terms.currency !== expected.currency) {
    changes.push("currency");
  }

  if (Math.round(terms.total * 100) !== Math.round(expected.amount * 100)) {
    changes.push("price");
  }

  return { verified: true, changes };
}

// POST /rates/prebook with { offerId, usePaymentSdk }
export async function prebookOffer({ offerId, usePaymentSdk }) {
  const timeoutMs = Number(process.env.LITEAPI_PREBOOK_TIMEOUT_MS) || 30000;

  let raw;

  try {
    raw = await liteapiRequest({
      service: "book",
      method: "POST",
      path: "/rates/prebook",
      body: { offerId, usePaymentSdk },
      timeoutMs
    });
  } catch (e) {
    if (
      e?.code === "SUPPLIER_REJECTED" ||
      e?.code === "SUPPLIER_NOT_FOUND"
    ) {
      throw new AppError(
        "OFFER_UNAVAILABLE",
        "This room is no longer available. Please search again",
        409
      );
    }

    throw e;
  }

  return normalizePrebookResponse(raw);
}
