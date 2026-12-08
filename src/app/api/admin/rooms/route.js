import { requireAdmin } from "@/lib/auth/session";
import { listAdminRooms } from "@/lib/db/admin.repo";
import { parseAdminPagination } from "@/lib/services/admin/admin-data.mjs";
import { fail, ok } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    await requireAdmin();
    const pagination = parseAdminPagination(new URL(request.url).searchParams);
    const result = await listAdminRooms(pagination);
    return ok({ rooms: result.rows.map(({ details, ...room }) => room), pagination: { page: pagination.page, limit: pagination.limit, total: result.total } });
  } catch (error) { return fail(error); }
}
