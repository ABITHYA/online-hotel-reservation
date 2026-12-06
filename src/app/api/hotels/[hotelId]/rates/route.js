import { attachOfferTokens } from "@/lib/services/liteapi/offerTokens";
import { getHotelRates } from "@/lib/services/liteapi/rates";
import { SEARCH_CURRENCY } from "@/lib/services/liteapi/search";
import { validateRatesInput } from "@/lib/validation/rates";
import { assertSameOrigin, parseJson } from "@/lib/security/request";
import { rateLimit, getClientIp } from "@/lib/security/rateLimit";
import { AppError } from "@/lib/utils/errors";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function POST(request, { params }) {
  try {
    assertSameOrigin(request);

    const limit = rateLimit({
      key: `rates:${getClientIp(request)}`,
      limit: 30,
      windowMs: 60_000,
    });

    if (!limit.allowed) {
      throw new AppError(
        "RATE_LIMITED",
        "Too many requests. Please wait a moment",
        429,
        {
          retryAfterSeconds: limit.retryAfter,
        }
      );
    }

    const { hotelId: rawId } = await params;

    const { hotelId, stay } = validateRatesInput(
      rawId,
      await parseJson(request)
    );

    const result = await getHotelRates(hotelId, stay);

    return ok({
      hotelId,
      stay: {
        ...stay,
        currency: SEARCH_CURRENCY,
      },
      ...result,
    offers: attachOfferTokens(hotelId, stay, result.offers),
    });
  } catch (e) {
    return fail(e);
  }
}
