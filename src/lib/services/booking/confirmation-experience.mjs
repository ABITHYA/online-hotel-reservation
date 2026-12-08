const PAYMENT_SUCCESS = Object.freeze({
  icon: "check_circle",
  tone: "text-secondary",
  title: "Payment Successful!",
  text: "Your payment is verified. Your stay is confirmed; keep the booking reference handy for check-in.",
});

const PAYMENT_PENDING_BOOKING = Object.freeze({
  icon: "schedule",
  tone: "text-amber-700",
  title: "Payment received — booking confirmation pending",
  text: "Your payment is verified, but the hotel has not confirmed your stay yet. We’ll update your booking; please don’t pay again.",
});

const PAYMENT_REVIEW = Object.freeze({
  icon: "schedule",
  tone: "text-amber-700",
  title: "Payment received — booking confirmation needs review",
  text: "Your payment is verified, but we need to review the hotel’s response. Please don’t pay again.",
});

const PAYMENT_FAILED = Object.freeze({
  icon: "error",
  tone: "text-red-700",
  title: "Payment not completed",
  text: "This booking has no verified payment. If you believe you were charged, contact support with your booking reference.",
});

const REFUND_PENDING = Object.freeze({
  icon: "hourglass_top",
  tone: "text-amber-700",
  title: "Refund in progress",
  text: "Your booking has been cancelled and the refund is being processed. Please don’t submit another payment.",
});

const REFUNDED = Object.freeze({
  icon: "check_circle",
  tone: "text-secondary",
  title: "Payment refunded",
  text: "The refund was recorded for this booking.",
});

export function getBookingConfirmationExperience(booking) {
  if (booking?.paymentStatus === "refunded") return REFUNDED;
  if (booking?.paymentStatus === "refund_pending") return REFUND_PENDING;
  if (booking?.paymentStatus !== "paid") return PAYMENT_FAILED;
  if (booking?.bookingStatus === "confirmed") return PAYMENT_SUCCESS;
  if (["needs_review", "failed", "cancelled"].includes(booking?.bookingStatus)) return PAYMENT_REVIEW;
  return PAYMENT_PENDING_BOOKING;
}
