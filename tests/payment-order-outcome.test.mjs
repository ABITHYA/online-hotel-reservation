import test from "node:test";
import assert from "node:assert/strict";
import {
  describeProviderError,
  isDefinitiveRejection,
  mayReleaseFailedOrderClaim,
} from "../src/lib/services/payment/payment-order-outcome.mjs";

test("only a 4xx answer from Razorpay counts as a definitive rejection", () => {
  assert.equal(isDefinitiveRejection({ statusCode: 400 }), true);
  assert.equal(isDefinitiveRejection({ statusCode: 401 }), true);
  assert.equal(isDefinitiveRejection({ statusCode: 429 }), true);
  // Request timeout, server errors and network failures may still have created an order
  assert.equal(isDefinitiveRejection({ statusCode: 408 }), false);
  assert.equal(isDefinitiveRejection({ statusCode: 500 }), false);
  assert.equal(isDefinitiveRejection({ statusCode: 503 }), false);
  assert.equal(isDefinitiveRejection(new Error("socket hang up")), false);
  assert.equal(isDefinitiveRejection({ code: "ETIMEDOUT" }), false);
  assert.equal(isDefinitiveRejection(null), false);
});

test("a failed order claim may be released only when no order can exist", () => {
  // Failed before any create request (e.g. receipt lookup or lease error)
  assert.equal(mayReleaseFailedOrderClaim({ createSent: false, createRefused: false }), true);
  // Razorpay refused the create request outright
  assert.equal(mayReleaseFailedOrderClaim({ createSent: true, createRefused: true }), true);
  // Create sent with an uncertain outcome, or an order was created: hold for review
  assert.equal(mayReleaseFailedOrderClaim({ createSent: true, createRefused: false }), false);
});

test("provider errors are summarised without request data", () => {
  assert.equal(
    describeProviderError({ statusCode: 401, error: { code: "BAD_REQUEST_ERROR", description: "Authentication failed" } }),
    "401 BAD_REQUEST_ERROR: Authentication failed"
  );
  assert.equal(describeProviderError({ code: "ETIMEDOUT" }), "no status ETIMEDOUT");
  assert.equal(
    describeProviderError({ name: "AppError", code: "PAYMENT_ORDER_MISMATCH", message: "The payment order could not be verified" }),
    "PAYMENT_ORDER_MISMATCH: The payment order could not be verified"
  );
});
