
import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { AppError } from "@/lib/utils/errors";

const T = "prebooks";

// Columns a guarded update may change (status is set separately)
const WRITABLE = new Set([
  "supplier_prebook_id",
  "transaction_id_enc",
  "transaction_id_hash",
  "supplier_response",
  "changes",
  "requires_confirmation",
  "confirmed_at",
  "expires_at",
  "supplier_total",
  "currency",
  "failure_code",
  "failure_message",
]);

function dbError(error, message = "Database error") {
  console.error("[db:prebooks]", error.code, error.message);
  return new AppError("DB_ERROR", message, 500);
}

// Inserts a 'creating' row. A repeat of the same validated token returns the existing row instead.
export async function claimPrebook(row) {
  const { data, error } = await getSupabaseAdmin()
    .from(T)
    .insert(row)
    .select()
    .single();

  if (!error) return { prebook: data, created: true };

  if (
    error.code === "23505" &&
    error.message.includes("prebooks_user_token_uk")
  ) {
    const existing = await getPrebookByTokenHash(
      row.user_id,
      row.offer_token_hash
    );

    if (existing) return { prebook: existing, created: false };
  }

  throw dbError(error, "Could not start the reservation");
}

export async function getPrebookByTokenHash(userId, hash) {
  const { data, error } = await getSupabaseAdmin()
    .from(T)
    .select("*")
    .eq("user_id", userId)
    .eq("offer_token_hash", hash)
    .maybeSingle();

  if (error) throw dbError(error);
  return data;
}

// Owner-only: returns null for a missing row AND for someone else's row
export async function getPrebookForUser(id, userId) {
  const { data, error } = await getSupabaseAdmin()
    .from(T)
    .select("*")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw dbError(error);
  return data;
}

// Internal use by services that already proved ownership
export async function getPrebookById(id) {
  const { data, error } = await getSupabaseAdmin()
    .from(T)
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw dbError(error);
  return data;
}

/**
 * Guarded state change in ONE atomic UPDATE ... WHERE status IN (from).
 * Returns the updated row, or null if the row was not in an allowed state.
 */
export async function transitionPrebook(id, from, to, extra = {}) {
  const bad = Object.keys(extra).filter((k) => !WRITABLE.has(k));

  if (bad.length) {
    throw new AppError(
      "INVALID_UPDATE",
      "Invalid reservation update",
      500
    );
  }

  const { data, error } = await getSupabaseAdmin()
    .from(T)
    .update({ status: to, ...extra })
    .eq("id", id)
    .in("status", Array.isArray(from) ? from : [from])
    .select()
    .maybeSingle();

  if (error) {
    if (error.code === "23505") {
      throw new AppError(
        "DUPLICATE",
        "Duplicate supplier reference",
        409
      );
    }

    throw dbError(error, "Could not update the reservation");
  }

  return data ?? null;
}

export const markPrebookActive = (id, status, fields) =>
  transitionPrebook(id, "creating", status, fields);

export const markPrebookFailed = (id, { code, message }) =>
  transitionPrebook(id, "creating", "failed", {
    failure_code: String(code ?? "UNKNOWN").slice(0, 80),
    failure_message: String(message ?? "").slice(0, 200),
  });

// Expiry also removes the encrypted payment reference
export const expirePrebook = (id) =>
  transitionPrebook(
    id,
    ["creating", "active", "needs_confirmation"],
    "expired",
    { transaction_id_enc: null }
  );

// Owner accepts a changed offer
export async function confirmPrebook(id, userId) {
  const { data, error } = await getSupabaseAdmin()
    .from(T)
    .update({
      status: "active",
      confirmed_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("user_id", userId)
    .eq("status", "needs_confirmation")
    .select()
    .maybeSingle();

  if (error) {
    throw dbError(error, "Could not confirm the reservation");
  }

  return data ?? null;
}

// Removes the encrypted payment reference once it is no longer needed (the hash stays)
export async function scrubPrebookSecrets(id) {
  const { error } = await getSupabaseAdmin()
    .from(T)
    .update({ transaction_id_enc: null })
    .eq("id", id);

  if (error) throw dbError(error);
}
