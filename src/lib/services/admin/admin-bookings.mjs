const REASON_MIN_LENGTH = 5;
const REASON_MAX_LENGTH = 500;

function failure(code, message, status = 400) {
  return { ok: false, code, message, status };
}

export function resolveAdminBookingAction(booking, input, { adminId, today = new Date().toISOString().slice(0, 10) } = {}) {
  if (!booking) return failure("BOOKING_NOT_FOUND", "Booking was not found", 404);
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return failure("VALIDATION_ERROR", "Provide a valid booking action");
  }

  if (input.action === "confirm") {
    if (booking.payment_status !== "paid") {
      return failure("PAYMENT_NOT_VERIFIED", "Payment must be verified before supplier confirmation", 409);
    }
    if (booking.status !== "payment_verified") {
      return failure("BOOKING_NOT_CONFIRMABLE", "Only a payment-verified booking can be sent for supplier confirmation", 409);
    }
    return { ok: true, kind: "supplier_confirmation" };
  }

  if (input.action === "cancel") {
    const reason = typeof input.reason === "string" ? input.reason.trim() : "";
    if (reason.length < REASON_MIN_LENGTH || reason.length > REASON_MAX_LENGTH) {
      return failure("VALIDATION_ERROR", `Cancellation reason must be ${REASON_MIN_LENGTH} to ${REASON_MAX_LENGTH} characters`);
    }
    if (booking.status !== "pending_payment" || booking.payment_status !== "unpaid") {
      return failure("BOOKING_CANNOT_CANCEL", "Only unpaid pending bookings can be cancelled here. Paid bookings require the supplier cancellation and refund workflow.", 409);
    }
    return {
      ok: true,
      kind: "transition",
      from: "pending_payment",
      to: "cancelled",
      note: `Admin ${adminId || "unknown"} cancelled booking: ${reason}`,
    };
  }

  if (input.action === "complete") {
    if (
      booking.status !== "confirmed" ||
      booking.payment_status !== "paid" ||
      String(booking.supplier_status ?? "").toUpperCase() !== "CONFIRMED" ||
      !booking.supplier_booking_id ||
      typeof booking.check_out !== "string" ||
      booking.check_out >= today
    ) {
      return failure("BOOKING_NOT_COMPLETABLE", "Only paid supplier-confirmed bookings with a completed stay can be marked completed", 409);
    }
    return {
      ok: true,
      kind: "transition",
      from: "confirmed",
      to: "completed",
      note: `Admin ${adminId || "unknown"} marked booking completed`,
    };
  }

  return failure("VALIDATION_ERROR", "Action must be confirm, cancel, or complete");
}
