
import "server-only";

import crypto from "node:crypto";
import Razorpay from "razorpay";

import { AppError } from "@/lib/utils/errors";

import {
  getBookingByReferenceForUser,
} from "@/lib/db/bookings.repo";

import {
  insertPayment,
  getOpenPaymentForBooking,
  getPaidPaymentForBooking,
  getPaymentByOrderId,
  confirmBookingPayment,
} from "@/lib/db/payments.repo";

// --------------------------------------------------
// RAZORPAY CLIENT
// --------------------------------------------------

function getRazorpay() {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

  if (!keyId || !keySecret) {
    throw new AppError(
      "CONFIG_MISSING",
      "Payment service is not configured",
      500
    );
  }

  if (
    process.env.NODE_ENV !== "production" &&
    !keyId.startsWith("rzp_test_")
  ) {
    throw new AppError(
      "CONFIG_INVALID",
      "Invalid Razorpay test configuration",
      500
    );
  }

  return new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });
}

// --------------------------------------------------
// AMOUNT CONVERSION
// Database stores amount in rupees.
// Razorpay expects amount in paise.
// --------------------------------------------------

function toPaise(amount) {
  const value = Number(amount);

  if (!Number.isFinite(value) || value <= 0) {
    throw new AppError(
      "INVALID_AMOUNT",
      "Booking amount is invalid",
      400
    );
  }

  const paise = Math.round(value * 100);

  if (!Number.isSafeInteger(paise) || paise <= 0) {
    throw new AppError(
      "INVALID_AMOUNT",
      "Booking amount is invalid",
      400
    );
  }

  return paise;
}

// --------------------------------------------------
// CREATE RAZORPAY ORDER
// --------------------------------------------------

export async function createPaymentOrder({ user, reference }) {
  if (!user?.id || typeof reference !== "string" || !reference.trim()) {
    throw new AppError(
      "INVALID_INPUT",
      "Booking reference is required",
      400
    );
  }

  const booking = await getBookingByReferenceForUser(
    reference.trim(),
    user.id
  );

  if (!booking) {
    throw new AppError(
      "BOOKING_NOT_FOUND",
      "Booking not found",
      404
    );
  }

  if (
    booking.status !== "pending_payment" ||
    booking.payment_status !== "unpaid"
  ) {
    throw new AppError(
      "BOOKING_NOT_PAYABLE",
      "This booking cannot accept payment",
      409
    );
  }

  if (
    booking.expires_at &&
    new Date(booking.expires_at).getTime() <= Date.now()
  ) {
    throw new AppError(
      "BOOKING_EXPIRED",
      "This booking has expired",
      409
    );
  }

  if (booking.currency !== "INR") {
    throw new AppError(
      "UNSUPPORTED_CURRENCY",
      "Only INR payments are currently supported",
      400
    );
  }

  const existingPaid = await getPaidPaymentForBooking(booking.id);

  if (existingPaid) {
    throw new AppError(
      "ALREADY_PAID",
      "This booking has already been paid",
      409
    );
  }

  // Reuse an existing open Razorpay order.
  const existing = await getOpenPaymentForBooking(booking.id);

  if (existing) {
    return {
      orderId: existing.razorpay_order_id,
      amount: toPaise(existing.amount),
      currency: existing.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
      reused: true,
    };
  }

  const amount = toPaise(booking.amount);
  const razorpay = getRazorpay();

  let order;

  try {
    order = await razorpay.orders.create({
      amount,
      currency: "INR",
      receipt: booking.reference,
      notes: {
        booking_id: booking.id,
        booking_reference: booking.reference,
      },
    });
  } catch (error) {
    console.error(
      "[razorpay:create-order]",
      error?.message
    );

    throw new AppError(
      "PAYMENT_ORDER_FAILED",
      "Could not create payment order. Please try again",
      502
    );
  }

  // Store the amount in rupees, matching the database schema.
  await insertPayment({
    booking_id: booking.id,
    razorpay_order_id: order.id,
    amount: Number(booking.amount),
    currency: "INR",
    status: "created",
  });

  return {
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    keyId: process.env.RAZORPAY_KEY_ID,
    reused: false,
  };
}

// --------------------------------------------------
// VERIFY RAZORPAY PAYMENT
// --------------------------------------------------

export async function verifyPayment({
  user,
  reference,
  razorpay_order_id,
  razorpay_payment_id,
  razorpay_signature,
}) {
  if (
    !user?.id ||
    typeof reference !== "string" ||
    !reference.trim() ||
    typeof razorpay_order_id !== "string" ||
    typeof razorpay_payment_id !== "string" ||
    typeof razorpay_signature !== "string"
  ) {
    throw new AppError(
      "INVALID_PAYMENT_DETAILS",
      "Payment verification details are incomplete",
      400
    );
  }

  const booking = await getBookingByReferenceForUser(
    reference.trim(),
    user.id
  );

  if (!booking) {
    throw new AppError(
      "BOOKING_NOT_FOUND",
      "Booking not found",
      404
    );
  }

  const payment = await getPaymentByOrderId(razorpay_order_id);

  if (!payment || payment.booking_id !== booking.id) {
    throw new AppError(
      "PAYMENT_NOT_FOUND",
      "Payment order does not belong to this booking",
      404
    );
  }

  // Idempotency: allow the same successful verification again.
  if (payment.status === "paid") {
    if (payment.razorpay_payment_id === razorpay_payment_id) {
      return {
        verified: true,
        alreadyVerified: true,
      };
    }

    throw new AppError(
      "PAYMENT_ALREADY_PROCESSED",
      "This order has already been paid",
      409
    );
  }

  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keySecret) {
    throw new AppError(
      "CONFIG_MISSING",
      "Payment configuration is incomplete",
      500
    );
  }

  // Verify Razorpay checkout signature using HMAC SHA-256.
  const expectedSignature = crypto
    .createHmac("sha256", keySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest("hex");

  if (!/^[a-f0-9]{64}$/i.test(razorpay_signature)) {
    throw new AppError(
      "INVALID_SIGNATURE",
      "Payment signature verification failed",
      400
    );
  }

  const received = Buffer.from(razorpay_signature, "hex");
  const expected = Buffer.from(expectedSignature, "hex");

  if (
    received.length !== expected.length ||
    !crypto.timingSafeEqual(received, expected)
  ) {
    throw new AppError(
      "INVALID_SIGNATURE",
      "Payment signature verification failed",
      400
    );
  }

  // Fetch payment details directly from Razorpay.
  const razorpay = getRazorpay();

  let details;

  try {
    details = await razorpay.payments.fetch(
      razorpay_payment_id
    );
  } catch (error) {
    console.error(
      "[razorpay:verify-payment]",
      error?.message
    );

    throw new AppError(
      "PAYMENT_LOOKUP_FAILED",
      "Could not verify payment with Razorpay",
      502
    );
  }

  // Confirm order, amount and currency.
  if (
    details.order_id !== razorpay_order_id ||
    details.amount !== toPaise(payment.amount) ||
    details.currency !== payment.currency
  ) {
    throw new AppError(
      "PAYMENT_MISMATCH",
      "Payment details do not match the booking",
      400
    );
  }

  // Only captured payments count as successful.
  if (details.status !== "captured") {
    throw new AppError(
      "PAYMENT_NOT_CAPTURED",
      "Payment has not been captured yet",
      409
    );
  }

  // Update the payment record exactly once.
// Atomically update payment and booking status.
const updated = await confirmBookingPayment({
  orderId: razorpay_order_id,
  paymentId: razorpay_payment_id,
  method: details.method,
  via: "client_verify",
});

  if (!updated) {
    const latest = await getPaymentByOrderId(
      razorpay_order_id
    );

    if (
      latest?.status === "paid" &&
      latest.razorpay_payment_id === razorpay_payment_id
    ) {
      return {
        verified: true,
        alreadyVerified: true,
      };
    }

    throw new AppError(
      "PAYMENT_STATE_CONFLICT",
      "Payment status changed. Please contact support",
      409
    );
  }

  return {
    verified: true,
    alreadyVerified: false,
  };
}
