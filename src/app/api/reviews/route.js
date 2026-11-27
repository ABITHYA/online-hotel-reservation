
import { requireUser } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { assertSameOrigin, parseJson } from "@/lib/security/request";
import { AppError } from "@/lib/utils/errors";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

// GET: Retrieve published reviews for a hotel
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const hotelId = searchParams.get("hotel_id");

    if (!hotelId) {
      throw new AppError(
        "VALIDATION_ERROR",
        "Hotel ID is required",
        400
      );
    }

    const { data, error } = await getSupabaseAdmin()
      .from("reviews")
      .select(`
       id,
hotel_id,
rating,
title,
body,
created_at,
profiles (
  full_name
)
        )
      `)
      .eq("hotel_id", hotelId)
      .eq("status", "published")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("[reviews GET error]", error);
      throw new AppError("DB_ERROR", "Could not load reviews", 500);
    }

    return ok({ reviews: data || [] });
  } catch (e) {
    return fail(e);
  }
}

// POST: Submit a review for a confirmed booking
export async function POST(request) {
  try {
    assertSameOrigin(request);

    const user = await requireUser();
    const body = await parseJson(request);

    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (
      typeof body.hotel_id !== "string" ||
      !uuidRegex.test(body.hotel_id)
    ) {
      throw new AppError("VALIDATION_ERROR", "Valid hotel ID is required", 400);
    }

    if (
      typeof body.booking_id !== "string" ||
      !uuidRegex.test(body.booking_id)
    ) {
      throw new AppError("VALIDATION_ERROR", "Valid booking ID is required", 400);
    }

    if (
      !Number.isInteger(body.rating) ||
      body.rating < 1 ||
      body.rating > 5
    ) {
      throw new AppError("VALIDATION_ERROR", "Rating must be between 1 and 5", 400);
    }

    const title =
      typeof body.title === "string" ? body.title.trim() : null;

    const reviewBody =
      typeof body.body === "string" ? body.body.trim() : "";

    if (title && title.length > 120) {
      throw new AppError("VALIDATION_ERROR", "Title must be 120 characters or fewer", 400);
    }

    if (reviewBody.length < 10 || reviewBody.length > 4000) {
      throw new AppError(
        "VALIDATION_ERROR",
        "Review must contain between 10 and 4000 characters",
        400
      );
    }

    const db = getSupabaseAdmin();

    // Verify that this booking belongs to the customer
    const { data: booking, error: bookingError } = await db
      .from("bookings")
      .select("id, user_id, hotel_id, status")
      .eq("id", body.booking_id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (bookingError) {
      console.error("[reviews booking check error]", bookingError);
      throw new AppError("DB_ERROR", "Could not verify booking", 500);
    }

    if (!booking) {
      throw new AppError("BOOKING_NOT_FOUND", "Booking not found", 404);
    }

    if (
      booking.status !== "confirmed" ||
      booking.hotel_id !== body.hotel_id
    ) {
      throw new AppError(
        "REVIEW_NOT_ALLOWED",
        "You can review only a confirmed booking for this hotel",
        403
      );
    }

    const { data, error } = await db
      .from("reviews")
      .insert({
        user_id: user.id,
        hotel_id: body.hotel_id,
        booking_id: body.booking_id,
        rating: body.rating,
        title: title || null,
        body: reviewBody,
        status: "published",
      })
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        throw new AppError(
          "REVIEW_ALREADY_EXISTS",
          "You have already reviewed this booking",
          409
        );
      }

      console.error("[reviews POST error]", error);
      throw new AppError("DB_ERROR", "Could not submit review", 500);
    }

    return ok({
      review: data,
      message: "Review submitted successfully",
    });
  } catch (e) {
    return fail(e);
  }
}
