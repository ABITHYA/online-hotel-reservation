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
  if (error && error.code !== "23505") throw fail(error, "Could not update payment");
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