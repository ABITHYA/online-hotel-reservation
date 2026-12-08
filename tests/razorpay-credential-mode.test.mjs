import assert from "node:assert/strict";
import test from "node:test";

import {
  canCreatePaymentOrderForSupplierMode,
  isRazorpayKeyAllowedForDeployment,
} from "../src/lib/services/payment/credential-mode.mjs";

test("local and Vercel Preview deployments accept only Razorpay test key IDs", () => {
  assert.equal(isRazorpayKeyAllowedForDeployment("rzp_test_synthetic", { nodeEnv: "development" }), true);
  assert.equal(isRazorpayKeyAllowedForDeployment("rzp_live_synthetic", { nodeEnv: "development" }), false);
  assert.equal(isRazorpayKeyAllowedForDeployment("rzp_test_synthetic", { nodeEnv: "production", vercelEnv: "preview" }), true);
  assert.equal(isRazorpayKeyAllowedForDeployment("rzp_live_synthetic", { nodeEnv: "production", vercelEnv: "preview" }), false);
});

test("production deployments accept only Razorpay live key IDs", () => {
  assert.equal(isRazorpayKeyAllowedForDeployment("rzp_live_synthetic", { nodeEnv: "production", vercelEnv: "production" }), true);
  assert.equal(isRazorpayKeyAllowedForDeployment("rzp_test_synthetic", { nodeEnv: "production", vercelEnv: "production" }), false);
});

test("invalid or missing Razorpay key IDs are rejected", () => {
  assert.equal(isRazorpayKeyAllowedForDeployment("", { nodeEnv: "development" }), false);
  assert.equal(isRazorpayKeyAllowedForDeployment("unknown_synthetic", { nodeEnv: "production" }), false);
});

test("payment order creation is disabled when supplier booking is not in sandbox mode", () => {
  assert.equal(canCreatePaymentOrderForSupplierMode("sandbox"), true);
  assert.equal(canCreatePaymentOrderForSupplierMode("production"), false);
  assert.equal(canCreatePaymentOrderForSupplierMode(undefined), false);
});
