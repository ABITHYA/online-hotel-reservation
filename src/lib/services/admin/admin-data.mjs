export const ADMIN_BOOKING_STATUSES = Object.freeze([
  "pending_payment",
  "payment_verified",
  "confirming",
  "confirmed",
  "completed",
  "failed",
  "needs_review",
  "cancelled",
]);

export function parseAdminPagination(searchParams) {
  const rawPage = searchParams?.get?.("page");
  const rawLimit = searchParams?.get?.("limit");
  const parsedPage = rawPage === null || rawPage === undefined ? 1 : Number(rawPage);
  const parsedLimit = rawLimit === null || rawLimit === undefined ? 25 : Number(rawLimit);
  const page = Number.isSafeInteger(parsedPage) && parsedPage > 0
    ? Math.min(parsedPage, 100_000)
    : 1;
  const limit = Number.isSafeInteger(parsedLimit) && parsedLimit > 0
    ? Math.min(parsedLimit, 50)
    : 25;

  return { page, limit, offset: (page - 1) * limit };
}

export function isAdminBookingStatus(value) {
  return ADMIN_BOOKING_STATUSES.includes(value);
}

function text(value, fallback = null) {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function relatedOne(value) {
  return Array.isArray(value) ? value[0] ?? null : value ?? null;
}

export function mapAdminUser(row) {
  return {
    id: text(row?.id),
    fullName: text(row?.full_name, "Name unavailable"),
    email: text(row?.email, "Email unavailable"),
    role: text(row?.role, "customer"),
    createdAt: text(row?.created_at),
  };
}

export function mapAdminBooking(row) {
  const children = Array.isArray(row?.children_ages) ? row.children_ages.length : 0;
  const adults = Number.isInteger(Number(row?.adults)) ? Number(row.adults) : 0;
  const hotel = relatedOne(row?.hotel);
  const customer = relatedOne(row?.customer);
  return {
    id: text(row?.id),
    reference: text(row?.reference, "Reference unavailable"),
    hotelName: text(hotel?.name, "Hotel details unavailable"),
    customerName: text(customer?.full_name, "Customer name unavailable"),
    roomName: text(row?.room_name, "Room details unavailable"),
    amount: Number.isFinite(Number(row?.amount)) ? Number(row.amount) : null,
    currency: text(row?.currency)?.trim().toUpperCase() ?? null,
    checkIn: text(row?.check_in),
    checkOut: text(row?.check_out),
    adults,
    children,
    rooms: Number.isInteger(Number(row?.rooms_count)) ? Number(row.rooms_count) : 0,
    bookingStatus: text(row?.status, "unknown"),
    paymentStatus: text(row?.payment_status, "unknown"),
    createdAt: text(row?.created_at),
  };
}

export function mapAdminBookingDetail(row) {
  const hotel = relatedOne(row?.hotel);
  const customer = relatedOne(row?.customer);
  return {
    id: text(row?.id),
    reference: text(row?.reference, "Reference unavailable"),
    bookingStatus: text(row?.status, "unknown"),
    paymentStatus: text(row?.payment_status, "unknown"),
    checkIn: text(row?.check_in),
    checkOut: text(row?.check_out),
    adults: Number.isInteger(Number(row?.adults)) ? Number(row.adults) : 0,
    children: Array.isArray(row?.children_ages) ? row.children_ages.length : 0,
    rooms: Number.isInteger(Number(row?.rooms_count)) ? Number(row.rooms_count) : 0,
    roomName: text(row?.room_name, "Room details unavailable"),
    amount: Number.isFinite(Number(row?.amount)) ? Number(row.amount) : null,
    currency: text(row?.currency)?.trim().toUpperCase() ?? null,
    createdAt: text(row?.created_at),
    updatedAt: text(row?.updated_at),
    supplierConfirmed: String(row?.supplier_status ?? "").toUpperCase() === "CONFIRMED" && Boolean(row?.supplier_booking_id),
    hotel: {
      id: text(hotel?.id),
      name: text(hotel?.name, "Hotel details unavailable"),
      city: text(hotel?.city),
      country: text(hotel?.country),
    },
    customer: {
      id: text(customer?.id),
      fullName: text(customer?.full_name, "Name unavailable"),
      email: text(customer?.email),
      phone: text(customer?.phone),
    },
  };
}

export function isMissingReviewsTableError(error) {
  return error?.code === "42P01" || error?.code === "PGRST205";
}

// Used by admin routes so authorization always completes before data access.
export async function withAdminAuthorization(authorize, action) {
  const admin = await authorize();
  return action(admin);
}
