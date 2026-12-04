import "server-only";

import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { AppError } from "@/lib/utils/errors";
import { isMissingReviewsTableError } from "@/lib/services/admin/admin-data.mjs";

const BOOKING_COLUMNS = [
  "id,reference,check_in,check_out,adults,children_ages,rooms_count,status,payment_status,created_at",
  "hotel:hotels(name)",
  "customer:profiles(full_name)",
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
  const [users, hotels, bookings, awaitingPayment, confirming, pendingReviewsResult, recentResult] = await Promise.all([
    countRows("profiles"),
    countRows("hotels"),
    countRows("bookings"),
    countRows("bookings", "status", "pending_payment"),
    countRows("bookings", "status", "confirming"),
    getSupabaseAdmin().from("reviews").select("id", { count: "exact", head: true }).eq("status", "pending"),
    getSupabaseAdmin().from("bookings").select(BOOKING_COLUMNS).order("created_at", { ascending: false }).limit(8),
  ]);

  check(recentResult.error, "Could not load recent bookings");
  const reviewsAvailable = !pendingReviewsResult.error || !isMissingReviewsTableError(pendingReviewsResult.error);
  if (reviewsAvailable) check(pendingReviewsResult.error, "Could not load dashboard data");

  return {
    counts: {
      users,
      hotels,
      bookings,
      awaitingPayment,
      confirming,
      pendingReviews: reviewsAvailable ? pendingReviewsResult.count ?? 0 : null,
    },
    reviewsAvailable,
    recentBookings: recentResult.data ?? [],
  };
}

export async function listAdminUsers({ offset, limit }) {
  const { data, count, error } = await getSupabaseAdmin()
    .from("profiles")
    .select("email,full_name,role,created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);
  check(error, "Could not load users");
  return { rows: data ?? [], total: count ?? 0 };
}

export async function listAdminBookings({ offset, limit, status = null }) {
  let query = getSupabaseAdmin()
    .from("bookings")
    .select(BOOKING_COLUMNS, { count: "exact" })
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);
  if (status) query = query.eq("status", status);
  const { data, count, error } = await query;
  check(error, "Could not load bookings");
  return { rows: data ?? [], total: count ?? 0 };
}
