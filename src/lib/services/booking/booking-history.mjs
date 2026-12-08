export const BOOKING_HISTORY_COLUMNS = [
  "id",
  "reference",
  "hotel_id",
  "room_name",
  "check_in",
  "check_out",
  "adults",
  "children_ages",
  "rooms_count",
  "guests",
  "amount",
  "currency",
  "payment_status",
  "status",
  "created_at",
  "hotel:hotels(name)",
  "payments(razorpay_payment_id,status)",
].join(",");

// Keep the ownership predicate in one testable query builder. Callers must pass
// the authenticated user's ID; an unscoped booking-history query is rejected.
export function ownedBookingHistoryQuery(client, userId) {
  if (typeof userId !== "string" || !userId.trim()) {
    throw new TypeError("An authenticated user ID is required");
  }

  return client
    .from("bookings")
    .select(BOOKING_HISTORY_COLUMNS)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
}

function safeText(value) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function primaryGuestNames(value) {
  if (!Array.isArray(value)) return [];

  return value
    .map((guest) => {
      const firstName = safeText(guest?.firstName ?? guest?.first_name);
      const lastName = safeText(guest?.lastName ?? guest?.last_name);
      return [firstName, lastName].filter(Boolean).join(" ");
    })
    .filter(Boolean);
}

function hotelName(value) {
  const relatedHotel = Array.isArray(value) ? value[0] : value;
  return safeText(relatedHotel?.name) ?? "Hotel details unavailable";
}

function count(value) {
  const number = Number(value);
  return Number.isInteger(number) && number >= 0 ? number : 0;
}

function paidPaymentId(value) {
  const rows = Array.isArray(value) ? value : value ? [value] : [];
  const paid = rows.filter((payment) => payment?.status === "paid" && safeText(payment?.razorpay_payment_id));
  return paid.length === 1 ? safeText(paid[0].razorpay_payment_id) : null;
}

export function mapBookingHistoryRow(row) {
  const childCount = Array.isArray(row?.children_ages) ? row.children_ages.length : 0;
  const adults = count(row?.adults);
  const amount = Number(row?.amount);
  const currency = safeText(row?.currency)?.toUpperCase() ?? null;
  const guestSummary = [
    `${adults} ${adults === 1 ? "adult" : "adults"}`,
    ...(childCount ? [`${childCount} ${childCount === 1 ? "child" : "children"}`] : []),
  ].join(", ");

  return {
    id: safeText(row?.id),
    reference: safeText(row?.reference) ?? "Reference unavailable",
    hotelId: safeText(row?.hotel_id),
    hotelName: hotelName(row?.hotel),
    checkIn: safeText(row?.check_in),
    checkOut: safeText(row?.check_out),
    adults,
    children: childCount,
    guestCount: adults + childCount,
    guestSummary,
    primaryGuests: primaryGuestNames(row?.guests),
    rooms: count(row?.rooms_count),
    roomName: safeText(row?.room_name),
    amount: Number.isFinite(amount) ? amount : null,
    currency: currency && /^[A-Z]{3}$/.test(currency) ? currency : null,
    paymentStatus: safeText(row?.payment_status) ?? "unknown",
    paymentId: row?.payment_status === "paid" ? paidPaymentId(row?.payments) : null,
    bookingStatus: safeText(row?.status) ?? "unknown",
  };
}

export function mapBookingHistoryRows(rows) {
  return Array.isArray(rows) ? rows.map(mapBookingHistoryRow) : [];
}
