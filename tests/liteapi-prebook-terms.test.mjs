import assert from "node:assert/strict";
import test from "node:test";

import { comparePrebookTerms, extractPrebookTerms, PREBOOK_PATHS } from "../src/lib/services/liteapi/prebook-terms.mjs";

test("prebook terms use the sandbox-verified total and currency paths", () => {
  assert.deepEqual(PREBOOK_PATHS, { total: "data.price", currency: "data.currency" });
  assert.deepEqual(extractPrebookTerms({ data: { price: 39389.73, currency: "INR" } }), {
    total: 39389.73,
    currency: "INR",
  });
});

test("prebook terms reject missing or invalid total values", () => {
  for (const price of [undefined, null, "100.00", Number.NaN, Infinity, 0, -1]) {
    assert.equal(extractPrebookTerms({ data: { price, currency: "INR" } }), null);
  }
});

test("prebook terms reject missing or invalid currency values", () => {
  for (const currency of [undefined, null, "", "IN", "USDD", 123]) {
    assert.equal(extractPrebookTerms({ data: { price: 100, currency } }), null);
  }
});

test("prebook terms normalize valid currency casing", () => {
  assert.deepEqual(extractPrebookTerms({ data: { price: 100, currency: "inr" } }), {
    total: 100,
    currency: "INR",
  });
});

test("prebook extracts final room cancellation terms from LiteAPI response", () => {
  const terms = extractPrebookTerms({ data: {
    price: 110,
    currency: "inr",
    roomTypes: [{ rates: [{ name: "Deluxe", boardName: "Breakfast", cancellationPolicies: {
      refundableTag: "RFN",
      cancelPolicyInfos: [{ cancelTime: "2026-12-10 18:00:00", amount: 25, currency: "INR", type: "amount", timezone: "Asia/Kolkata" }],
    } }] }],
  } });
  assert.deepEqual(terms.rooms[0], {
    name: "Deluxe", boardType: null, boardName: "Breakfast", refundableTag: "RFN",
    policies: [{ cancelTime: "2026-12-10 18:00:00", amount: 25, currency: "INR", type: "amount", timezone: "Asia/Kolkata" }],
  });
});

test("prebook final price and currency differences require confirmation", () => {
  const snapshot = { price: { supplierTotal: { amount: 100, currency: "INR" } }, rooms: [] };
  assert.deepEqual(comparePrebookTerms(snapshot, { total: 100.01, currency: "INR" }).changes, ["price"]);
  assert.deepEqual(comparePrebookTerms(snapshot, { total: 100, currency: "USD" }).changes, ["currency"]);
});

test("prebook cancellation policy differences require confirmation", () => {
  const snapshot = { price: { supplierTotal: { amount: 100, currency: "INR" } }, rooms: [
    { refundableTag: "RFN", policies: [{ cancelTime: "2026-12-10", amount: 0, currency: "INR", type: "amount", timezone: "UTC" }] },
  ] };
  const terms = { total: 100, currency: "INR", rooms: [
    { refundableTag: "NRFN", policies: [{ cancelTime: null, amount: 100, currency: "INR", type: "amount", timezone: "UTC" }] },
  ] };
  assert.deepEqual(comparePrebookTerms(snapshot, terms).changes, ["cancellationPolicy"]);
});
