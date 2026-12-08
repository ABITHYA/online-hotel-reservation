import { AppError } from "../../utils/errors.js";

const CUSTOMER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const ADMIN_CUSTOMER_PROFILE_COLUMNS = "id,email,full_name,phone,created_at";
export const ADMIN_CUSTOMER_BOOKING_COLUMNS = "id,reference,check_in,check_out,adults,children_ages,rooms_count,room_name,amount,currency,status,payment_status,created_at,hotel:hotels(name)";

export function isAdminCustomerId(value) {
  return typeof value === "string" && CUSTOMER_ID.test(value);
}

export function adminCustomerProfileQuery(client, id) {
  return client.from("profiles")
    .select(ADMIN_CUSTOMER_PROFILE_COLUMNS)
    .eq("id", id)
    .eq("role", "customer")
    .maybeSingle();
}

export function adminCustomerBookingsQuery(client, userId) {
  return client.from("bookings")
    .select(ADMIN_CUSTOMER_BOOKING_COLUMNS)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
}

function safeText(value) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function relationOne(value) {
  return Array.isArray(value) ? value[0] ?? null : value ?? null;
}

export function mapAdminCustomerProfile(row) {
  return {
    id: safeText(row?.id),
    fullName: safeText(row?.full_name),
    email: safeText(row?.email),
    phone: safeText(row?.phone),
    createdAt: safeText(row?.created_at),
  };
}

export function mapAdminCustomerBooking(row) {
  const hotel = relationOne(row?.hotel);
  const amount = row?.amount == null ? null : Number(row.amount);
  const adults = Number(row?.adults);
  const rooms = Number(row?.rooms_count);

  return {
    id: safeText(row?.id),
    reference: safeText(row?.reference),
    hotelName: safeText(hotel?.name) ?? "Hotel details unavailable",
    roomName: safeText(row?.room_name),
    checkIn: safeText(row?.check_in),
    checkOut: safeText(row?.check_out),
    adults: Number.isInteger(adults) && adults >= 0 ? adults : 0,
    children: Array.isArray(row?.children_ages) ? row.children_ages.length : 0,
    rooms: Number.isInteger(rooms) && rooms >= 0 ? rooms : 0,
    amount: Number.isFinite(amount) ? amount : null,
    currency: safeText(row?.currency)?.toUpperCase() ?? null,
    bookingStatus: safeText(row?.status) ?? "unknown",
    paymentStatus: safeText(row?.payment_status) ?? "unknown",
    createdAt: safeText(row?.created_at),
  };
}

export async function loadAdminCustomerDetail({ id, authorize, getCustomer, getBookings }) {
  await authorize();

  if (!isAdminCustomerId(id)) {
    throw new AppError("VALIDATION_ERROR", "A valid customer ID is required", 400);
  }

  const customer = await getCustomer(id);
  if (!customer) {
    throw new AppError("CUSTOMER_NOT_FOUND", "Customer was not found", 404);
  }

  const bookings = await getBookings(id);
  return {
    customer: mapAdminCustomerProfile(customer),
    bookings: Array.isArray(bookings) ? bookings.map(mapAdminCustomerBooking) : [],
  };
}
