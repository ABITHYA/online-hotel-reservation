import assert from "node:assert/strict";
import test from "node:test";

import {
  deliverBookingConfirmationEmail,
  getBookingEmailConfiguration,
  prepareBookingConfirmationEmail,
} from "../src/lib/services/booking/confirmation-email.mjs";

const booking = (overrides = {}) => ({
  id: "11111111-2222-4333-8444-555555555555",
  user_id: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee",
  reference: "SL-2026-123",
  status: "confirmed",
  payment_status: "paid",
  hotel: { name: "Harbor <House>" },
  check_in: "2026-12-10",
  check_out: "2026-12-12",
  adults: 2,
  children_ages: [7],
  rooms_count: 1,
  room_name: "Deluxe room",
  amount: "12500.00",
  currency: "INR",
  ...overrides,
});

const makeEmail = (row = booking()) => prepareBookingConfirmationEmail({
  booking: row,
  userId: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee",
  recipient: "customer@example.test",
  from: "Staylane <bookings@example.test>",
});

test("confirmation content uses persisted booking fields and escapes HTML values", () => {
  const email = makeEmail();
  assert.match(email.subject, /SL-2026-123/);
  assert.match(email.text, /Harbor <House>/);
  assert.match(email.text, /10 December 2026/);
  assert.match(email.text, /1 room · Deluxe room/);
  assert.match(email.text, /Paid/);
  assert.match(email.html, /Harbor &lt;House&gt;/);
  assert.equal(email.idempotencyKey, "booking-confirmation/11111111-2222-4333-8444-555555555555");
  assert.equal(email.to, "customer@example.test");
});

test("booking must belong to the signed-in user", () => {
  assert.throws(() => prepareBookingConfirmationEmail({
    booking: booking(),
    userId: "other-user",
    recipient: "customer@example.test",
    from: "bookings@example.test",
  }), { code: "BOOKING_NOT_FOUND" });
});

test("email is refused unless booking is both confirmed and paid", () => {
  assert.throws(() => makeEmail(booking({ status: "confirming" })), { code: "BOOKING_NOT_CONFIRMED" });
  assert.throws(() => makeEmail(booking({ payment_status: "unpaid" })), { code: "BOOKING_NOT_CONFIRMED" });
});

test("email is refused without a valid reference or required persisted details", () => {
  assert.throws(() => makeEmail(booking({ reference: "  " })), { code: "BOOKING_REFERENCE_MISSING" });
  assert.throws(() => makeEmail(booking({ check_in: "2026-02-30" })), { code: "BOOKING_DETAILS_UNAVAILABLE" });
});

test("email configuration requires server-provided Resend key and sender", () => {
  assert.deepEqual(getBookingEmailConfiguration({ RESEND_API_KEY: "server-key", BOOKING_EMAIL_FROM: "Staylane <hello@example.test>" }), {
    apiKey: "server-key",
    from: "Staylane <hello@example.test>",
  });
  assert.throws(() => getBookingEmailConfiguration({ RESEND_API_KEY: "", BOOKING_EMAIL_FROM: "" }), {
    code: "EMAIL_CONFIG_MISSING",
  });
  assert.equal(getBookingEmailConfiguration({ RESEND_API_KEY: "server-key", BOOKING_EMAIL_FROM: "hello@example.test" }).from, "hello@example.test");
  for (const from of ["", "hello", "Staylane <broken>", "Staylane <hello@example.test>\r\nBcc:attacker@example.test"]) {
    assert.throws(() => getBookingEmailConfiguration({ RESEND_API_KEY: "server-key", BOOKING_EMAIL_FROM: from }), {
      code: "EMAIL_CONFIG_MISSING",
    });
  }
});

test("delivery uses stable provider idempotency and succeeds only with a Resend message ID", async () => {
  const email = makeEmail();
  let captured;
  const result = await deliverBookingConfirmationEmail(email, async (payload, options) => {
    captured = { payload, options };
    return { data: { id: "resend-message-1" }, error: null };
  });
  assert.equal(result.emailId, "resend-message-1");
  assert.equal(captured.options.idempotencyKey, email.idempotencyKey);
  assert.equal(captured.payload.to, "customer@example.test");

  await assert.rejects(deliverBookingConfirmationEmail(email, async () => ({ data: null, error: null })), {
    code: "EMAIL_DELIVERY_FAILED",
  });
  await assert.rejects(deliverBookingConfirmationEmail(email, async () => ({ data: null, error: new Error("provider error") })), {
    code: "EMAIL_DELIVERY_FAILED",
  });
  await assert.rejects(deliverBookingConfirmationEmail(email, async () => {
    throw new Error("provider unavailable");
  }), { code: "EMAIL_DELIVERY_FAILED" });
});
