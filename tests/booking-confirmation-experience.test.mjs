import assert from "node:assert/strict";
import test from "node:test";
import { getBookingConfirmationExperience } from "../src/lib/services/booking/confirmation-experience.mjs";

test("verified and supplier-confirmed payment shows the successful payment experience", () => {
  const view = getBookingConfirmationExperience({ paymentStatus: "paid", bookingStatus: "confirmed" });
  assert.equal(view.title, "Payment Successful!");
  assert.equal(view.icon, "check_circle");
  assert.equal(view.tone, "text-secondary");
});

test("verified payment with delayed supplier confirmation remains pending", () => {
  const view = getBookingConfirmationExperience({ paymentStatus: "paid", bookingStatus: "confirming" });
  assert.equal(view.title, "Payment received — booking confirmation pending");
  assert.match(view.text, /don’t pay again/);
});

test("uncertain or rejected supplier confirmation is never shown as confirmed", () => {
  for (const bookingStatus of ["needs_review", "failed", "cancelled"]) {
    const view = getBookingConfirmationExperience({ paymentStatus: "paid", bookingStatus });
    assert.equal(view.title, "Payment received — booking confirmation needs review");
    assert.notEqual(view.title, "Payment Successful!");
  }
});

test("failed and cancelled unpaid bookings do not show payment success", () => {
  for (const bookingStatus of ["failed", "cancelled", "pending_payment"]) {
    const view = getBookingConfirmationExperience({ paymentStatus: "failed", bookingStatus });
    assert.equal(view.title, "Payment not completed");
  }
});

test("refund states are presented distinctly from payment success", () => {
  assert.equal(getBookingConfirmationExperience({ paymentStatus: "refund_pending" }).title, "Refund in progress");
  assert.equal(getBookingConfirmationExperience({ paymentStatus: "refunded" }).title, "Payment refunded");
});
