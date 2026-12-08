import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import {
  isEligibleForPreSupplierRefund,
  isRefundIdempotencyKey,
  classifyRazorpayRefundFailure,
  refundWebhookStatus,
  runFullRefundAttempt,
  shouldAdvanceRefundStatus,
  withAdminRefundAuthorization,
} from "../src/lib/services/payment/refund-workflow.mjs";
import { verifyRazorpayWebhookSignature } from "../src/lib/services/payment/webhook-security.mjs";

const booking = {
  status: "payment_verified",
  payment_status: "paid",
  supplier_booking_id: null,
  amount: "1250.00",
  currency: "INR",
};
const payment = {
  status: "paid",
  razorpay_payment_id: "pay_captured_123",
  amount: "1250.00",
  currency: "INR",
};
const refund = {
  id: "local-refund-123",
  razorpayPaymentId: payment.razorpay_payment_id,
  amountPaise: 125000,
  currency: "INR",
  idempotencyKey: "550e8400-e29b-41d4-a716-446655440000",
  status: "creating",
};
const claim = { acquired: true, requestMatches: true, token: "token-1", refund };
const providerEntity = {
  id: "rfnd_123456",
  payment_id: payment.razorpay_payment_id,
  amount: 125000,
  currency: "INR",
  status: "pending",
};

test("a captured payment on a pre-supplier booking is eligible for full refund", () => {
  assert.equal(isEligibleForPreSupplierRefund({ booking, payment }), true);
});

test("uncaptured, already-refunded, and supplier-started bookings are rejected", () => {
  assert.equal(isEligibleForPreSupplierRefund({ booking, payment: { ...payment, status: "created" } }), false);
  assert.equal(isEligibleForPreSupplierRefund({ booking: { ...booking, status: "cancelled", payment_status: "refunded" }, payment }), false);
  assert.equal(isEligibleForPreSupplierRefund({ booking: { ...booking, status: "confirmed" }, payment }), false);
  assert.equal(isEligibleForPreSupplierRefund({ booking, payment, supplierStarted: true }), false);
});

test("refund idempotency keys meet Razorpay format requirements", () => {
  assert.equal(isRefundIdempotencyKey("550e8400-e29b-41d4-a716-446655440000"), true);
  assert.equal(isRefundIdempotencyKey("short"), false);
  assert.equal(isRefundIdempotencyKey("bad key with spaces"), false);
});

test("only explicit no-refund provider errors count as definitive rejections", () => {
  assert.equal(classifyRazorpayRefundFailure(400, { error: { description: "Refunds are disabled for this payment" } }).definitiveRejection, true);
  assert.equal(classifyRazorpayRefundFailure(400, { error: { description: "Refund already processed" } }).definitiveRejection, false);
  assert.equal(classifyRazorpayRefundFailure(500, { error: { description: "Refunds are disabled" } }).definitiveRejection, false);
  assert.equal(classifyRazorpayRefundFailure(429, { error: { description: "Refunds are disabled" } }).definitiveRejection, false);
});

test("successful full refund validates provider amount and records status", async () => {
  let finalized = false;
  const result = await runFullRefundAttempt({
    claim,
    providerRefund: async () => providerEntity,
    finalize: async ({ entity }) => { finalized = entity.id === providerEntity.id; return { ...refund, status: entity.status }; },
    reject: async () => false,
    markNeedsReview: async () => true,
  });
  assert.equal(finalized, true);
  assert.equal(result.state, "pending");
});

test("duplicate refund requests do not call Razorpay again", async () => {
  let providerCalls = 0;
  const result = await runFullRefundAttempt({
    claim: { ...claim, acquired: false },
    providerRefund: async () => { providerCalls += 1; return providerEntity; },
    finalize: async () => null,
    reject: async () => false,
    markNeedsReview: async () => true,
  });
  assert.equal(providerCalls, 0);
  assert.equal(result.duplicate, true);
});

test("definitive Razorpay rejection becomes failed, not refunded", async () => {
  let rejected = false;
  const error = Object.assign(new Error("rejected"), { definitiveRejection: true });
  const result = await runFullRefundAttempt({
    claim,
    providerRefund: async () => { throw error; },
    finalize: async () => null,
    reject: async () => { rejected = true; return true; },
    markNeedsReview: async () => true,
  });
  assert.equal(rejected, true);
  assert.equal(result.state, "failed");
});

test("timeout or ambiguous Razorpay failure becomes needs_review", async () => {
  let reviewed = false;
  const result = await runFullRefundAttempt({
    claim,
    providerRefund: async () => { throw new Error("timeout"); },
    finalize: async () => null,
    reject: async () => false,
    markNeedsReview: async () => { reviewed = true; return true; },
  });
  assert.equal(reviewed, true);
  assert.equal(result.state, "needs_review");
});

test("invalid provider refund details are quarantined", async () => {
  let reviewed = false;
  const result = await runFullRefundAttempt({
    claim,
    providerRefund: async () => ({ ...providerEntity, amount: 1 }),
    finalize: async () => null,
    reject: async () => false,
    markNeedsReview: async () => { reviewed = true; return true; },
  });
  assert.equal(reviewed, true);
  assert.equal(result.state, "needs_review");
});

test("valid webhook signature verifies against exact raw payload and invalid signature fails", () => {
  const rawBody = JSON.stringify({ event: "refund.processed" });
  const secret = "local-test-secret";
  const signature = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  assert.equal(verifyRazorpayWebhookSignature(rawBody, signature, secret), true);
  assert.equal(verifyRazorpayWebhookSignature(rawBody, `${signature.slice(0, -1)}0`, secret), false);
  assert.equal(verifyRazorpayWebhookSignature(rawBody, "", secret), false);
});

test("refund.processed and refund.failed require matching entity status", () => {
  assert.equal(refundWebhookStatus("refund.processed", { status: "processed" }), "processed");
  assert.equal(refundWebhookStatus("refund.failed", { status: "failed" }), "failed");
  assert.equal(refundWebhookStatus("refund.processed", { status: "failed" }), null);
  assert.equal(refundWebhookStatus("refund.failed", null), null);
});

test("duplicate and out-of-order webhook states never downgrade processed", () => {
  assert.equal(shouldAdvanceRefundStatus("pending", "processed"), true);
  assert.equal(shouldAdvanceRefundStatus("failed", "processed"), true);
  assert.equal(shouldAdvanceRefundStatus("processed", "failed"), false);
  assert.equal(shouldAdvanceRefundStatus("processed", "processed"), true);
});

test("admin authorization runs before refund action and rejects non-admins", async () => {
  let actionRan = false;
  await assert.rejects(
    withAdminRefundAuthorization(async () => { throw new Error("forbidden"); }, async () => { actionRan = true; }),
    /forbidden/
  );
  assert.equal(actionRan, false);
});
