
import { getHotelDetails } from "@/lib/services/liteapi/hotels";
import { validateHotelId } from "@/lib/validation/hotel";
import { rateLimit, getClientIp } from "@/lib/security/rateLimit";
import { AppError } from "@/lib/utils/errors";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function GET(request, { params }) {
  try {
    const limit = rateLimit({
      key: `hotel-details:${getClientIp(request)}`,
      limit: 60,
      windowMs: 60_000,
    });

    if (!limit.allowed) {
      throw new AppError("RATE_LIMITED", "Too many requests. Please wait a moment", 429, {
        retryAfterSeconds: limit.retryAfter,
      });
    }

    const { hotelId: rawId } = await params;
    const hotelId = validateHotelId(rawId);

    const hotel = await getHotelDetails(hotelId);
    return ok({ hotel });
  } catch (e) {
    return fail(e);
  }
}
