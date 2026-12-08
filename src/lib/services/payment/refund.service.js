import "server-only";

import crypto from "node:crypto";
import { AppError } from "@/lib/utils/errors";
import { isRazorpayKeyAllowedForDeployment } from "./credential-mode.mjs";
import {
  claimBookingRefund,
  finalizeBookingRefund,
  rejectBookingRefund,
  markBookingRefundNeedsReview,
} from "@/lib/db/bookingRefunds.repo";
import { classifyRazorpayRefundFailure, isRefundIdempotencyKey, runFullRefundAttempt } from "@/lib/services/payment/refund-workflow.mjs";

const REFUND_LEASE_SECONDS = 120;
const RAZORPAY_API_BASE = "https://api.razorpay.com/v1";

function publicRefund(refund) {
  return {
    id: refund.id,
    bookingId: refund.bookingId,
    amountPaise: refund.amountPaise,
    currency: refund.currency,
    status: refund.status,
    failureCode: refund.failureCode ?? null,
    failureDescription: refund.failureDescription ?? null,
  };
}

function providerCredentials() {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) throw new AppError("CONFIG_MISSING", "Refund service is not configured", 500);
  if (!isRazorpayKeyAllowedForDeployment(keyId, {
    nodeEnv: process.env.NODE_ENV,
    vercelEnv: process.env.VERCEL_ENV,
  })) {
    throw new AppError("CONFIG_INVALID", "Refund credentials do not match this deployment mode", 500);
  }
  return { keyId, keySecret };
}

async function createRazorpayRefund({ paymentId, amountPaise, idempotencyKey, receipt, credentials }) {
  const { keyId, keySecret } = credentials;
  let response;
  try {
    response = await fetch(`${RAZORPAY_API_BASE}/payments/${encodeURIComponent(paymentId)}/refund`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
        "Content-Type": "application/json",
        "X-Refund-Idempotency": idempotencyKey,
      },
      body: JSON.stringify({ amount: amountPaise, receipt }),
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
  } catch {
    const error = new Error("Razorpay refund outcome is uncertain");
    error.safeMessage = "Razorpay did not return a conclusive refund result";
    throw error;
  }

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const classification = classifyRazorpayRefundFailure(response.status, body);
    const error = new Error(classification.safeMessage);
    Object.assign(error, classification);
    return Promise.reject(error);
  }
  return body;
}

export async function initiateFullBookingRefund({ admin, bookingId, idempotencyKey }) {
  if (!admin?.id || typeof bookingId !== "string" || !/^[0-9a-f-]{36}$/i.test(bookingId)) {
    throw new AppError("VALIDATION_ERROR", "A valid booking ID is required", 400);
  }
  if (!isRefundIdempotencyKey(idempotencyKey)) {
    throw new AppError("VALIDATION_ERROR", "A valid refund idempotency key is required", 400);
  }

  const credentials = providerCredentials();
  const token = crypto.randomUUID();
  const claimed = await claimBookingRefund({
    bookingId,
    adminId: admin.id,
    idempotencyKey,
    token,
    leaseSeconds: REFUND_LEASE_SECONDS,
  });
  if (!claimed.requestMatches) {
    return {
      state: claimed.refund.status,
      duplicate: true,
      refund: publicRefund(claimed.refund),
    };
  }

  const result = await runFullRefundAttempt({
    claim: {
      acquired: claimed.acquired,
      requestMatches: claimed.requestMatches,
      token,
      refund: claimed.refund,
    },
    providerRefund: (params) => createRazorpayRefund({ ...params, credentials }),
    finalize: finalizeBookingRefund,
    reject: rejectBookingRefund,
    markNeedsReview: markBookingRefundNeedsReview,
  });

  return {
    state: result.state,
    duplicate: result.duplicate === true,
    refund: publicRefund(result.refund),
  };
}
