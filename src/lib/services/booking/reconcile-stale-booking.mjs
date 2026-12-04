export function getStaleThresholdMinutes(value) {
  if (value === undefined || value === null || value === "") return 30;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 30 || parsed > 10080) {
    const error = new Error("Stale booking threshold must be a whole number from 30 to 10080 minutes");
    error.code = "INVALID_CONFIGURATION";
    throw error;
  }
  return parsed;
}

function validationError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function classifySupplierEvidence(booking, response, errorPayload) {
  if (booking.supplier_booking_id || booking.supplier_confirmed_at) return "supplier_booking_fields_present";
  if (response && typeof response === "object") {
    const status = String(response.status ?? "").toUpperCase();
    if (status === "CONFIRMED") return "confirmation_response_present";
    if (status && ["FAILED", "REJECTED", "ERROR"].includes(status)) return "rejection_response_present";
    return "inconclusive_response_present";
  }
  if (errorPayload && typeof errorPayload === "object") return "uncertain_error_payload_present";
  return "no_supplier_response_evidence";
}

export async function reconcileStaleSupplierBooking({
  admin,
  bookingId,
  reason,
  thresholdMinutes = 30,
  now = new Date(),
  loadBooking,
  loadLatestPayload,
  transition,
}) {
  if (!admin?.id) throw validationError("FORBIDDEN", "Administrator authorization is required");
  if (typeof bookingId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(bookingId)) {
    throw validationError("VALIDATION_ERROR", "A valid booking ID is required");
  }
  if (typeof reason !== "string" || !reason.trim() || reason.trim().length > 500) {
    throw validationError("VALIDATION_ERROR", "A reconciliation reason of 1 to 500 characters is required");
  }
  if (!Number.isInteger(thresholdMinutes) || thresholdMinutes < 30 || thresholdMinutes > 10080) {
    throw validationError("INVALID_CONFIGURATION", "Stale booking threshold is invalid");
  }

  const booking = await loadBooking(bookingId);
  if (!booking) return { reconciled: false, outcome: "not_found" };
  if (booking.status !== "confirming") return { reconciled: false, outcome: "not_eligible", status: booking.status };

  const updatedAt = Date.parse(booking.updated_at);
  const nowMs = now instanceof Date ? now.getTime() : Date.parse(now);
  if (!Number.isFinite(updatedAt) || !Number.isFinite(nowMs) || nowMs - updatedAt < thresholdMinutes * 60_000) {
    return { reconciled: false, outcome: "not_stale", thresholdMinutes };
  }

  const [response, errorPayload] = await Promise.all([
    loadLatestPayload(booking.id, "book_response"),
    loadLatestPayload(booking.id, "book_error"),
  ]);
  const evidence = classifySupplierEvidence(booking, response, errorPayload);
  const reconciledAt = new Date(nowMs).toISOString();
  const eventNote = `Admin reconciliation to needs_review; admin=${admin.id}; at=${reconciledAt}; evidence=${evidence}; reason=${reason.trim()}`;
  const updated = await transition(booking.id, "confirming", "needs_review", {
    note: eventNote,
    failureReason: `Manual supplier reconciliation: ${reason.trim()}`,
  });

  if (!updated) return { reconciled: false, outcome: "not_eligible" };
  return { reconciled: true, outcome: "needs_review", evidence, reconciledAt };
}
