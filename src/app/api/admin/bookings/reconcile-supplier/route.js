import { requireAdmin } from "@/lib/auth/session";
import { getBookingById, transitionBooking } from "@/lib/db/bookings.repo";
import { getLatestBookingSupplierPayload } from "@/lib/db/bookingSupplierPayloads.repo";
import { reconcileStaleSupplierBooking, getStaleThresholdMinutes } from "@/lib/services/booking/reconcile-stale-booking.mjs";
import { assertSameOrigin, parseJson } from "@/lib/security/request";
import { AppError } from "@/lib/utils/errors";
import { fail, ok } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const input = await parseJson(request);
    const thresholdMinutes = getStaleThresholdMinutes(process.env.SUPPLIER_BOOKING_STALE_MINUTES);
    const result = await reconcileStaleSupplierBooking({
      admin,
      bookingId: input.bookingId,
      reason: input.reason,
      thresholdMinutes,
      loadBooking: getBookingById,
      loadLatestPayload: getLatestBookingSupplierPayload,
      transition: transitionBooking,
    });
    return ok(result, result.reconciled ? 200 : 409);
  } catch (error) {
    if (error?.code === "INVALID_CONFIGURATION") {
      return fail(new AppError(error.code, "Supplier booking reconciliation is unavailable", 500));
    }
    if (["VALIDATION_ERROR", "FORBIDDEN"].includes(error?.code)) {
      return fail(new AppError(error.code, error.message, error.code === "FORBIDDEN" ? 403 : 400));
    }
    return fail(error);
  }
}
