import { requireAdmin } from "@/lib/auth/session";
import { assertSameOrigin, parseJson } from "@/lib/security/request";
import { rateLimit } from "@/lib/security/rateLimit";
import { initiateFullBookingRefund } from "@/lib/services/payment/refund.service";
import { withAdminRefundAuthorization } from "@/lib/services/payment/refund-workflow.mjs";
import { AppError } from "@/lib/utils/errors";
import { fail, ok } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    assertSameOrigin(request);
    const result = await withAdminRefundAuthorization(requireAdmin, async (admin) => {
      const limit = rateLimit({ key: `admin-refund:${admin.id}`, limit: 3, windowMs: 60_000 });
      if (!limit.allowed) {
        throw new AppError("RATE_LIMITED", "Too many refund requests. Please wait a moment", 429, {
          retryAfterSeconds: limit.retryAfter,
        });
      }

      const input = await parseJson(request);
      return initiateFullBookingRefund({
        admin,
        bookingId: input.bookingId,
        idempotencyKey: input.idempotencyKey,
      });
    });
    return ok({ refund: result.refund, state: result.state, duplicate: result.duplicate });
  } catch (error) {
    return fail(error);
  }
}
