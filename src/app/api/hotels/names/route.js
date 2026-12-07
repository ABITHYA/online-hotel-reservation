import { searchHotelsByName } from "@/lib/services/liteapi/hotels";
import { validateDestinationQuery } from "@/lib/validation/search";
import { rateLimit, getClientIp } from "@/lib/security/rateLimit";
import { AppError } from "@/lib/utils/errors";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const limit = rateLimit({ key: `hotel-names:${getClientIp(request)}`, limit: 30, windowMs: 60_000 });
    if (!limit.allowed) {
      throw new AppError("RATE_LIMITED", "Too many searches. Please wait a moment", 429, {
        retryAfterSeconds: limit.retryAfter,
      });
    }

    const query = validateDestinationQuery(new URL(request.url).searchParams.get("q"));
    const hotels = await searchHotelsByName(query);
    return ok({ query, hotels });
  } catch (error) {
    return fail(error);
  }
}
