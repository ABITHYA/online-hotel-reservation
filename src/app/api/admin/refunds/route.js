import { requireAdmin } from "@/lib/auth/session";
import { listAdminRefundRequests } from "@/lib/db/support.repo";
import { parseAdminPagination } from "@/lib/services/admin/admin-data.mjs";
import { REFUND_STATUSES, mapRefund } from "@/lib/services/support/support-data.mjs";
import { AppError } from "@/lib/utils/errors";
import { fail, ok } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    await requireAdmin();
    const search = new URL(request.url).searchParams;
    const status = search.get("status") || "all";
    const q = search.get("q")?.trim() || "";
    if (status !== "all" && !REFUND_STATUSES.includes(status)) throw new AppError("VALIDATION_ERROR", "Invalid refund status", 400);
    if (q.length > 100) throw new AppError("VALIDATION_ERROR", "Search must be 100 characters or fewer", 400);
    const pagination = parseAdminPagination(search);
    const result = await listAdminRefundRequests({ ...pagination, status, search: q });
    return ok({ refunds: result.rows.map(mapRefund), pagination: { page: pagination.page, limit: pagination.limit, total: result.total } });
  } catch (error) { return fail(error); }
}
