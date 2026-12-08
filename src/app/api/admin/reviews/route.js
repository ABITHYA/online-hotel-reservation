import { requireAdmin } from "@/lib/auth/session";
import { listAdminReviews, moderatePendingReview } from "@/lib/db/reviews.repo";
import { isUuid, mapAdminReviews } from "@/lib/services/reviews/reviews-data.mjs";
import { assertSameOrigin, parseJson } from "@/lib/security/request";
import { AppError } from "@/lib/utils/errors";
import { ok, fail } from "@/lib/utils/response";
import { parseAdminPagination } from "@/lib/services/admin/admin-data.mjs";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    await requireAdmin();
    const search = new URL(request.url).searchParams;
    const status = search.get("status") || "pending";
    if (!new Set(["pending", "published", "rejected", "all"]).has(status)) {
      throw new AppError("VALIDATION_ERROR", "Invalid review status filter", 400);
    }
    const pagination = parseAdminPagination(search);
    const result = await listAdminReviews({ ...pagination, status });
    return ok({
      reviews: mapAdminReviews(result.rows),
      pagination: { page: pagination.page, limit: pagination.limit, total: result.total },
      status,
    });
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
