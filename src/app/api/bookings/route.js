import { requireUser } from "@/lib/auth/session";
import { listBookingsForUser } from "@/lib/db/bookings.repo";
import { mapBookingHistoryRows } from "@/lib/services/booking/booking-history.mjs";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();
    const rows = await listBookingsForUser(user.id);
    return ok({ bookings: mapBookingHistoryRows(rows) });
  } catch (error) {
    return fail(error);
  }
}
