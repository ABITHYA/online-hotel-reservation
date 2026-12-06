import { requireUser } from "@/lib/auth/session";
import { getBookingConfirmationEmailForUser } from "@/lib/db/bookings.repo";
import { assertSameOrigin } from "@/lib/security/request";
import { rateLimit } from "@/lib/security/rateLimit";
import { AppError } from "@/lib/utils/errors";
import { sendBookingConfirmationEmail } from "@/lib/services/booking/resend.service";
import { fail, ok } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request, { params }) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const bookingId = (await params)?.id;
    if (typeof bookingId !== "string" || !UUID.test(bookingId)) {
      throw new AppError("VALIDATION_ERROR", "A valid booking ID is required", 400);
    }

    const limit = rateLimit({
      key: `booking-confirmation-email:${user.id}:${bookingId}`,
      limit: 1,
      windowMs: 60_000,
    });
    if (!limit.allowed) {
      throw new AppError("RATE_LIMITED", "A confirmation email was requested recently. Please wait before trying again", 429, {
        retryAfterSeconds: limit.retryAfter,
      });
    }

    const booking = await getBookingConfirmationEmailForUser(bookingId, user.id);
    if (!booking) throw new AppError("BOOKING_NOT_FOUND", "Booking was not found", 404);

    return ok(await sendBookingConfirmationEmail({ booking, user }));
  } catch (error) {
    return fail(error);
  }
}
