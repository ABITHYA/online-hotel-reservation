export const ADMIN_BOOKING_STATUSES = Object.freeze([
  "pending_payment",
  "payment_verified",
  "confirming",
  "confirmed",
  "failed",
  "needs_review",
  "cancelled",
]);

// The dashboard can load recent bookings before the optional Phase 17 refund
// migration is installed. Keep its projection independent of booking_refunds.
export const ADMIN_DASHBOARD_BOOKING_COLUMNS = [
  "id,reference,check_in,check_out,adults,children_ages,rooms_count,amount,currency,status,payment_status,created_at",
  "hotel:hotels(name)",
  "customer:profiles(full_name)",
].join(",");

// Refund storage is added separately from the core booking schema. A missing
// Phase 17 table must not prevent the admin from reading booking records.
export const ADMIN_BOOKING_COLUMNS = [
  "id,reference,check_in,check_out,adults,children_ages,rooms_count,amount,currency,status,payment_status,created_at",
  "hotel:hotels(name)",
  "customer:profiles(full_name)",
].join(",");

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

export const ADMIN_HOTEL_LIST_COLUMNS =
  "id,supplier,supplier_hotel_id,name,address,city,country,star_rating,main_image,details,last_synced_at,created_at";
export const ADMIN_ROOM_LIST_COLUMNS =
  "id,hotel_id,supplier_room_id,name,created_at,hotel:hotels(name,supplier_hotel_id)";

export function adminHotelsListQuery(client, { offset, limit }) {
  return client
    .from("hotels")
    .select(ADMIN_HOTEL_LIST_COLUMNS, { count: "exact" })
    .order("name", { ascending: true })
    .range(offset, offset + limit - 1);
}

export function adminRoomsListQuery(client, { offset, limit }) {
  return client
    .from("rooms")
    .select(ADMIN_ROOM_LIST_COLUMNS, { count: "exact" })
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);
}

export function buildAdminListResponse(key, { rows, total }, { page, limit }) {
  return {
    [key]: Array.isArray(rows) ? rows : [],
    pagination: { page, limit, total: Number.isFinite(total) ? total : 0 },
  };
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
  const refund = relatedOne(row?.refund);
  const amount = Number(row?.amount);
  return {
    id: text(row?.id),
    reference: text(row?.reference, "Reference unavailable"),
    hotelName: text(hotel?.name, "Hotel details unavailable"),
    customerName: text(customer?.full_name, "Customer name unavailable"),
    checkIn: text(row?.check_in),
    checkOut: text(row?.check_out),
    adults,
    children,
    rooms: Number.isInteger(Number(row?.rooms_count)) ? Number(row.rooms_count) : 0,
    bookingStatus: text(row?.status, "unknown"),
    paymentStatus: text(row?.payment_status, "unknown"),
    amount: Number.isFinite(amount) ? amount : null,
    currency: text(row?.currency)?.trim() ?? null,
    refund: refund ? {
      id: text(refund.id),
      amountPaise: Number.isSafeInteger(Number(refund.amount_paise)) ? Number(refund.amount_paise) : null,
      currency: text(refund.currency)?.trim() ?? null,
      status: text(refund.status, "unknown"),
      failureCode: text(refund.failure_code),
      failureDescription: text(refund.failure_description),
    } : null,
    createdAt: text(row?.created_at),
  };
}

export function isMissingReviewsTableError(error) {
  return error?.code === "42P01" || error?.code === "PGRST205";
}

export function isMissingBookingRefundsTableError(error) {
  return error?.code === "42P01" || error?.code === "PGRST205";
}

// Used by admin routes so authorization always completes before data access.
export async function withAdminAuthorization(authorize, action) {
  const admin = await authorize();
  return action(admin);
}
