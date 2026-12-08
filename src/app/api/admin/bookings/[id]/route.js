import { requireAdmin } from "@/lib/auth/session";
import { getAdminBookingById } from "@/lib/db/admin.repo";
import { transitionBooking } from "@/lib/db/bookings.repo";
import { createSupplierBooking } from "@/lib/services/booking/supplier-booking.service";
import { resolveAdminBookingAction } from "@/lib/services/admin/admin-bookings.mjs";
import { mapAdminBookingDetail } from "@/lib/services/admin/admin-data.mjs";
import { assertSameOrigin, parseJson } from "@/lib/security/request";
import { AppError } from "@/lib/utils/errors";
import { fail, ok } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function bookingIdFrom(params) {
  const id = (await params)?.id;
  if (typeof id !== "string" || !UUID.test(id)) {
    throw new AppError("VALIDATION_ERROR", "A valid booking ID is required", 400);
  }
  return id;
}

export async function GET(_request, { params }) {
  try {
    await requireAdmin();
    const id = await bookingIdFrom(params);
    const booking = await getAdminBookingById(id);
    if (!booking) throw new AppError("BOOKING_NOT_FOUND", "Booking was not found", 404);
    return ok({ booking: mapAdminBookingDetail(booking) });
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request, { params }) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const id = await bookingIdFrom(params);
    const booking = await getAdminBookingById(id);
    if (!booking) throw new AppError("BOOKING_NOT_FOUND", "Booking was not found", 404);

    const plan = resolveAdminBookingAction(booking, await parseJson(request), { adminId: admin.id });
    if (!plan.ok) throw new AppError(plan.code, plan.message, plan.status);

    if (plan.kind === "supplier_confirmation") {
      await createSupplierBooking({ user: { id: booking.user_id }, bookingId: id });
    } else {
      const updated = await transitionBooking(id, plan.from, plan.to, { note: plan.note });
      if (!updated) {
        throw new AppError("BOOKING_STATE_CHANGED", "Booking status changed before this action completed. Refresh and try again.", 409);
      }
    }

    const updatedBooking = await getAdminBookingById(id);
    if (!updatedBooking) throw new AppError("BOOKING_NOT_FOUND", "Booking was not found", 404);
    return ok({ booking: mapAdminBookingDetail(updatedBooking) });
  } catch (error) {
    return fail(error);
  }
}
