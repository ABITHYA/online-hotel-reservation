
import "server-only";

import crypto from "node:crypto";
import Razorpay from "razorpay";

import { AppError } from "@/lib/utils/errors";
import {
  canCreatePaymentOrderForSupplierMode,
  isRazorpayKeyAllowedForDeployment,
} from "./credential-mode.mjs";
import { getLiteapiConfig } from "@/lib/services/liteapi/config";

import {
  getBookingByReferenceForUser,
} from "@/lib/db/bookings.repo";
import { createSupplierBooking } from "@/lib/services/booking/supplier-booking.service";

import {
  claimPaymentOrder,
  recoverPaymentOrderClaim,
  renewPaymentOrderClaim,
  finalizePaymentOrderClaim,
  validatePaymentOrderForCheckout,
  markPaymentOrderClaimNeedsReview,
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

  if (!isRazorpayKeyAllowedForDeployment(keyId, {
    nodeEnv: process.env.NODE_ENV,
    vercelEnv: process.env.VERCEL_ENV,
  })) {
    throw new AppError(
      "CONFIG_INVALID",
      "Payment service credentials do not match this deployment mode",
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

const PAYMENT_ORDER_LEASE_SECONDS = 300;
const PAYMENT_ORDER_RENEW_INTERVAL_MS = 60_000;
const RECEIPT_LOOKUP_PAGE_SIZE = 100;
const RECEIPT_LOOKUP_MAX_PAGES = 100;

function providerOrderMatches(order, { booking, amountPaise }) {
  return Boolean(
    order &&
      typeof order.id === "string" &&
      order.id.trim() &&
      order.receipt === booking.reference &&
      typeof order.amount === "number" &&
      Number.isSafeInteger(order.amount) &&
      order.amount === amountPaise &&
      order.currency === "INR" &&
      ["created", "attempted", "paid"].includes(order.status)
  );
}

async function findOrdersByReceipt(razorpay, receipt) {
  const orders = [];
  const ids = new Set();

  for (let page = 0; page < RECEIPT_LOOKUP_MAX_PAGES; page += 1) {
    const skip = page * RECEIPT_LOOKUP_PAGE_SIZE;
    const result = await razorpay.orders.all({
      receipt,
      count: RECEIPT_LOOKUP_PAGE_SIZE,
      skip,
    });

    if (
      !Array.isArray(result?.items) ||
      result.items.length > RECEIPT_LOOKUP_PAGE_SIZE
    ) {
      throw new Error("Incomplete Razorpay receipt lookup");
    }

    for (const order of result.items) {
      if (
        !order ||
        order.receipt !== receipt ||
        typeof order.id !== "string" ||
        !order.id.trim() ||
        ids.has(order.id)
      ) {
        throw new Error("Ambiguous Razorpay receipt lookup");
      }
      ids.add(order.id);
      orders.push(order);
    }

    if (result.items.length < RECEIPT_LOOKUP_PAGE_SIZE) {
      return orders;
    }
  }

  throw new Error("Razorpay receipt lookup exceeded its safe page limit");
}

function startPaymentOrderLeaseRenewal(bookingId, leaseToken) {
  let stopped = false;
  let inFlight = null;
  let renewalError = null;

  const timer = setInterval(() => {
    if (stopped || inFlight || renewalError) return;
    inFlight = renewPaymentOrderClaim(
      bookingId,
      leaseToken,
      PAYMENT_ORDER_LEASE_SECONDS
    )
      .catch((error) => {
        renewalError = error;
      })
      .finally(() => {
        inFlight = null;
      });
  }, PAYMENT_ORDER_RENEW_INTERVAL_MS);
  timer.unref?.();

  return {
    get error() {
      return renewalError;
    },
    async stop() {
      stopped = true;
      clearInterval(timer);
      if (inFlight) await inFlight;
      return renewalError;
    },
  };
}

async function markClaimNeedsReviewSafely({
  bookingId,
  leaseToken,
  orderId,
  reason,
}) {
  try {
    await markPaymentOrderClaimNeedsReview({
      bookingId,
      leaseToken,
      orderId,
      reason,
    });
  } catch {
    // The claim may already have expired or changed state. The original
    // operation still fails closed; a later claim request will quarantine it.
  }
}

function assertLeaseHealthy(lease) {
  if (lease.error) {
    throw new AppError(
      "PAYMENT_ORDER_UNCERTAIN",
      "The payment order could not be safely prepared. Please contact support.",
      502
    );
  }
}

async function validateReadyOrderForCheckout({
  razorpay,
  booking,
  claim,
  userId,
  amountPaise,
}) {
  if (
    claim.claim_status !== "ready" ||
    typeof claim.razorpay_order_id !== "string" ||
    !claim.razorpay_order_id.trim() ||
    claim.receipt !== booking.reference ||
    Number(claim.amount) !== Number(booking.amount) ||
    claim.currency !== "INR"
  ) {
    throw new AppError(
      "PAYMENT_ORDER_REVIEW_REQUIRED",
      "This payment order requires review before checkout",
      409
    );
  }

  let providerOrder;
  try {
    providerOrder = await razorpay.orders.fetch(claim.razorpay_order_id);
  } catch {
    throw new AppError(
      "PAYMENT_ORDER_LOOKUP_FAILED",
      "Could not verify the payment order. Please try again later.",
      502
    );
  }

  if (!providerOrderMatches(providerOrder, { booking, amountPaise })) {
    throw new AppError(
      "PAYMENT_ORDER_MISMATCH",
      "The payment order could not be verified",
      409
    );
  }

  if (providerOrder.status === "paid") {
    await finalizePaymentOrderClaim({
      bookingId: booking.id,
      userId,
      leaseToken: null,
      orderId: providerOrder.id,
      receipt: providerOrder.receipt,
      amountPaise: providerOrder.amount,
      currency: providerOrder.currency,
      providerStatus: providerOrder.status,
    });
    throw new AppError(
      "PAYMENT_ORDER_REVIEW_REQUIRED",
      "This payment order requires review before checkout",
      409
    );
  }

  const valid = await validatePaymentOrderForCheckout({
    bookingId: booking.id,
    userId,
    orderId: providerOrder.id,
    receipt: providerOrder.receipt,
    amountPaise: providerOrder.amount,
    currency: providerOrder.currency,
    providerStatus: providerOrder.status,
  });
  if (!valid) {
    throw new AppError(
      "PAYMENT_ORDER_NOT_VALID",
      "The payment order is no longer available for checkout",
      409
    );
  }

  return {
    orderId: providerOrder.id,
    amount: providerOrder.amount,
    currency: providerOrder.currency,
    keyId: process.env.RAZORPAY_KEY_ID,
    reused: true,
  };
}

async function finalizeProviderOrder({
  providerOrder,
  booking,
  userId,
  leaseToken,
  amountPaise,
}) {
  if (!providerOrderMatches(providerOrder, { booking, amountPaise })) {
    throw new AppError(
      "PAYMENT_ORDER_MISMATCH",
      "The payment order response could not be verified",
      502
    );
  }

  const finalized = await finalizePaymentOrderClaim({
    bookingId: booking.id,
    userId,
    leaseToken,
    orderId: providerOrder.id,
    receipt: providerOrder.receipt,
    amountPaise: providerOrder.amount,
    currency: providerOrder.currency,
    providerStatus: providerOrder.status,
  });

  if (
    finalized.claim_status !== "ready" ||
    finalized.razorpay_order_id !== providerOrder.id
  ) {
    throw new AppError(
      "PAYMENT_ORDER_REVIEW_REQUIRED",
      "This payment order requires review before checkout",
      409
    );
  }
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

  // Do not accept customer payment in environments where the supplier booking
  // workflow is intentionally disabled. This prevents a paid booking from
  // reaching manual review solely because production booking is unsupported.
  const supplierConfig = getLiteapiConfig();
  if (!canCreatePaymentOrderForSupplierMode(supplierConfig.mode)) {
    throw new AppError(
      "SUPPLIER_BOOKING_UNAVAILABLE",
      "Online booking is temporarily unavailable",
      503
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

  const amountPaise = toPaise(booking.amount);
  const razorpay = getRazorpay();
  const leaseToken = crypto.randomUUID();
  const claim = await claimPaymentOrder({
    bookingId: booking.id,
    userId: user.id,
    leaseToken,
    leaseSeconds: PAYMENT_ORDER_LEASE_SECONDS,
  });

  if (claim.acquired !== true) {
    if (claim.claim_status === "ready") {
      return validateReadyOrderForCheckout({
        razorpay,
        booking,
        claim,
        userId: user.id,
        amountPaise,
      });
    }

    if (claim.claim_status === "creating") {
      const current = await recoverPaymentOrderClaim(booking.id);
      if (current.claim_status === "needs_review") {
        throw new AppError(
          "PAYMENT_ORDER_REVIEW_REQUIRED",
          "This payment order requires review before checkout",
          409
        );
      }
      throw new AppError(
        "PAYMENT_ORDER_IN_PROGRESS",
        "A payment order is already being prepared",
        409
      );
    }

    if (claim.claim_status === "needs_review") {
      throw new AppError(
        "PAYMENT_ORDER_REVIEW_REQUIRED",
        "This payment order requires review before checkout",
        409
      );
    }

    throw new AppError(
      "PAYMENT_ORDER_UNAVAILABLE",
      "A payment order is not available for this booking",
      409
    );
  }

  const leaseExpiresAt = Date.parse(claim.lease_expires_at);
  if (
    claim.recovery !== false ||
    claim.claim_status !== "creating" ||
    claim.lease_token !== leaseToken ||
    !Number.isFinite(leaseExpiresAt) ||
    leaseExpiresAt <= Date.now() ||
    claim.receipt !== booking.reference ||
    Number(claim.amount) !== Number(booking.amount) ||
    claim.currency !== "INR"
  ) {
    if (claim.lease_token === leaseToken) {
      await markClaimNeedsReviewSafely({
        bookingId: booking.id,
        leaseToken,
        reason: "Acquired claim did not match the booking snapshot",
      });
    }
    throw new AppError(
      "PAYMENT_ORDER_CLAIM_INVALID",
      "The payment order could not be safely prepared",
      409
    );
  }

  const lease = startPaymentOrderLeaseRenewal(booking.id, leaseToken);
  let providerOrderId = null;
  let createdNewOrder = false;

  try {
    assertLeaseHealthy(lease);
    let matchingOrders = await findOrdersByReceipt(razorpay, booking.reference);
    assertLeaseHealthy(lease);

    if (matchingOrders.length > 1) {
      throw new AppError(
        "PAYMENT_ORDER_REVIEW_REQUIRED",
        "Multiple payment orders require manual review",
        409
      );
    }

    let providerOrder = matchingOrders[0] ?? null;
    if (!providerOrder) {
      assertLeaseHealthy(lease);
      try {
        providerOrder = await razorpay.orders.create({
          amount: amountPaise,
          currency: "INR",
          receipt: booking.reference,
          notes: {
            booking_id: booking.id,
            booking_reference: booking.reference,
          },
        });
        createdNewOrder = true;
      } catch {
        // The provider may have created the order even if its response was lost.
        // Lookup can recover a single exact order; zero or uncertainty never
        // authorizes another create request.
        matchingOrders = await findOrdersByReceipt(razorpay, booking.reference);
        if (matchingOrders.length !== 1) {
          throw new AppError(
            "PAYMENT_ORDER_UNCERTAIN",
            "The payment order outcome is uncertain and requires review",
            502
          );
        }
        providerOrder = matchingOrders[0];
      }
    }

    providerOrderId =
      typeof providerOrder?.id === "string" ? providerOrder.id : null;
    assertLeaseHealthy(lease);
    await finalizeProviderOrder({
      providerOrder,
      booking,
      userId: user.id,
      leaseToken,
      amountPaise,
    });

    // Finalization clears the claim lease; no heartbeat should run afterward.
    await lease.stop();

    const readyClaim = {
      claim_status: "ready",
      razorpay_order_id: providerOrder.id,
      receipt: booking.reference,
      amount: booking.amount,
      currency: "INR",
    };
    const checkout = await validateReadyOrderForCheckout({
      razorpay,
      booking,
      claim: readyClaim,
      userId: user.id,
      amountPaise,
    });
    return { ...checkout, reused: !createdNewOrder };
  } catch (error) {
    await markClaimNeedsReviewSafely({
      bookingId: booking.id,
      leaseToken,
      orderId: providerOrderId,
      reason: "Payment order outcome requires reconciliation",
    });

    if (error instanceof AppError) throw error;
    console.error("[razorpay:create-order] payment order outcome is uncertain");
    throw new AppError(
      "PAYMENT_ORDER_UNCERTAIN",
      "The payment order outcome is uncertain and requires review",
      502
    );
  } finally {
    await lease.stop();
  }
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
      const supplier = await createSupplierBooking({ user, bookingId: booking.id });
      return {
        verified: true,
        alreadyVerified: true,
        supplierBooking: supplier.booking,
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
      const supplier = await createSupplierBooking({ user, bookingId: booking.id });
      return {
        verified: true,
        alreadyVerified: true,
        supplierBooking: supplier.booking,
      };
    }

    throw new AppError(
      "PAYMENT_STATE_CONFLICT",
      "Payment status changed. Please contact support",
      409
    );
  }

  const supplier = await createSupplierBooking({ user, bookingId: booking.id });
  return {
    verified: true,
    alreadyVerified: false,
    supplierBooking: supplier.booking,
  };
}
