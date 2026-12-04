import { requireAdmin } from "@/lib/auth/session";
import { listPendingReviews, moderatePendingReview } from "@/lib/db/reviews.repo";
import { isUuid, mapAdminReviews } from "@/lib/services/reviews/reviews-data.mjs";
import { assertSameOrigin, parseJson } from "@/lib/security/request";
import { AppError } from "@/lib/utils/errors";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin();
    const rows = await listPendingReviews();
    return ok({ reviews: mapAdminReviews(rows) });
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request) {
  try {
    assertSameOrigin(request);
    await requireAdmin();
    const body = await parseJson(request);
    if (!isUuid(body.review_id)) {
      throw new AppError("VALIDATION_ERROR", "A valid review ID is required", 400);
    }
    if (!new Set(["published", "rejected"]).has(body.status)) {
      throw new AppError("VALIDATION_ERROR", "Status must be published or rejected", 400);
    }

    const review = await moderatePendingReview(body.review_id, body.status);
    if (!review) {
      throw new AppError("REVIEW_NOT_PENDING", "This review is no longer awaiting moderation", 409);
    }
    return ok({ review });
  } catch (error) {
    return fail(error);
  }
}
