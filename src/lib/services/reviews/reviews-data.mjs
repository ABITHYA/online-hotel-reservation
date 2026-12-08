const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const REVIEW_FIELDS = new Set(["booking_id", "rating", "title", "body"]);
const INVALID_TEXT_CONTROLS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

export function isUuid(value) {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

export function validateReviewInput(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, message: "Provide review details." };
  }
  if (Object.keys(input).some((key) => !REVIEW_FIELDS.has(key))) {
    return { ok: false, message: "Only booking, rating, title, and review text may be submitted." };
  }
  if (!isUuid(input.booking_id)) {
    return { ok: false, message: "A valid booking is required." };
  }
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
    return { ok: false, message: "Rating must be between 1 and 5." };
  }

  const title = typeof input.title === "string" ? input.title.trim() : "";
  const body = typeof input.body === "string" ? input.body.trim().replace(/\r\n?/g, "\n") : "";
  if (title.length < 3 || title.length > 120 || /[\r\n]/.test(title) || INVALID_TEXT_CONTROLS.test(title)) {
    return { ok: false, message: "Review title must be 3 to 120 characters." };
  }
  if (body.length < 10 || body.length > 4000 || INVALID_TEXT_CONTROLS.test(body)) {
    return { ok: false, message: "Review text must be 10 to 4,000 characters." };
  }

  return { ok: true, value: { bookingId: input.booking_id, rating: input.rating, title, body } };
}

export function isReviewEligibleBooking(booking, userId) {
  return Boolean(
    booking &&
    typeof userId === "string" &&
    booking.user_id === userId &&
    booking.status === "confirmed" &&
    typeof booking.hotel_id === "string"
  );
}

export function buildPendingReview({ userId, booking, rating, title, body }) {
  return {
    user_id: userId,
    hotel_id: booking.hotel_id,
    booking_id: booking.id,
    rating,
    title,
    body,
    status: "pending",
  };
}

export function mapOwnReview(row) {
  return {
    id: row?.id ?? null,
    bookingId: row?.booking_id ?? null,
    hotelId: row?.hotel_id ?? null,
    rating: row?.rating ?? null,
    title: row?.title ?? "",
    body: row?.body ?? "",
    status: row?.status ?? "pending",
    createdAt: row?.created_at ?? null,
  };
}

export function mapOwnReviews(rows) {
  return Array.isArray(rows) ? rows.map(mapOwnReview) : [];
}

export function mapPublicReview(row) {
  return {
    id: row?.id ?? null,
    rating: row?.rating ?? null,
    title: row?.title ?? "",
    body: row?.body ?? "",
    createdAt: row?.created_at ?? null,
  };
}

export function mapPublicReviews(rows) {
  return Array.isArray(rows) ? rows.filter((row) => row?.status === "published").map(mapPublicReview) : [];
}

function related(value) {
  return Array.isArray(value) ? value[0] ?? null : value ?? null;
}

export function mapAdminReview(row) {
  const customer = related(row?.customer);
  return {
    id: row?.id ?? null,
    rating: row?.rating ?? null,
    title: row?.title ?? "",
    body: row?.body ?? "",
    status: row?.status ?? "pending",
    createdAt: row?.created_at ?? null,
    hotelName: related(row?.hotel)?.name ?? "Hotel unavailable",
    customerName: customer?.full_name ?? "Customer unavailable",
    bookingReference: related(row?.booking)?.reference ?? null,
  };
}

export function mapAdminReviews(rows) {
  return Array.isArray(rows) ? rows.map(mapAdminReview) : [];
}
