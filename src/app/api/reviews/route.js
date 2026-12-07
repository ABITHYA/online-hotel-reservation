import { requireUser } from "@/lib/auth/session";
import { getBookingForUser } from "@/lib/db/bookings.repo";
import {
  createReview,
  listPublishedReviewsForHotel,
  listReviewsForUser,
} from "@/lib/db/reviews.repo";
import {
  isReviewEligibleBooking,
  isUuid,
  mapOwnReview,
  mapOwnReviews,
  mapPublicReviews,
  validateReviewInput,
} from "@/lib/services/reviews/reviews-data.mjs";
import { assertSameOrigin, parseJson } from "@/lib/security/request";
import { AppError } from "@/lib/utils/errors";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    if (searchParams.get("mine") === "true") {
      const user = await requireUser();
      const rows = await listReviewsForUser(user.id);
      return ok({ reviews: mapOwnReviews(rows) });
    }

    const hotelId = searchParams.get("hotel_id");
    if (!isUuid(hotelId)) {
      throw new AppError("VALIDATION_ERROR", "A valid hotel ID is required", 400);
    }
    const rows = await listPublishedReviewsForHotel(hotelId);
    return ok({ reviews: mapPublicReviews(rows) });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const validation = validateReviewInput(await parseJson(request));
    if (!validation.ok) {
      throw new AppError("VALIDATION_ERROR", validation.message, 400);
    }

    const booking = await getBookingForUser(validation.value.bookingId, user.id);
    if (!booking) throw new AppError("BOOKING_NOT_FOUND", "Booking not found", 404);
    if (!isReviewEligibleBooking(booking, user.id)) {
      throw new AppError("REVIEW_NOT_ALLOWED", "Only your confirmed bookings can be reviewed", 403);
    }

    // hotel_id and user_id come from the owner-scoped booking and validated session.
    // status is omitted so the database default keeps every new review pending.
    const review = await createReview({
      user_id: user.id,
      hotel_id: booking.hotel_id,
      booking_id: booking.id,
      rating: validation.value.rating,
      title: validation.value.title,
      body: validation.value.body,
    });
    return ok({
      review: mapOwnReview(review),
      message: "Review submitted for moderation",
    }, 201);
  } catch (error) {
    return fail(error);
  }
}
