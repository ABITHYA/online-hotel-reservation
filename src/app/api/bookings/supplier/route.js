import { createSupplierBooking } from "@/lib/services/booking/supplier-booking.service";
import { requireUser } from "@/lib/auth/session";
import { assertSameOrigin, parseJson } from "@/lib/security/request";
import { rateLimit } from "@/lib/security/rateLimit";
import { AppError } from "@/lib/utils/errors";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const limit = rateLimit({ key: `supplier-booking:${user.id}`, limit: 3, windowMs: 60_000 });
    if (!limit.allowed) {
      throw new AppError("RATE_LIMITED", "Too many requests. Please wait a moment", 429, {
        retryAfterSeconds: limit.retryAfter,
      });
    }

    const input = await parseJson(request);
    if (typeof input.bookingId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.bookingId)) {
      throw new AppError("VALIDATION_ERROR", "A valid booking reference is required", 400);
    }

    const result = await createSupplierBooking({
      user,
      bookingId: input.bookingId,
    });

    return ok({ booking: result.booking, pending: result.pending }, result.pending ? 202 : 200);
  } catch (error) {
    return fail(error);
  }
}
