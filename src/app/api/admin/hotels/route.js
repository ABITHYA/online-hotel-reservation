import { requireAdmin } from "@/lib/auth/session";
import { listAdminHotels } from "@/lib/db/admin.repo";
import { buildAdminListResponse, parseAdminPagination, withAdminAuthorization } from "@/lib/services/admin/admin-data.mjs";
import { fail, ok } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const payload = await withAdminAuthorization(requireAdmin, async () => {
      const pagination = parseAdminPagination(new URL(request.url).searchParams);
      const result = await listAdminHotels(pagination);
      return buildAdminListResponse("hotels", result, pagination);
    });
    return ok(payload);
  } catch (error) {
    return fail(error);
  }
}
