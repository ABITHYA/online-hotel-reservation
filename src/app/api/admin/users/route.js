import { requireAdmin } from "@/lib/auth/session";
import { listAdminUsers } from "@/lib/db/admin.repo";
import { mapAdminUser, parseAdminPagination, withAdminAuthorization } from "@/lib/services/admin/admin-data.mjs";
import { fail, ok } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const result = await withAdminAuthorization(requireAdmin, async () => {
      const pagination = parseAdminPagination(new URL(request.url).searchParams);
      return { ...await listAdminUsers(pagination), pagination };
    });
    return ok({
      users: result.rows.map(mapAdminUser),
      pagination: { page: result.pagination.page, limit: result.pagination.limit, total: result.total },
    });
  } catch (error) {
    return fail(error);
  }
}
