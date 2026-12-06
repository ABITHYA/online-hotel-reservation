import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const BOOKING_FIELDS = "id,reference,user_id,hotel_id,room_name,check_in,check_out,amount,currency,status,payment_status,created_at,holder_first_name,holder_last_name,holder_email";
const HOTEL_FIELDS = "id,supplier,supplier_hotel_id,name,address,city,country,star_rating,main_image,details,last_synced_at,created_at";
const PROFILE_FIELDS = "id,full_name,role,created_at";
const ROW_CAP = 5000;

async function safeQuery(run) {
  try {
    const result = await run();
    if (result.error) return { data: [], count: null, error: true };
    return { data: result.data ?? [], count: result.count ?? result.data?.length ?? 0, error: false };
  } catch {
    return { data: [], count: null, error: true };
  }
}

async function readHotelRows() {
  return safeQuery(async () => getSupabaseAdmin().from("hotels")
    .select(HOTEL_FIELDS, { count: "exact" }).order("name").limit(1000));
}

async function readProfileRows() {
  return safeQuery(async () => getSupabaseAdmin().from("profiles")
    .select(PROFILE_FIELDS, { count: "exact" }).order("created_at", { ascending: false }).limit(1000));
}

async function readBookingRows({ limit = ROW_CAP } = {}) {
  return safeQuery(async () => getSupabaseAdmin().from("bookings")
    .select(BOOKING_FIELDS, { count: "exact" }).order("created_at", { ascending: false }).limit(limit));
}

async function readBookingStatusCount(status) {
  return safeQuery(async () => getSupabaseAdmin().from("bookings")
    .select("id", { count: "exact", head: true }).eq("status", status));
}

function attachHotelInfo(bookings, hotels) {
  const lookup = new Map(hotels.map((hotel) => [hotel.id, hotel]));
  return bookings.map((booking) => ({ ...booking, hotel: lookup.get(booking.hotel_id) ?? null }));
}

export async function getAdminDashboardData() {
  const [bookings, hotels, users, pending, confirmed, cancelled] = await Promise.all([
    readBookingRows(), readHotelRows(), readProfileRows(),
    readBookingStatusCount("pending_payment"), readBookingStatusCount("confirmed"), readBookingStatusCount("cancelled"),
  ]);
  const recent = bookings.data.slice(0, 10);
  const paidRows = bookings.data.filter((booking) => booking.payment_status === "paid");
  const paidInr = paidRows.filter((booking) => booking.currency === "INR");
  const statusCounts = {
    pending_payment: pending.error ? null : pending.count,
    confirmed: confirmed.error ? null : confirmed.count,
    cancelled: cancelled.error ? null : cancelled.count,
  };
  const nonInrPaidCount = paidRows.filter((booking) => booking.currency !== "INR").length;
  const revenueComplete = !bookings.error && bookings.data.length < ROW_CAP && bookings.count <= bookings.data.length;
  const revenue = paidInr.reduce((sum, booking) => sum + Number(booking.amount || 0), 0);
  const trendMap = new Map();
  const now = new Date();
  for (let offset = 5; offset >= 0; offset -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    trendMap.set(date.toISOString().slice(0, 7), { label: date.toLocaleDateString("en-IN", { month: "short" }), bookings: 0, revenue: 0 });
  }
  for (const booking of bookings.data) {
    const month = trendMap.get(String(booking.created_at || "").slice(0, 7));
    if (!month) continue;
    month.bookings += 1;
    if (booking.payment_status === "paid" && booking.currency === "INR") month.revenue += Number(booking.amount || 0);
  }
  const hotelLookup = new Map(hotels.data.map((hotel) => [hotel.id, hotel]));
  const withHotel = recent.map((booking) => ({ ...booking, hotel: hotelLookup.get(booking.hotel_id) ?? null }));

  return {
    totals: { bookings: bookings.count, hotels: hotels.count, users: users.count },
    statusCounts,
    revenue: revenueComplete ? revenue : null,
    revenueRows: paidInr.length,
    nonInrPaidCount,
    trend: [...trendMap.values()],
    recentBookings: withHotel,
    popularHotels: popularByHotel(attachHotelInfo(bookings.data, hotels.data)),
    errors: { bookings: bookings.error, hotels: hotels.error, users: users.error, statuses: pending.error || confirmed.error || cancelled.error },
    rowsTruncated: !bookings.error && bookings.data.length >= ROW_CAP,
  };
}

function popularByHotel(bookings) {
  const counts = new Map();
  for (const booking of bookings) {
    if (!booking.hotel) continue;
    const current = counts.get(booking.hotel_id) ?? { hotel: booking.hotel, count: 0 };
    current.count += 1;
    counts.set(booking.hotel_id, current);
  }
  return [...counts.values()].sort((a, b) => b.count - a.count).slice(0, 5);
}

export async function getAdminBookings() {
  const [bookings, hotels] = await Promise.all([readBookingRows({ limit: 500 }), readHotelRows()]);
  return { rows: attachHotelInfo(bookings.data, hotels.data), count: bookings.count, error: bookings.error || hotels.error, capped: bookings.data.length >= 500 };
}

export async function getAdminHotels() {
  const result = await readHotelRows();
  return { rows: result.data, count: result.count, error: result.error, capped: result.data.length >= 1000 };
}

export async function getAdminUsers() {
  const result = await readProfileRows();
  return { rows: result.data, count: result.count, error: result.error, capped: result.data.length >= 1000 };
}

export async function getAdminReportData() {
  const bookings = await readBookingRows();
  const hotels = await readHotelRows();
  const hotelLookup = new Map(hotels.data.map((hotel) => [hotel.id, hotel]));
  const byMonth = new Map();
  const now = new Date();
  for (let offset = 5; offset >= 0; offset -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    byMonth.set(date.toISOString().slice(0, 7), { label: date.toLocaleDateString("en-IN", { month: "short" }), bookings: 0, paidInr: 0 });
  }
  const popular = new Map();
  const destinations = new Map();
  const status = new Map();
  for (const booking of bookings.data) {
    const month = byMonth.get(String(booking.created_at || "").slice(0, 7));
    if (month) {
      month.bookings += 1;
      if (booking.payment_status === "paid" && booking.currency === "INR") month.paidInr += Number(booking.amount || 0);
    }
    status.set(booking.status || "unknown", (status.get(booking.status || "unknown") || 0) + 1);
    const hotel = hotelLookup.get(booking.hotel_id);
    if (hotel) {
      const key = hotel.id;
      const current = popular.get(key) || { name: hotel.name, city: hotel.city, count: 0 };
      current.count += 1;
      popular.set(key, current);
      if (hotel.city) destinations.set(hotel.city, (destinations.get(hotel.city) || 0) + 1);
    }
  }
  return {
    months: [...byMonth.values()],
    statuses: [...status.entries()].map(([name, value]) => ({ name, value })),
    popularHotels: [...popular.values()].sort((a, b) => b.count - a.count).slice(0, 8),
    popularDestinations: [...destinations.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 8),
    error: bookings.error || hotels.error,
    capped: bookings.data.length >= ROW_CAP,
  };
}
