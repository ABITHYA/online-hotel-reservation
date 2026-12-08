import "server-only";

import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { AppError } from "@/lib/utils/errors";

function fail(error, message = "Could not process refund") {
  if (error?.code === "55000") {
    return new AppError("REFUND_NOT_ELIGIBLE", "This booking is not eligible for a refund through this workflow", 409);
  }
  if (error?.code === "42501") {
    return new AppError("FORBIDDEN", "Administrator access is required", 403);
  }
  if (error?.code === "P0002") {
    return new AppError("BOOKING_NOT_FOUND", "Booking not found", 404);
  }
  console.error("[db:booking_refunds]", error?.code, error?.message);
  return new AppError("DB_ERROR", message, 500);
}

function oneRow(data, message) {
  const rows = Array.isArray(data) ? data : data ? [data] : [];
  if (rows.length !== 1 || !rows[0]) throw new AppError("DB_ERROR", message, 500);
  return rows[0];
}

function mapRefund(row) {
  if (!row) return null;
  return {
    id: row.refund_id ?? row.id,
    bookingId: row.booking_id,
    paymentId: row.payment_id,
    razorpayPaymentId: row.razorpay_payment_id,
    razorpayRefundId: row.razorpay_refund_id,
    amountPaise: Number(row.amount_paise),
    currency: String(row.currency ?? "").trim(),
    status: row.refund_status ?? row.status,
    idempotencyKey: row.idempotency_key,
    token: row.processing_token,
    leaseExpiresAt: row.lease_expires_at,
    failureCode: row.failure_code,
    failureDescription: row.failure_description,
  };
}

export async function claimBookingRefund({ bookingId, adminId, idempotencyKey, token, leaseSeconds = 120 }) {
  const { data, error } = await getSupabaseAdmin().rpc("claim_booking_refund", {
    p_booking_id: bookingId,
    p_admin_user_id: adminId,
    p_idempotency_key: idempotencyKey,
    p_processing_token: token,
    p_lease_seconds: leaseSeconds,
  });
  if (error) throw fail(error);
  const row = oneRow(data, "Could not claim refund request");
  return {
    acquired: row.acquired === true,
    requestMatches: row.request_matches === true,
    token: row.processing_token,
    refund: mapRefund(row),
  };
}

export async function finalizeBookingRefund({ refundId, token, entity }) {
  const { data, error } = await getSupabaseAdmin().rpc("finalize_booking_refund", {
    p_refund_id: refundId,
    p_processing_token: token,
    p_razorpay_refund_id: entity.id,
    p_razorpay_payment_id: entity.payment_id,
    p_amount_paise: entity.amount,
    p_currency: entity.currency,
    p_provider_status: entity.status,
  });
  if (error) throw fail(error);
  return data === true;
}

export async function rejectBookingRefund({ refundId, token, error: providerError }) {
  const { data, error } = await getSupabaseAdmin().rpc("reject_booking_refund", {
    p_refund_id: refundId,
    p_processing_token: token,
    p_failure_code: providerError?.providerCode ?? "PROVIDER_REJECTED",
    p_failure_description: providerError?.safeMessage ?? "Razorpay rejected the refund request",
  });
  if (error) throw fail(error);
  return data === true;
}

export async function markBookingRefundNeedsReview({ refundId, token, error: providerError }) {
  const { data, error } = await getSupabaseAdmin().rpc("mark_booking_refund_needs_review", {
    p_refund_id: refundId,
    p_processing_token: token,
    p_failure_code: providerError?.providerCode ?? "REFUND_OUTCOME_UNCERTAIN",
    p_failure_description: providerError?.safeMessage ?? "Refund outcome requires manual review",
  });
  if (error) throw fail(error);
  return data === true;
}

export async function applyBookingRefundWebhook({ refundId, paymentId, amountPaise, currency, status }) {
  const { data, error } = await getSupabaseAdmin().rpc("apply_booking_refund_webhook", {
    p_razorpay_refund_id: refundId,
    p_razorpay_payment_id: paymentId,
    p_amount_paise: amountPaise,
    p_currency: currency,
    p_provider_status: status,
  });
  if (error) throw fail(error);
  return data === true;
}

