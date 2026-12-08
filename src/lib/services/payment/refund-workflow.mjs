export function isRefundIdempotencyKey(value) {
  return typeof value === "string" && /^[A-Za-z0-9_-]{10,64}$/.test(value);
}

export function isEligibleForPreSupplierRefund({ booking, payment, supplierStarted = false } = {}) {
  return Boolean(
    booking?.status === "payment_verified" &&
      booking.payment_status === "paid" &&
      payment?.status === "paid" &&
      typeof payment.razorpay_payment_id === "string" &&
      payment.razorpay_payment_id.trim() &&
      Number(payment.amount) === Number(booking.amount) &&
      String(payment.currency).trim().toUpperCase() === String(booking.currency).trim().toUpperCase() &&
      !booking.supplier_booking_id &&
      !supplierStarted
  );
}

export function validateRefundEntity(entity, expected) {
  return Boolean(
    entity &&
      typeof entity.id === "string" && entity.id.trim() &&
      entity.payment_id === expected.paymentId &&
      Number.isSafeInteger(entity.amount) && entity.amount === expected.amountPaise &&
      entity.currency === expected.currency &&
      ["pending", "processed", "failed"].includes(entity.status)
  );
}

export function classifyRazorpayRefundFailure(status, body) {
  const description = String(body?.error?.description ?? body?.error?.reason ?? "");
  const explicitNoRefund = /refunds? (?:are|is) (?:disabled|not supported|not allowed)|payment is not captured|invalid (?:refund )?amount|partial refunds? (?:are|is) not supported/i.test(description);
  const possibleExistingRefund = /already (?:processed|refunded)|in progress|currently processing/i.test(description);
  const definitiveRejection = status >= 400 && status < 500 && status !== 408 && status !== 429 && explicitNoRefund && !possibleExistingRefund;
  return {
    definitiveRejection,
    providerCode: typeof body?.error?.code === "string" ? body.error.code.slice(0, 100) : "RAZORPAY_REFUND_ERROR",
    safeMessage: definitiveRejection
      ? "Razorpay rejected the refund request"
      : "Razorpay did not return a conclusive refund result",
  };
}

export function refundWebhookStatus(eventName, entity) {
  if (!entity || typeof entity !== "object") return null;
  if (eventName === "refund.processed" && entity.status === "processed") return "processed";
  if (eventName === "refund.failed" && entity.status === "failed") return "failed";
  return null;
}

export function shouldAdvanceRefundStatus(current, incoming) {
  if (!["pending", "processed", "failed", "needs_review", "creating"].includes(current)) return false;
  if (!["processed", "failed"].includes(incoming)) return false;
  if (current === "processed") return incoming === "processed";
  return true;
}

export async function withAdminRefundAuthorization(authorize, action) {
  const admin = await authorize();
  return action(admin);
}

export async function runFullRefundAttempt({
  claim,
  providerRefund,
  finalize,
  reject,
  markNeedsReview,
}) {
  if (!claim.requestMatches) {
    return { state: "conflict", refund: claim.refund };
  }
  if (!claim.acquired) {
    return { state: claim.refund.status, refund: claim.refund, duplicate: true };
  }

  let entity;
  try {
    entity = await providerRefund({
      paymentId: claim.refund.razorpayPaymentId,
      amountPaise: claim.refund.amountPaise,
      currency: claim.refund.currency,
      idempotencyKey: claim.refund.idempotencyKey,
      receipt: claim.refund.id,
    });
  } catch (error) {
    if (error?.definitiveRejection === true) {
      const rejected = await reject({ refundId: claim.refund.id, token: claim.token, error });
      if (rejected) return { state: "failed", refund: { ...claim.refund, status: "failed" } };
      await markNeedsReview({ refundId: claim.refund.id, token: claim.token, error });
      return { state: "needs_review", refund: { ...claim.refund, status: "needs_review" } };
    }
    await markNeedsReview({ refundId: claim.refund.id, token: claim.token, error });
    return { state: "needs_review", refund: { ...claim.refund, status: "needs_review" } };
  }

  if (!validateRefundEntity(entity, {
    paymentId: claim.refund.razorpayPaymentId,
    amountPaise: claim.refund.amountPaise,
    currency: claim.refund.currency,
  })) {
    await markNeedsReview({
      refundId: claim.refund.id,
      token: claim.token,
      error: new Error("Provider refund response did not match the request"),
    });
    return { state: "needs_review", refund: { ...claim.refund, status: "needs_review" } };
  }

  let saved;
  try {
    saved = await finalize({ refundId: claim.refund.id, token: claim.token, entity });
  } catch (error) {
    await markNeedsReview({ refundId: claim.refund.id, token: claim.token, error });
    return { state: "needs_review", refund: { ...claim.refund, status: "needs_review" } };
  }
  if (!saved) {
    await markNeedsReview({
      refundId: claim.refund.id,
      token: claim.token,
      error: new Error("Provider result could not be durably reconciled"),
    });
    return { state: "needs_review", refund: { ...claim.refund, status: "needs_review" } };
  }
  return {
    state: entity.status,
    refund: { ...claim.refund, status: entity.status, razorpayRefundId: entity.id },
  };
}
