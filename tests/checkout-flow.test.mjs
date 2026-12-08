import assert from "node:assert/strict";
import test from "node:test";

import { buildBookingPayload, buildCheckoutQuery, canProcessVerificationCallback, canStartPaymentAttempt, findPaidBookingByReference, getCheckoutResultState, hasUnknownPaymentOutcome, markUnknownPaymentOutcome, normalizeIndianPhone, readApiResult, shouldHandleCheckoutFailure } from "../src/app/checkout/checkout-flow.mjs";

const holder = { firstName: "Alex", lastName: "Lee", email: "alex@example.com", phone: "9876543210" };
const rooms = [{ occupancyNumber: 1 }, { occupancyNumber: 2 }];
const guests = [
  { firstName: "Alex", lastName: "Lee", email: "alex@example.com" },
  { firstName: "Sam", lastName: "Lee", email: "sam@example.com" },
];

test("checkout query preserves search context and carries the selected live offer details", () => {
  const query = buildCheckoutQuery("placeId=paris&checkIn=2026-12-10&checkOut=2026-12-12", {
    hotelId: "hotel-123",
    offerToken: "signed-offer-token",
    checkIn: "2026-12-10",
    checkOut: "2026-12-12",
    adults: 2,
    rooms: 1,
    nationality: "IN",
    room: "Deluxe Room",
    price: { amount: 249.5, currency: "EUR" },
    taxesPayableAtHotel: { amount: 18.25, currency: "EUR" },
  });

  assert.equal(query.get("placeId"), "paris");
  assert.equal(query.get("hotelId"), "hotel-123");
  assert.equal(query.get("offerToken"), "signed-offer-token");
  assert.equal(query.get("checkIn"), "2026-12-10");
  assert.equal(query.get("checkOut"), "2026-12-12");
  assert.equal(query.get("adults"), "2");
  assert.equal(query.get("rooms"), "1");
  assert.equal(query.get("room"), "Deluxe Room");
  assert.equal(query.get("price"), "249.5");
  assert.equal(query.get("currency"), "EUR");
  assert.equal(query.get("taxesAtHotel"), "18.25");
  assert.equal(query.get("taxesCurrency"), "EUR");
});

test("invalid property tax values are omitted from checkout display parameters", () => {
  const query = buildCheckoutQuery("hotelId=stale&price=999&currency=USD&taxesAtHotel=50&taxesCurrency=USD", {
    hotelId: "hotel-123",
    offerToken: "signed-offer-token",
    taxesPayableAtHotel: { amount: "unknown", currency: "EUR" },
  });

  assert.equal(query.get("hotelId"), "hotel-123");
  assert.equal(query.has("price"), false);
  assert.equal(query.has("currency"), false);
  assert.equal(query.has("taxesAtHotel"), false);
  assert.equal(query.has("taxesCurrency"), false);
});

test("booking payload has holder and one correctly numbered guest per room", () => {
  assert.deepEqual(buildBookingPayload(holder, guests, rooms), {
    holder: { ...holder, phone: "+919876543210" },
    guests: [
      { occupancyNumber: 1, firstName: "Alex", lastName: "Lee", email: "alex@example.com" },
      { occupancyNumber: 2, firstName: "Sam", lastName: "Lee", email: "sam@example.com" },
    ],
    whatsappCoordinationConsent: false,
  });
});

test("booking payload preserves checked and unchecked WhatsApp consent explicitly", () => {
  assert.equal(buildBookingPayload(holder, guests, rooms, true).whatsappCoordinationConsent, true);
  assert.equal(buildBookingPayload(holder, guests, rooms, false).whatsappCoordinationConsent, false);
  assert.equal(buildBookingPayload(holder, guests, rooms, "true").whatsappCoordinationConsent, false);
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

test("duplicate Razorpay success callbacks are processed only once in the browser", () => {
  assert.equal(canProcessVerificationCallback(false), true);
  assert.equal(canProcessVerificationCallback(true), false);
});

test("closing Checkout is a failure only before verification starts", () => {
  assert.equal(shouldHandleCheckoutFailure(false, false), true);
  assert.equal(shouldHandleCheckoutFailure(true, false), false);
  assert.equal(shouldHandleCheckoutFailure(false, true), false);
});

test("owner-scoped payment read-back detects delayed verification without trusting callback data", () => {
  const booking = { reference: "SL-123", paymentStatus: "paid", bookingStatus: "confirming" };
  assert.equal(findPaidBookingByReference([booking], "SL-123"), booking);
  assert.equal(findPaidBookingByReference([{ ...booking, paymentStatus: "unpaid" }], "SL-123"), null);
  assert.equal(findPaidBookingByReference([booking], "SL-OTHER"), null);
});

test("Indian phone numbers normalize local, prefixed and trunk-zero inputs", () => {
  assert.equal(normalizeIndianPhone("9876543210"), "+919876543210");
  assert.equal(normalizeIndianPhone("+91 98765-43210"), "+919876543210");
  assert.equal(normalizeIndianPhone("09876543210"), "+919876543210");
  assert.throws(() => normalizeIndianPhone("12345"), /valid 10-digit Indian mobile number/);
  assert.throws(() => normalizeIndianPhone("+1 2025550123"), /Only Indian \+91/);
});
