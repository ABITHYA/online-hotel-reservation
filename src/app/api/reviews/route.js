import { requireUser } from "@/lib/auth/session";
import { getBookingForUser } from "@/lib/db/bookings.repo";
import { getHotelBySupplierId } from "@/lib/db/hotels.repo";
import {
  createReview,
  listPublishedReviewsForHotel,
  listReviewsForUser,
} from "@/lib/db/reviews.repo";
import {
  isReviewEligibleBooking,
  isUuid,
  buildPendingReview,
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

    const requestedHotelId = searchParams.get("hotel_id")?.trim() ?? "";
    if (!requestedHotelId || requestedHotelId.length > 200 || /[\u0000-\u001f\u007f]/.test(requestedHotelId)) {
      throw new AppError("VALIDATION_ERROR", "A valid hotel ID is required", 400);
    }
    const hotel = isUuid(requestedHotelId) ? { id: requestedHotelId } : await getHotelBySupplierId(requestedHotelId);
    if (!hotel) return ok({ reviews: [] });
    const hotelId = hotel.id;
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

    // Identity, hotel, booking, and moderation status are server controlled.
    const review = await createReview(buildPendingReview({
      userId: user.id,
      booking,
      ...validation.value,
    }));
    return ok({
      review: mapOwnReview(review),
      message: "Review submitted for moderation",
    }, 201);
  } catch (error) {
    return fail(error);
  }
}
