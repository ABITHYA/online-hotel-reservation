import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { AppError } from "@/lib/utils/errors";

const T = "payments";

function fail(error, msg = "Database error") {
  console.error("[db:payments]", error.code, error.message);
  return new AppError("DB_ERROR", msg, 500);
}

export async function insertPayment(row) {
  const { data, error } = await getSupabaseAdmin().from(T).insert(row).select().single();
  if (error) {
    if (error.code === "23505") throw new AppError("DUPLICATE", "Payment already exists", 409);
    throw fail(error, "Could not create payment record");
  }
  return data;
}

export async function getPaymentByOrderId(orderId) {
  const { data, error } = await getSupabaseAdmin()
    .from(T)
    .select("*")
    .eq("razorpay_order_id", orderId)
    .maybeSingle();
  if (error) throw fail(error);
  return data;
}

// Reuse an open order instead of creating a second one (duplicate-payment prevention)
export async function getOpenPaymentForBooking(bookingId) {
  const { data, error } = await getSupabaseAdmin()
    .from(T)
    .select("*")
    .eq("booking_id", bookingId)
    .in("status", ["created", "attempted"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw fail(error);
  return data;
}

export async function getPaidPaymentForBooking(bookingId) {
  const { data, error } = await getSupabaseAdmin()
    .from(T)
    .select("*")
    .eq("booking_id", bookingId)
    .eq("status", "paid")
    .limit(1)
    .maybeSingle();
  if (error) throw fail(error);
  return data;
}

function rpcRow(data, message) {
  const rows = Array.isArray(data) ? data : data ? [data] : [];
  if (rows.length !== 1 || !rows[0] || typeof rows[0] !== "object") {
    throw new AppError("DB_ERROR", message, 500);
  }
  return rows[0];
}

export async function claimPaymentOrder({
  bookingId,
  userId,
  leaseToken,
  leaseSeconds = 120,
}) {
  const { data, error } = await getSupabaseAdmin().rpc("claim_payment_order", {
    p_booking_id: bookingId,
    p_user_id: userId,
    p_lease_token: leaseToken,
    p_lease_seconds: leaseSeconds,
  });
  if (error) throw fail(error, "Could not acquire payment order claim");
  return rpcRow(data, "Could not acquire payment order claim");
}

export async function recoverPaymentOrderClaim(bookingId) {
  const { data, error } = await getSupabaseAdmin().rpc(
    "recover_payment_order_claim",
    { p_booking_id: bookingId }
  );
  if (error) throw fail(error, "Could not inspect payment order claim");
  return rpcRow(data, "Could not inspect payment order claim");
}

export async function renewPaymentOrderClaim(
  bookingId,
  leaseToken,
  leaseSeconds = 120
) {
  const { data, error } = await getSupabaseAdmin().rpc(
    "renew_payment_order_claim",
    {
      p_booking_id: bookingId,
      p_lease_token: leaseToken,
      p_lease_seconds: leaseSeconds,
    }
  );
  if (error) throw fail(error, "Could not renew payment order claim");
  if (typeof data !== "string" || !Number.isFinite(Date.parse(data))) {
    throw new AppError("DB_ERROR", "Could not renew payment order claim", 500);
  }
  return data;
}

export async function finalizePaymentOrderClaim({
  bookingId,
  userId,
  leaseToken,
  orderId,
  receipt,
  amountPaise,
  currency,
  providerStatus,
}) {
  const { data, error } = await getSupabaseAdmin().rpc(
    "finalize_payment_order_claim",
    {
      p_booking_id: bookingId,
      p_user_id: userId,
      p_lease_token: leaseToken,
      p_razorpay_order_id: orderId,
      p_receipt: receipt,
      p_amount_paise: amountPaise,
      p_currency: currency,
      p_provider_status: providerStatus,
    }
  );
  if (error) throw fail(error, "Could not finalize payment order claim");
  return rpcRow(data, "Could not finalize payment order claim");
}

export async function validatePaymentOrderForCheckout({
  bookingId,
  userId,
  orderId,
  receipt,
  amountPaise,
  currency,
  providerStatus,
}) {
  const { data, error } = await getSupabaseAdmin().rpc(
    "validate_payment_order_for_checkout",
    {
      p_booking_id: bookingId,
      p_user_id: userId,
      p_razorpay_order_id: orderId,
      p_receipt: receipt,
      p_amount_paise: amountPaise,
      p_currency: currency,
      p_provider_status: providerStatus,
    }
  );
  if (error) throw fail(error, "Could not validate payment order");
  return data === true;
}

// Returns a creating claim to "rejected" so the next attempt may create the
// order. Only for a definitive outcome where an exact-receipt lookup completed
// and found no provider order; the RPC re-checks the lease and payment rows.
export async function releasePaymentOrderClaimAfterRejection({
  bookingId,
  leaseToken,
  receipt,
  reason,
}) {
  const { data, error } = await getSupabaseAdmin().rpc(
    "release_payment_order_claim_after_rejection",
    {
      p_booking_id: bookingId,
      p_lease_token: leaseToken,
      p_lookup_receipt: receipt,
      p_lookup_completed: true,
      p_provider_order_count: 0,
      p_reason: reason,
    }
  );
  if (error) throw fail(error, "Could not release payment order claim");
  return rpcRow(data, "Could not release payment order claim");
}

export async function markPaymentOrderClaimNeedsReview({
  bookingId,
  leaseToken,
  reason,
  orderId = null,
}) {
  const { data, error } = await getSupabaseAdmin().rpc(
    "mark_payment_order_claim_needs_review",
    {
      p_booking_id: bookingId,
      p_lease_token: leaseToken,
      p_reason: reason,
      p_razorpay_order_id: orderId,
    }
  );
  if (error) throw fail(error, "Could not mark payment order for review");
  return data;
}

/**
 * Marks paid exactly once. Returns the row if THIS call made the change,
 * or null if it was already paid (safe for repeated verify/webhook calls).
 */
export async function markPaymentPaid(orderId, { paymentId, method, via }) {
  const { data, error } = await getSupabaseAdmin()
    .from(T)
    .update({
      status: "paid",
      razorpay_payment_id: paymentId,
      method: method ?? null,
      verified_via: via,
      verified_at: new Date().toISOString(),
      failure_code: null,
      failure_description: null,
    })
    .eq("razorpay_order_id", orderId)
    .in("status", ["created", "attempted", "failed"])
    .select()
    .maybeSingle();
  if (error) {
    if (error.code === "23505") throw new AppError("DUPLICATE", "Payment id already used", 409);
    throw fail(error, "Could not update payment");
  }
  return data;
}

// Never overwrites a paid payment
export async function markPaymentFailed(orderId, { code, description, paymentId } = {}) {
  const { data, error } = await getSupabaseAdmin()
    .from(T)
    .update({
      status: "failed",
      failure_code: code ?? null,
      failure_description: description ? String(description).slice(0, 300) : null,
      ...(paymentId ? { razorpay_payment_id: paymentId } : {}),
    })
    .eq("razorpay_order_id", orderId)
    .in("status", ["created", "attempted"])
    .select()
    .maybeSingle();
  if (error?.code === "23505") {
    const existing = await getPaymentByOrderId(orderId);
    if (existing?.razorpay_payment_id === paymentId) return existing;
    throw new AppError("DUPLICATE", "Payment id already used", 409);
  }
  if (error) throw fail(error, "Could not update payment");
  return data ?? null;
}
export async function confirmBookingPayment({
  orderId,
  paymentId,
  method,
  via,
}) {
  const { data, error } = await getSupabaseAdmin().rpc(
    "confirm_booking_payment",
    {
      p_order_id: orderId,
      p_payment_id: paymentId,
      p_method: method ?? null,
      p_via: via,
    }
  );

  if (error) {
    throw fail(error, "Could not confirm booking payment");
  }

  return data === true;
}
