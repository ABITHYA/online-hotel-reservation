import assert from "node:assert/strict";
import test from "node:test";

import {
  getValidatedPrebookPrice,
  LITEAPI_PREBOOK_USE_PAYMENT_SDK,
  LITEAPI_SUPPLIER_PAYMENT_METHOD,
} from "../src/lib/services/booking/payment-architecture.mjs";

const supplierPrebook = (paymentTypes) => ({
  currency: "INR",
  supplier_total: 1200.5,
  supplier_response: {
    data: {
      price: 1200.5,
      currency: "INR",
      paymentTypes,
    },
  },
});

test("Razorpay customer-payment architecture does not require account-card method in rate paymentTypes", () => {
  assert.deepEqual(getValidatedPrebookPrice(supplierPrebook(["NUITEE_PAY"])), {
    amount: 1200.5,
    currency: "INR",
  });
  assert.deepEqual(getValidatedPrebookPrice(supplierPrebook(["PROPERTY_PAY"])), {
    amount: 1200.5,
    currency: "INR",
  });
  assert.equal(LITEAPI_SUPPLIER_PAYMENT_METHOD, "ACC_CREDIT_CARD");
});

test("the Razorpay customer flow does not create a LiteAPI payment SDK checkout", () => {
  assert.equal(LITEAPI_PREBOOK_USE_PAYMENT_SDK, false);
});

test("prebook final price and currency must match the stored validated offer", () => {
  const prebook = supplierPrebook(["NUITEE_PAY"]);
  assert.equal(getValidatedPrebookPrice({ ...prebook, supplier_response: { data: { ...prebook.supplier_response.data, price: 1201 } } }), null);
  assert.equal(getValidatedPrebookPrice({ ...prebook, currency: "USD" }), null);
  assert.equal(getValidatedPrebookPrice({ ...prebook, supplier_response: { data: { price: 1200.5, currency: "USD" } } }), null);
});
