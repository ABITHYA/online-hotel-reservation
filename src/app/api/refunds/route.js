import { requireUser } from "@/lib/auth/session";
import { getBookingByReferenceForUser } from "@/lib/db/bookings.repo";
import { getPaidPaymentForBooking } from "@/lib/db/payments.repo";
import { createRefundRequest, listCustomerRefundRequests } from "@/lib/db/support.repo";
import { assertSameOrigin, parseJson } from "@/lib/security/request";
import { canRequestRefund, mapRefund, validateRefundInput } from "@/lib/services/support/support-data.mjs";
import { AppError } from "@/lib/utils/errors";
import { fail, ok } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();
    const rows = await listCustomerRefundRequests(user.id);
    return ok({ refunds: rows.map(mapRefund) });
  } catch (error) { return fail(error); }
}

export async function POST(request) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const input = validateRefundInput(await parseJson(request));
    if (!input.ok) throw new AppError("VALIDATION_ERROR", input.message, 400);
    const booking = await getBookingByReferenceForUser(input.value.bookingReference, user.id);
    if (!booking) throw new AppError("BOOKING_NOT_FOUND", "Booking was not found", 404);
    const payment = await getPaidPaymentForBooking(booking.id);
    if (!payment || booking.payment_status !== "paid") throw new AppError("REFUND_NOT_ELIGIBLE", "A verified captured payment is required to request a refund", 409);
    const amount = input.value.amount ?? Number(payment.amount);
    if (!canRequestRefund(payment, amount, 0)) throw new AppError("REFUND_NOT_ELIGIBLE", "Requested amount exceeds the verified captured payment", 409);
    const row = await createRefundRequest({ customerId: user.id, bookingId: booking.id, paymentId: payment.id, reason: input.value.reason, amount, currency: payment.currency });
    return ok({ refund: mapRefund(row), message: "Refund request submitted for review. No refund has been executed." }, 201);
  } catch (error) { return fail(error); }
}
