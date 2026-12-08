export const COMPLAINT_CATEGORIES = Object.freeze(["booking", "payment", "refund", "hotel", "account", "other"]);
export const COMPLAINT_PRIORITIES = Object.freeze(["low", "normal", "high", "urgent"]);
export const COMPLAINT_STATUSES = Object.freeze(["open", "in_progress", "resolved", "rejected"]);
export const REFUND_STATUSES = Object.freeze(["requested", "approved", "processing", "refunded", "failed", "rejected"]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const INVALID_TEXT = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

export function isSupportUuid(value) { return typeof value === "string" && UUID.test(value); }
export function ownsCustomerRecord(row, userId) { return typeof userId === "string" && userId.length > 0 && row?.customer_id === userId; }

export function validateComplaintInput(input) {
  const fields = new Set(["booking_id", "subject", "category", "description", "priority"]);
  if (!input || typeof input !== "object" || Array.isArray(input) || Object.keys(input).some((key) => !fields.has(key))) return { ok: false, message: "Provide valid support request details." };
  const subject = typeof input.subject === "string" ? input.subject.trim() : "";
  const description = typeof input.description === "string" ? input.description.trim() : "";
  const category = input.category;
  const priority = input.priority ?? "normal";
  if (subject.length < 3 || subject.length > 160 || INVALID_TEXT.test(subject)) return { ok: false, message: "Subject must be 3 to 160 characters." };
  if (description.length < 10 || description.length > 5000 || INVALID_TEXT.test(description)) return { ok: false, message: "Description must be 10 to 5,000 characters." };
  if (!COMPLAINT_CATEGORIES.includes(category) || !COMPLAINT_PRIORITIES.includes(priority)) return { ok: false, message: "Choose a valid category and priority." };
  if (input.booking_id !== undefined && input.booking_id !== null && !isSupportUuid(input.booking_id)) return { ok: false, message: "Choose a valid booking." };
  return { ok: true, value: { bookingId: input.booking_id ?? null, subject, category, description, priority } };
}

export function validateComplaintMessage(input, { admin = false } = {}) {
  const fields = admin ? new Set(["body", "internal"]) : new Set(["body"]);
  if (!input || typeof input !== "object" || Array.isArray(input) || Object.keys(input).some((key) => !fields.has(key))) return { ok: false, message: "Provide a valid message." };
  const body = typeof input.body === "string" ? input.body.trim() : "";
  if (body.length < 1 || body.length > 5000 || INVALID_TEXT.test(body)) return { ok: false, message: "Message must be 1 to 5,000 characters." };
  if (admin && input.internal !== undefined && typeof input.internal !== "boolean") return { ok: false, message: "Internal note must be true or false." };
  return { ok: true, value: { body, internal: admin && input.internal === true } };
}

export function validateRefundInput(input) {
  const fields = new Set(["booking_reference", "reason", "amount"]);
  if (!input || typeof input !== "object" || Array.isArray(input) || Object.keys(input).some((key) => !fields.has(key))) return { ok: false, message: "Provide valid refund request details." };
  const reference = typeof input.booking_reference === "string" ? input.booking_reference.trim() : "";
  const reason = typeof input.reason === "string" ? input.reason.trim() : "";
  const amount = input.amount === undefined ? null : Number(input.amount);
  if (reference.length < 3 || reference.length > 100 || INVALID_TEXT.test(reference)) return { ok: false, message: "A valid booking reference is required." };
  if (reason.length < 5 || reason.length > 2000 || INVALID_TEXT.test(reason)) return { ok: false, message: "Refund reason must be 5 to 2,000 characters." };
  if (amount !== null && (!Number.isFinite(amount) || amount <= 0 || Math.round(amount * 100) !== amount * 100)) return { ok: false, message: "Refund amount must be a positive amount with at most two decimal places." };
  return { ok: true, value: { bookingReference: reference, reason, amount } };
}

export function canRequestRefund(payment, requestedAmount, alreadyReserved = 0) {
  const captured = Number(payment?.amount);
  const remaining = captured - Number(alreadyReserved || 0);
  return payment?.status === "paid" && Number.isFinite(captured) && captured > 0
    && Number.isFinite(requestedAmount) && requestedAmount > 0
    && Math.round(requestedAmount * 100) <= Math.round(remaining * 100);
}

export function resolveComplaintStatus(current, next) {
  if (!COMPLAINT_STATUSES.includes(next)) return { ok: false, message: "Choose a valid complaint status." };
  if (!COMPLAINT_STATUSES.includes(current)) return { ok: false, message: "Complaint state is invalid." };
  return { ok: true, from: current, to: next };
}

export function resolveRefundDecision(request, decision, reason) {
  if (!request || request.status !== "requested") return { ok: false, code: "REFUND_NOT_PENDING" };
  if (!["approved", "rejected"].includes(decision)) return { ok: false, code: "INVALID_DECISION" };
  const cleanReason = typeof reason === "string" ? reason.trim() : "";
  if (cleanReason.length < 5 || cleanReason.length > 1000) return { ok: false, code: "INVALID_REASON" };
  return { ok: true, decision, reason: cleanReason };
}

export function mapCustomerComplaint(row) {
  const messages = Array.isArray(row?.messages) ? row.messages.filter((message) => message.is_internal !== true) : [];
  return {
    id: row?.id ?? null, bookingId: row?.booking_id ?? null, subject: row?.subject ?? "",
    category: row?.category ?? "other", priority: row?.priority ?? "normal", status: row?.status ?? "open",
    createdAt: row?.created_at ?? null, updatedAt: row?.updated_at ?? null,
    bookingReference: one(row?.booking)?.reference ?? null,
    hotelName: one(one(row?.booking)?.hotel)?.name ?? null,
    messages: messages.map(mapMessage),
  };
}

export function mapCustomerComplaintDetail(row) {
  return {
    ...mapCustomerComplaint(row), description: row?.description ?? "",
    booking: mapBooking(row?.booking),
    messages: (Array.isArray(row?.messages) ? row.messages : []).filter((message) => message.is_internal !== true).map(mapMessage),
    events: (Array.isArray(row?.events) ? row.events : []).filter((event) => event.is_internal !== true).map((event) => ({
      type: event.event_type, fromStatus: event.from_status, toStatus: event.to_status, createdAt: event.created_at,
    })),
  };
}

export function mapAdminComplaint(row) {
  const customer = one(row?.customer); const booking = one(row?.booking);
  return {
    id: row?.id ?? null, subject: row?.subject ?? "", category: row?.category ?? "other",
    priority: row?.priority ?? "normal", status: row?.status ?? "open", createdAt: row?.created_at ?? null,
    updatedAt: row?.updated_at ?? null, customerName: customer?.full_name ?? "Name unavailable",
    customerEmail: customer?.email ?? "Email unavailable", bookingReference: one(booking)?.reference ?? null,
    hotelName: one(one(booking)?.hotel)?.name ?? null,
  };
}

export function mapAdminComplaintDetail(row) {
  const customer = one(row?.customer);
  return {
    ...mapAdminComplaint(row), customer: { id: customer?.id ?? null, fullName: customer?.full_name ?? "Name unavailable", email: customer?.email ?? null, phone: customer?.phone ?? null },
    description: row?.description ?? "", booking: mapBooking(row?.booking),
    messages: (row?.messages ?? []).map(mapMessage),
    events: (row?.events ?? []).map((event) => ({ eventType: event.event_type, fromStatus: event.from_status, toStatus: event.to_status, note: event.note, internal: event.is_internal, createdAt: event.created_at, actorName: one(event.actor)?.full_name ?? "System" })),
  };
}

export function mapRefund(row) {
  const booking = one(row?.booking); const customer = one(row?.customer);
  return {
    id: row?.id ?? null, bookingReference: one(booking)?.reference ?? "Unavailable", hotelName: one(one(booking)?.hotel)?.name ?? "Unavailable",
    customerName: customer?.full_name ?? null, customerEmail: customer?.email ?? null,
    amount: Number(row?.amount), currency: row?.currency ?? null, status: row?.status ?? "requested",
    reason: row?.reason ?? "", decisionReason: row?.decision_reason ?? null,
    requestedAt: row?.requested_at ?? null, approvedAt: row?.approved_at ?? null,
    processingAt: row?.processing_at ?? null, completedAt: row?.completed_at ?? null, rejectedAt: row?.rejected_at ?? null,
  };
}

export function mapAdminRefundDetail(row) {
  const booking = one(row?.booking); const customer = one(row?.customer); const payment = one(row?.payment);
  return {
    ...mapRefund(row), customer: { id: customer?.id ?? null, fullName: customer?.full_name ?? "Name unavailable", email: customer?.email ?? null, phone: customer?.phone ?? null },
    booking: mapBooking(booking), payment: payment ? { captured: payment.status === "paid", status: payment.status, amount: Number(payment.amount), currency: payment.currency, verifiedAt: payment.verified_at } : null,
    refundEligibility: payment?.status === "paid" ? "captured_payment_needs_policy_review" : "no_verified_capture",
    events: (row?.events ?? []).map((event) => ({ eventType: event.event_type, fromStatus: event.from_status, toStatus: event.to_status, note: event.note, providerRefundId: event.provider_refund_id, createdAt: event.created_at, actorName: one(event.actor)?.full_name ?? "System" })),
    providerRefundReference: row?.provider_refund_id ?? null,
  };
}

function one(value) { return Array.isArray(value) ? value[0] ?? null : value ?? null; }
function mapMessage(message) { return { id: message.id, authorName: one(message.author)?.full_name ?? "Support", authorRole: one(message.author)?.role ?? null, body: message.body, createdAt: message.created_at, internal: message.is_internal === true }; }
function mapBooking(value) {
  const booking = one(value); if (!booking) return null;
  const hotel = one(booking.hotel);
  return { id: booking.id ?? null, reference: booking.reference ?? null, status: booking.status ?? null, paymentStatus: booking.payment_status ?? null,
    checkIn: booking.check_in ?? null, checkOut: booking.check_out ?? null, amount: booking.amount == null ? null : Number(booking.amount), currency: booking.currency ?? null,
    roomName: booking.room_name ?? null, hotelName: hotel?.name ?? null, city: hotel?.city ?? null, country: hotel?.country ?? null,
    refundableTag: booking.refundable_tag ?? null, cancellationPolicy: booking.cancellation_policy ?? null };
}
