import "server-only";

import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { AppError } from "@/lib/utils/errors";
import { isMissingReviewsTableError } from "@/lib/services/admin/admin-data.mjs";
import { getSupportDashboardCounts } from "@/lib/db/support.repo";

const BOOKING_COLUMNS = [
  "id,reference,check_in,check_out,adults,children_ages,rooms_count,room_name,amount,currency,status,payment_status,created_at",
  "hotel:hotels(name)",
  "customer:profiles(full_name)",
].join(",");

const ADMIN_BOOKING_DETAIL_COLUMNS = [
  "id,reference,user_id,hotel_id,room_id,room_name,room_details,check_in,check_out,adults,children_ages,rooms_count,amount,currency,status,payment_status,created_at,updated_at,supplier_status,supplier_booking_id",
  "hotel:hotels(id,name,city,country)",
  "customer:profiles(id,full_name,email,phone,role,created_at)",
].join(",");

function check(error, message) {
  if (error) {
    console.error("[db:admin]", error.code, error.message);
    throw new AppError("DB_ERROR", message, 500);
  }
}

async function countRows(table, column = "id", value) {
  let query = getSupabaseAdmin().from(table).select("id", { count: "exact", head: true });
  if (column && value !== undefined) query = query.eq(column, value);
  const { count, error } = await query;
  check(error, "Could not load dashboard data");
  return count ?? 0;
}

export async function getAdminDashboardData() {
  const [customers, hotels, bookings, pendingBookings, confirmedBookings, cancelledBookings, completedBookings, awaitingPayment, confirming, pendingReviewsResult, recentResult, supportCounts] = await Promise.all([
    countRows("profiles", "role", "customer"),
    countRows("hotels"),
    countRows("bookings"),
    countRows("bookings", "status", "pending_payment"),
    countRows("bookings", "status", "confirmed"),
    countRows("bookings", "status", "cancelled"),
    countRows("bookings", "status", "completed"),
    countRows("bookings", "status", "pending_payment"),
    countRows("bookings", "status", "confirming"),
    getSupabaseAdmin().from("reviews").select("id", { count: "exact", head: true }).eq("status", "pending"),
    getSupabaseAdmin().from("bookings").select(BOOKING_COLUMNS).order("created_at", { ascending: false }).limit(8),
    getSupportDashboardCounts(),
  ]);

  check(recentResult.error, "Could not load recent bookings");
  const reviewsAvailable = !pendingReviewsResult.error || !isMissingReviewsTableError(pendingReviewsResult.error);
  if (reviewsAvailable) check(pendingReviewsResult.error, "Could not load dashboard data");

  return {
    counts: {
      users: customers,
      customers,
      hotels,
      bookings,
      pendingBookings,
      confirmedBookings,
      cancelledBookings,
      completedBookings,
      awaitingPayment,
      confirming,
      pendingReviews: reviewsAvailable ? pendingReviewsResult.count ?? 0 : null,
    },
    reviewsAvailable,
    supportCounts,
    recentBookings: recentResult.data ?? [],
  };
}

export async function listAdminUsers({ offset, limit }) {
  const { data, count, error } = await getSupabaseAdmin()
    .from("profiles")
    .select("id,email,full_name,role,created_at", { count: "exact" })
    .eq("role", "customer")
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);
  check(error, "Could not load users");
  return { rows: data ?? [], total: count ?? 0 };
}

export async function getAdminBookingById(id) {
  const { data, error } = await getSupabaseAdmin()
    .from("bookings")
    .select(ADMIN_BOOKING_DETAIL_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  check(error, "Could not load booking details");
  return data ?? null;
}

export async function listAdminBookings({ offset, limit, status = null, search = "" }) {
  let query = getSupabaseAdmin()
    .from("bookings")
    .select(BOOKING_COLUMNS, { count: "exact" })
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);
  if (status) query = query.eq("status", status);
  if (search) {
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (uuid.test(search)) query = query.eq("id", search);
    else query = query.ilike("reference", `%${search.replace(/[\\%_]/g, "\\$&")}%`);
  }
  const { data, count, error } = await query;
  check(error, "Could not load bookings");
  return { rows: data ?? [], total: count ?? 0 };
}

export async function getAdminCustomerById(id) {
  const { data, error } = await getSupabaseAdmin()
    .from("profiles")
    .select("id,email,full_name,phone,role,created_at,updated_at")
    .eq("id", id)
    .eq("role", "customer")
    .maybeSingle();
  check(error, "Could not load customer profile");
  return data ?? null;
}

export async function listAdminCustomerBookings(userId) {
  const { data, error } = await getSupabaseAdmin()
    .from("bookings")
    .select("id,reference,hotel_id,room_name,check_in,check_out,adults,children_ages,rooms_count,amount,currency,status,payment_status,created_at,hotel:hotels(name)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  check(error, "Could not load customer booking history");
  return data ?? [];
}

export async function listAdminHotels({ offset, limit }) {
  const { data, count, error } = await getSupabaseAdmin()
    .from("hotels")
    .select("id,supplier,supplier_hotel_id,name,address,city,country,star_rating,last_synced_at,created_at", { count: "exact" })
    .order("name", { ascending: true })
    .range(offset, offset + limit - 1);
  check(error, "Could not load hotels");
  return { rows: data ?? [], total: count ?? 0 };
}

export async function listAdminRooms({ offset, limit }) {
  const { data, count, error } = await getSupabaseAdmin()
    .from("rooms")
    .select("id,hotel_id,supplier_room_id,name,details,created_at,hotel:hotels(name,supplier_hotel_id)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);
  check(error, "Could not load rooms");
  return { rows: data ?? [], total: count ?? 0 };
}
