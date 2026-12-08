import "server-only";

import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { AppError } from "@/lib/utils/errors";

const OWN_COLUMNS = "id, user_id, hotel_id, booking_id, rating, title, body, status, created_at";
const ADMIN_COLUMNS = "id, user_id, hotel_id, booking_id, rating, title, body, status, created_at, hotel:hotels(name), booking:bookings(reference), customer:profiles(full_name)";

function dbError(error, message) {
  console.error("[db:reviews]", error.code, error.message);
  if (["42501", "42703", "42P01", "PGRST204", "PGRST205"].includes(error.code)) {
    return new AppError("REVIEWS_MIGRATION_REQUIRED", "Review moderation storage is not set up correctly. Verify the Phase 14 and Phase 20 database migrations.", 503);
  }
  return new AppError("DB_ERROR", message, 500);
}

export async function listPublishedReviewsForHotel(hotelId) {
  const { data, error } = await getSupabaseAdmin()
    .from("reviews")
    .select("id, rating, title, body, created_at")
    .eq("hotel_id", hotelId)
    .eq("status", "published")
    .order("created_at", { ascending: false });
  if (error) throw dbError(error, "Could not load hotel reviews");
  return Array.isArray(data) ? data : [];
}

export async function listReviewsForUser(userId) {
  const { data, error } = await getSupabaseAdmin()
    .from("reviews")
    .select(OWN_COLUMNS)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw dbError(error, "Could not load your reviews");
  return Array.isArray(data) ? data : [];
}

export async function createReview(row) {
  const { data, error } = await getSupabaseAdmin()
    .from("reviews")
    .insert(row)
    .select(OWN_COLUMNS)
    .single();
  if (error?.code === "23505") {
    throw new AppError("REVIEW_ALREADY_EXISTS", "You have already reviewed this booking", 409);
  }
  if (error) throw dbError(error, "Could not submit review");
  return data;
}

export async function listAdminReviews() {
  const { data, error } = await getSupabaseAdmin()
    .from("reviews")
    .select(ADMIN_COLUMNS)
    .order("created_at", { ascending: false });
  if (error) throw dbError(error, "Could not load reviews for administration");
  return Array.isArray(data) ? data : [];
}

export async function moderatePendingReview(reviewId, status) {
  const { data, error } = await getSupabaseAdmin()
    .from("reviews")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", reviewId)
    .eq("status", "pending")
    .select("id, status, updated_at")
    .maybeSingle();
  if (error) throw dbError(error, "Could not moderate review");
  return data ?? null;
}
