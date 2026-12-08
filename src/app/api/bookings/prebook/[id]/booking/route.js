import { createPendingBookingFromPrebook } from "@/lib/services/booking/pending-booking.service";
import { validateUuid } from "@/lib/validation/prebook";
import { requireUser } from "@/lib/auth/session";
import { assertSameOrigin, parseJson } from "@/lib/security/request";
import { rateLimit } from "@/lib/security/rateLimit";
import { AppError } from "@/lib/utils/errors";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function POST(request, { params }) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const limit = rateLimit({ key: `booking-create:${user.id}`, limit: 5, windowMs: 60_000 });
    if (!limit.allowed) {
      throw new AppError("RATE_LIMITED", "Too many requests. Please wait a moment", 429, {
        retryAfterSeconds: limit.retryAfter,
      });
    }

    const prebookId = validateUuid((await params).id);
    const input = await parseJson(request);
    const result = await createPendingBookingFromPrebook({
      user,
      prebookId,
      holder: input.holder,
      guests: input.guests,
      whatsappCoordinationConsent: input.whatsappCoordinationConsent === true,
    });

    return ok({ booking: result.booking, reused: !result.created }, result.created ? 201 : 200);
  } catch (error) {
    return fail(error);
  }
}
