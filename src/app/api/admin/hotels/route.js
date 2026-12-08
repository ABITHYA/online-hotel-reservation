import { requireAdmin } from "@/lib/auth/session";
import { listAdminHotels } from "@/lib/db/admin.repo";
import { parseAdminPagination } from "@/lib/services/admin/admin-data.mjs";
import { fail, ok } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    await requireAdmin();
    const pagination = parseAdminPagination(new URL(request.url).searchParams);
    const result = await listAdminHotels(pagination);
    return ok({ hotels: result.rows, pagination: { page: pagination.page, limit: pagination.limit, total: result.total } });
  } catch (error) { return fail(error); }
}
