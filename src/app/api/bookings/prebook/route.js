import { createPrebook, toPublicPrebook } from "@/lib/services/booking/prebook.service";
import { validatePrebookInput } from "@/lib/validation/prebook";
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

    const limit = rateLimit({ key: `prebook:${user.id}`, limit: 10, windowMs: 60_000 });
    if (!limit.allowed) {
      throw new AppError("RATE_LIMITED", "Too many requests. Please wait a moment", 429, { retryAfterSeconds: limit.retryAfter });
    }

    const input = validatePrebookInput(await parseJson(request));
    const { prebook, created } = await createPrebook({ user, ...input });
    return ok({ prebook: toPublicPrebook(prebook), reused: !created }, created ? 201 : 200);
  } catch (e) {
    return fail(e);
  }
}