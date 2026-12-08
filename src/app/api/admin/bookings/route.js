import { requireAdmin } from "@/lib/auth/session";
import { listAdminBookings } from "@/lib/db/admin.repo";
import { isAdminBookingStatus, mapAdminBooking, parseAdminPagination, withAdminAuthorization } from "@/lib/services/admin/admin-data.mjs";
import { AppError } from "@/lib/utils/errors";
import { fail, ok } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const result = await withAdminAuthorization(requireAdmin, async () => {
      const search = new URL(request.url).searchParams;
      const pagination = parseAdminPagination(search);
      const status = search.get("status") || null;
      const searchTerm = search.get("q")?.trim() || "";
      if (status && !isAdminBookingStatus(status)) {
        throw new AppError("VALIDATION_ERROR", "Invalid booking status filter", 400);
      }
      if (searchTerm.length > 100) {
        throw new AppError("VALIDATION_ERROR", "Search must be 100 characters or fewer", 400);
      }
      return { ...await listAdminBookings({ ...pagination, status, search: searchTerm }), pagination };
    });
    return ok({
      bookings: result.rows.map(mapAdminBooking),
      pagination: { page: result.pagination.page, limit: result.pagination.limit, total: result.total },
    });
  } catch (error) {
    return fail(error);
  }
}
