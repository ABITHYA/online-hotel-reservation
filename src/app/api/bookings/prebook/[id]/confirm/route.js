import { acceptPrebookChanges, toPublicPrebook } from "@/lib/services/booking/prebook.service";
import { validateUuid } from "@/lib/validation/prebook";
import { requireUser } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/security/request";
import { rateLimit } from "@/lib/security/rateLimit";
import { AppError } from "@/lib/utils/errors";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function POST(request, { params }) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();

    const limit = rateLimit({ key: `prebook-confirm:${user.id}`, limit: 10, windowMs: 60_000 });
    if (!limit.allowed) {
      throw new AppError("RATE_LIMITED", "Too many requests. Please wait a moment", 429, { retryAfterSeconds: limit.retryAfter });
    }

    const id = validateUuid((await params).id);
    const prebook = await acceptPrebookChanges({ id, user });
    return ok({ prebook: toPublicPrebook(prebook) });
  } catch (e) {
    return fail(e);
  }
}