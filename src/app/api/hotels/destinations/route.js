import { searchDestinations } from "@/lib/services/liteapi/places";
import { validateDestinationQuery } from "@/lib/validation/search";
import { rateLimit, getClientIp } from "@/lib/security/rateLimit";
import { AppError } from "@/lib/utils/errors";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    // Rate limit first, so invalid and repeated requests are counted too
    const limit = rateLimit({
      key: `destinations:${getClientIp(request)}`,
      limit: 30,
      windowMs: 60_000,
    });
    if (!limit.allowed) {
      throw new AppError("RATE_LIMITED", "Too many searches. Please wait a moment", 429, {
        retryAfterSeconds: limit.retryAfter,
      });
    }

    const q = validateDestinationQuery(new URL(request.url).searchParams.get("q"));
    const destinations = await searchDestinations(q);

    return ok({ query: q, destinations });
  } catch (e) {
    return fail(e);
  }
}