import { validateOffer } from "@/lib/services/liteapi/validateOffer";
import { validateOfferTokenInput } from "@/lib/validation/offer";
import { assertSameOrigin, parseJson } from "@/lib/security/request";
import { rateLimit, getClientIp } from "@/lib/security/rateLimit";
import { AppError } from "@/lib/utils/errors";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    assertSameOrigin(request);

    const limit = rateLimit({
      key: `offer-validate:${getClientIp(request)}`,
      limit: 20,
      windowMs: 60_000,
    });
    if (!limit.allowed) {
      throw new AppError("RATE_LIMITED", "Too many requests. Please wait a moment", 429, {
        retryAfterSeconds: limit.retryAfter,
      });
    }

    const token = validateOfferTokenInput(await parseJson(request));
    const result = await validateOffer(token);
    return ok(result);
  } catch (e) {
    return fail(e);
  }
}