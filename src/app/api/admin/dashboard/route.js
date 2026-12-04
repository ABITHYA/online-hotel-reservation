import { requireAdmin } from "@/lib/auth/session";
import { getAdminDashboardData } from "@/lib/db/admin.repo";
import { withAdminAuthorization, mapAdminBooking } from "@/lib/services/admin/admin-data.mjs";
import { fail, ok } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await withAdminAuthorization(requireAdmin, getAdminDashboardData);
    return ok({
      ...result,
      recentBookings: result.recentBookings.map(mapAdminBooking),
    });
  } catch (error) {
    return fail(error);
  }
}
