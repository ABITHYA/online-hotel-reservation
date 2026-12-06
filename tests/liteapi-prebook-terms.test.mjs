import assert from "node:assert/strict";
import test from "node:test";

import { extractPrebookTerms, PREBOOK_PATHS } from "../src/lib/services/liteapi/prebook-terms.mjs";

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
