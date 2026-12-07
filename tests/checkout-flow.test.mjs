import assert from "node:assert/strict";
import test from "node:test";

import { buildBookingPayload, canStartPaymentAttempt, getCheckoutResultState, hasUnknownPaymentOutcome, markUnknownPaymentOutcome, normalizeIndianPhone, readApiResult } from "../src/app/checkout/checkout-flow.mjs";

const holder = { firstName: "Alex", lastName: "Lee", email: "alex@example.com", phone: "9876543210" };
const rooms = [{ occupancyNumber: 1 }, { occupancyNumber: 2 }];
const guests = [
  { firstName: "Alex", lastName: "Lee", email: "alex@example.com" },
  { firstName: "Sam", lastName: "Lee", email: "sam@example.com" },
];

test("booking payload has holder and one correctly numbered guest per room", () => {
  assert.deepEqual(buildBookingPayload(holder, guests, rooms), {
    holder: { ...holder, phone: "+919876543210" },
    guests: [
      { occupancyNumber: 1, firstName: "Alex", lastName: "Lee", email: "alex@example.com" },
      { occupancyNumber: 2, firstName: "Sam", lastName: "Lee", email: "sam@example.com" },
    ],
  });
});

test("actual non-sequential occupancy numbers are preserved", () => {
  const payload = buildBookingPayload(holder, guests, [{ occupancyNumber: 4 }, { occupancyNumber: 12 }]);
  assert.deepEqual(payload.guests.map((guest) => guest.occupancyNumber), [4, 12]);
});

test("missing occupancy numbers prevent booking submission", () => {
  assert.throws(() => buildBookingPayload(holder, guests, [{}, { occupancyNumber: 2 }]), /missing a valid room number/);
  assert.throws(() => buildBookingPayload(holder, guests, [{ occupancyNumber: true }, { occupancyNumber: 2 }]), /missing a valid room number/);
});

test("missing guest details are rejected", () => {
  assert.throws(() => buildBookingPayload(holder, [guests[0], { ...guests[1], email: "" }], rooms), /primary guest for room 2/);
  assert.throws(() => buildBookingPayload(holder, [guests[0]], rooms), /one primary guest for every reserved room/);
});

test("API errors surface the backend message", () => {
  assert.throws(() => readApiResult({ ok: false }, { success: false, error: { message: "Prebook expired" } }, "Fallback"), /Prebook expired/);
});

test("pending and needs_review backend results map to non-confirmed UI states", () => {
  assert.equal(getCheckoutResultState({ verified: true, supplierBooking: { status: "confirming" } }), "supplier_pending");
  assert.equal(getCheckoutResultState({ verified: true, supplierBooking: { status: "needs_review" } }), "needs_review");
  assert.equal(getCheckoutResultState({ verified: false }), "payment_failed");
});

test("ambiguous verification results remain payment status unknown", () => {
  assert.throws(() => readApiResult({ ok: false }, { success: false, message: "Timeout" }, "Verification failed"), /Timeout/);
  assert.equal(getCheckoutResultState(undefined), "payment_status_unknown");
  assert.equal(getCheckoutResultState({}), "payment_status_unknown");
});

test("payment attempts remain blocked while outcome is unresolved", () => {
  assert.equal(canStartPaymentAttempt("payment_status_unknown", false, true), false);
  const storage = new Map();
  const localStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
  };
  markUnknownPaymentOutcome("prebook-1", localStorage);
  assert.equal(hasUnknownPaymentOutcome("prebook-1", localStorage), true);
  assert.equal(canStartPaymentAttempt("idle", false, hasUnknownPaymentOutcome("prebook-1", localStorage)), false);
});

test("Indian phone numbers normalize local, prefixed and trunk-zero inputs", () => {
  assert.equal(normalizeIndianPhone("9876543210"), "+919876543210");
  assert.equal(normalizeIndianPhone("+91 98765-43210"), "+919876543210");
  assert.equal(normalizeIndianPhone("09876543210"), "+919876543210");
  assert.throws(() => normalizeIndianPhone("12345"), /valid 10-digit Indian mobile number/);
  assert.throws(() => normalizeIndianPhone("+1 2025550123"), /Only Indian \+91/);
});
