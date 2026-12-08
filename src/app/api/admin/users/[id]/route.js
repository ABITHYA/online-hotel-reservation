import { requireAdmin } from "@/lib/auth/session";
import { getAdminCustomerById, listAdminCustomerBookings } from "@/lib/db/admin.repo";
import { loadAdminCustomerDetail } from "@/lib/services/admin/admin-customer-detail.mjs";
import { fail, ok } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function GET(_request, { params }) {
  try {
    const { customer, bookings } = await loadAdminCustomerDetail({
      id: (await params)?.id,
      authorize: requireAdmin,
      getCustomer: getAdminCustomerById,
      getBookings: listAdminCustomerBookings,
    });
    return ok({ customer, bookings });
  } catch (error) {
    return fail(error);
  }
}
