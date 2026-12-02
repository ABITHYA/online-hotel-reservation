
import "server-only";

import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { AppError } from "@/lib/utils/errors";

const T = "bookings";

function dbError(error, message = "Database error") {
  console.error("[db:bookings]", error.code, error.message);
  return new AppError("DB_ERROR", message, 500);
}

// Create a booking. The database's unique idempotency constraint
// prevents duplicate bookings for the same user and request key.
export async function createBooking(row) {
  const { data, error } = await getSupabaseAdmin()
    .from(T)
    .insert(row)
    .select()
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new AppError(
        "DUPLICATE_BOOKING",
        "This booking request has already been submitted",
        409
      );
    }

    throw dbError(error, "Could not create booking");
  }

  return data;
}

// Owner-only lookup.
export async function getBookingForUser(id, userId) {
  const { data, error } = await getSupabaseAdmin()
    .from(T)
    .select("*")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw dbError(error, "Could not load booking");

  return data;
}
// Owner-only lookup using the public booking reference.
export async function getBookingByReferenceForUser(reference, userId) {
  const { data, error } = await getSupabaseAdmin()
    .from(T)
    .select("*")
    .eq("reference", reference)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw dbError(error, "Could not load booking");

  return data;
}
// Internal server-side lookup.
// Call only after authorization or within trusted server workflows.
export async function getBookingById(id) {
  const { data, error } = await getSupabaseAdmin()
    .from(T)
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw dbError(error, "Could not load booking");

  return data;
}

// Find a booking by its idempotency key.
export async function getBookingByIdempotencyKey(userId, key) {
  const { data, error } = await getSupabaseAdmin()
    .from(T)
    .select("*")
    .eq("user_id", userId)
    .eq("idempotency_key", key)
    .maybeSingle();

  if (error) throw dbError(error, "Could not load booking");

  return data;
}

// Use the database RPC so status changes and booking events
// are recorded atomically.
export async function transitionBooking(
  id,
  from,
  to,
  { note = null, failureReason = null } = {}
) {
  const { data, error } = await getSupabaseAdmin().rpc(
    "transition_booking",
    {
      p_id: id,
      p_from: Array.isArray(from) ? from : [from],
      p_to: to,
      p_note: note,
      p_failure_reason: failureReason,
    }
  );

  if (error) {
    throw dbError(error, "Could not update booking status");
  }

  return Array.isArray(data) ? data[0] ?? null : data ?? null;
}

// Update supplier information only while the booking is in
// an appropriate processing state.
export async function updateSupplierBooking(id, fields) {
  const allowed = new Set([
    "supplier_status",
    "supplier_booking_id",
    "supplier_confirmed_at",
    "supplier_last_error",
    "supplier_status",
  ]);

  const invalid = Object.keys(fields).filter((key) => !allowed.has(key));

  if (invalid.length) {
    throw new AppError(
      "INVALID_UPDATE",
      "Invalid supplier booking update",
      500
    );
  }

  const { data, error } = await getSupabaseAdmin()
    .from(T)
    .update({
      ...fields,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .in("status", ["payment_verified", "confirming", "needs_review"])
    .select()
    .maybeSingle();

  if (error) throw dbError(error, "Could not update supplier booking");

  return data ?? null;
}
