import { requireAdmin } from "@/lib/auth/session";
import { getAdminCustomerById, listAdminCustomerBookings } from "@/lib/db/admin.repo";
import { mapBookingHistoryRows } from "@/lib/services/booking/booking-history.mjs";
import { AppError } from "@/lib/utils/errors";
import { fail, ok } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(_request, { params }) {
  try {
    await requireAdmin();
    const id = (await params)?.id;
    if (typeof id !== "string" || !UUID.test(id)) {
      throw new AppError("VALIDATION_ERROR", "A valid customer ID is required", 400);
    }
    const customer = await getAdminCustomerById(id);
    if (!customer) throw new AppError("CUSTOMER_NOT_FOUND", "Customer was not found", 404);
    const rows = await listAdminCustomerBookings(id);
    return ok({
      customer: {
        id: customer.id,
        email: customer.email,
        fullName: customer.full_name,
        phone: customer.phone,
        createdAt: customer.created_at,
      },
      bookings: mapBookingHistoryRows(rows),
    });
  } catch (error) {
    return fail(error);
  }
}
