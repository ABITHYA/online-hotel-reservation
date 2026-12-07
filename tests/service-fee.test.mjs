import test from "node:test";
import assert from "node:assert/strict";
import {
  CURRENT_PRICE_BASIS,
  LEGACY_PRICE_BASIS,
  SERVICE_FEE_PERCENT,
  customerPrice,
  expectedChargeForBasis,
  feePercentForBasis,
  priceWithServiceFee,
} from "../src/lib/pricing/service-fee.mjs";

test("service fee is added on top of the supplier price, rounded to the paisa", () => {
  assert.equal(SERVICE_FEE_PERCENT, 10);
  assert.deepEqual(priceWithServiceFee(1234.56), { roomPrice: 1234.56, serviceFee: 123.46, total: 1358.02, percent: 10 });
  assert.deepEqual(priceWithServiceFee(1000, 0), { roomPrice: 1000, serviceFee: 0, total: 1000, percent: 0 });
});

test("invalid supplier prices have no customer price", () => {
  for (const value of [0, -5, null, undefined, "abc", Number.NaN]) {
    assert.equal(priceWithServiceFee(value), null);
  }
  assert.equal(customerPrice({ amount: 100 }), null);
  assert.deepEqual(customerPrice({ amount: 100, currency: "INR" }), { amount: 110, currency: "INR", roomPrice: 100, serviceFee: 10, percent: 10 });
});

test("bookings are checked against the fee they were priced with", () => {
  assert.equal(feePercentForBasis(LEGACY_PRICE_BASIS), 0);
  assert.equal(feePercentForBasis(CURRENT_PRICE_BASIS), 10);
  assert.equal(feePercentForBasis("supplier_total_plus_service_fee_7.5pct"), 7.5);
  assert.equal(feePercentForBasis("something_else"), null);
  assert.equal(expectedChargeForBasis(2000, LEGACY_PRICE_BASIS), 2000);
  assert.equal(expectedChargeForBasis(2000, CURRENT_PRICE_BASIS), 2200);
  assert.equal(expectedChargeForBasis(2000, "unknown"), null);
});
