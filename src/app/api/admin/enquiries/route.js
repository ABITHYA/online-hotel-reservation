import { requireAdmin } from "@/lib/auth/session";
import { listAdminEnquiries } from "@/lib/db/enquiries.repo";
import { parseAdminPagination } from "@/lib/services/admin/admin-data.mjs";
import { normalizeEnquiryStatus } from "@/lib/services/enquiries/enquiries-data.mjs";
import { AppError } from "@/lib/utils/errors";
import { fail, ok } from "@/lib/utils/response";

export const dynamic = "force-dynamic";
const STATUSES = new Set(["open", "awaiting_customer", "resolved"]);

export async function GET(request) {
  try {
    await requireAdmin();
    const params = new URL(request.url).searchParams;
    const { page, limit } = parseAdminPagination(params);
    const status = params.get("status") || null;
    const search = (params.get("q") || "").trim().slice(0, 100);
    if (status && !STATUSES.has(status)) throw new AppError("VALIDATION_ERROR", "Invalid enquiry status filter", 400);
    const result = await listAdminEnquiries({ page, limit, status, search });
    return ok({ enquiries: result.rows.map((row) => ({ ...row, status: normalizeEnquiryStatus(row.status) })), pagination: { page, limit, total: result.total } });
  } catch (error) {
    return fail(error);
  }
}
