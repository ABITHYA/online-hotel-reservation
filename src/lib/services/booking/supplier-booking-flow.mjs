const isValidConfirmation = (data) =>
  typeof data?.status === "string" &&
  data.status.toUpperCase() === "CONFIRMED" &&
  typeof data.bookingId === "string" &&
  data.bookingId.trim() &&
  typeof data.supplierBookingId === "string" &&
  data.supplierBookingId.trim();

/**
 * Runs a single supplier attempt after the caller has loaded an owner-scoped,
 * paid booking. The transition callback must atomically claim payment_verified
 * -> confirming; a losing concurrent caller must not invoke the supplier.
 */
export async function runSupplierBookingFlow({
  booking,
  userId,
  claim,
  loadBooking,
  callSupplier,
  storeResponse,
  updateSupplier,
  confirmBooking,
  markNeedsReview,
}) {
  if (!booking || booking.user_id !== userId) {
    const error = new Error("Booking not found");
    error.code = "BOOKING_NOT_FOUND";
    throw error;
  }
  if (booking.payment_status !== "paid") {
    const error = new Error("Customer payment is not verified");
    error.code = "PAYMENT_NOT_VERIFIED";
    throw error;
  }
  if (booking.status !== "payment_verified") {
    const error = new Error("Booking is not ready for supplier confirmation");
    error.code = "BOOKING_NOT_PAYABLE";
    throw error;
  }

  const claimed = await claim();
  if (!claimed) {
    return { state: "not_started", booking: await loadBooking() };
  }

  const requireReview = async (reason, data = null) => ({
    state: "needs_review",
    booking: await markNeedsReview({ reason, data }),
  });

  let response;
  try {
    response = await callSupplier();
  } catch {
    return requireReview("Supplier booking outcome is uncertain");
  }

  const data = response?.data ?? response;
  try {
    await storeResponse(data);
  } catch {
    return requireReview("Supplier response could not be durably saved", data);
  }

  if (!isValidConfirmation(data)) {
    return requireReview("Supplier response did not confirm the booking", data);
  }

  let supplierRow;
  try {
    supplierRow = await updateSupplier(data);
  } catch {
    return requireReview("Supplier confirmation could not be saved", data);
  }
  if (!supplierRow) {
    return requireReview("Supplier confirmation could not be saved", data);
  }

  let confirmedBooking;
  try {
    confirmedBooking = await confirmBooking(data);
  } catch {
    return requireReview("Booking confirmation state could not be saved", data);
  }
  if (!confirmedBooking) {
    return requireReview("Booking confirmation state changed unexpectedly", data);
  }

  return { state: "confirmed", booking: confirmedBooking, confirmation: data };
}
