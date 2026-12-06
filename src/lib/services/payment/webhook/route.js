import crypto from "node:crypto";

import {
  claimWebhookEvent,
  markWebhookProcessed,
  markWebhookFailed,
} from "@/lib/db/webhookEvents.repo";

import {
  getPaymentByOrderId,
  confirmBookingPayment,
  markPaymentFailed,
} from "@/lib/db/payments.repo";
import { getBookingById } from "@/lib/db/bookings.repo";
import { createSupplierBooking } from "@/lib/services/booking/supplier-booking.service";

import { AppError } from "@/lib/utils/errors";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

function verifyWebhookSignature(body, signature, secret) {
  if (!signature || !/^[a-f0-9]{64}$/i.test(signature)) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", secret)
    .update(body)
    .digest("hex");

  const receivedBuffer = Buffer.from(signature, "hex");
  const expectedBuffer = Buffer.from(expected, "hex");

  return (
    receivedBuffer.length === expectedBuffer.length &&
    crypto.timingSafeEqual(receivedBuffer, expectedBuffer)
  );
}

export async function POST(request) {
  let eventId;
  let processingToken;

  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

    if (!secret) {
      throw new AppError(
        "CONFIG_MISSING",
        "Webhook configuration is incomplete",
        500
      );
    }

    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature");
    eventId = request.headers.get("x-razorpay-event-id");

    if (!verifyWebhookSignature(rawBody, signature, secret)) {
      throw new AppError(
        "INVALID_SIGNATURE",
        "Webhook signature verification failed",
        400
      );
    }

    if (!eventId || eventId.length > 255) {
      throw new AppError(
        "INVALID_EVENT_ID",
        "Webhook event ID is missing or invalid",
        400
      );
    }

    let payload;

    try {
      payload = JSON.parse(rawBody);
    } catch {
      throw new AppError("INVALID_JSON", "Invalid webhook payload", 400);
    }

    const { event, payload: eventPayload } = payload;

    if (typeof event !== "string" || !eventPayload) {
      throw new AppError(
        "INVALID_WEBHOOK",
        "Invalid webhook event",
        400
      );
    }

    const claimed = await claimWebhookEvent({
      eventId,
      event: payload,
      token: crypto.randomUUID(),
    });

    if (claimed.claim_state === "processed") {
      return ok({ received: true, duplicate: true });
    }
    if (!claimed.claimed || claimed.claim_state !== "claimed") {
      return Response.json(
        { success: false, error: { code: "WEBHOOK_BUSY", message: "Webhook event is being processed; retry later" } },
        { status: 503, headers: { "Retry-After": "30" } }
      );
    }
    processingToken = claimed.token;

    try {
      if (event === "payment.captured") {
        const payment = eventPayload.payment?.entity;

        if (!payment?.order_id || !payment?.id) {
          throw new Error("Captured payment details are incomplete");
        }

        const storedPayment = await getPaymentByOrderId(payment.order_id);

        if (!storedPayment) {
          throw new Error("Payment order was not found");
        }

        if (
          Number(payment.amount) !== Math.round(Number(storedPayment.amount) * 100) ||
          payment.currency !== storedPayment.currency
        ) {
          throw new Error("Captured payment amount or currency mismatch");
        }

        const confirmed = await confirmBookingPayment({
          orderId: payment.order_id,
          paymentId: payment.id,
          method: payment.method,
          via: "webhook",
        });

        if (!confirmed) {
          const latestPayment = await getPaymentByOrderId(payment.order_id);
          if (
            latestPayment?.status !== "paid" ||
            latestPayment.razorpay_payment_id !== payment.id
          ) {
            throw new Error("Booking payment could not be confirmed");
          }
        }

        const booking = await getBookingById(storedPayment.booking_id);
        if (!booking?.user_id) {
          throw new Error("Paid booking was not found");
        }
        await createSupplierBooking({
          user: { id: booking.user_id },
          bookingId: booking.id,
        });
      }

      if (event === "payment.failed") {
        const payment = eventPayload.payment?.entity;

        if (!payment?.order_id) {
          throw new Error("Failed payment details are incomplete");
        }

        await markPaymentFailed(payment.order_id, {
          code: payment.error_code,
          description: payment.error_description,
          paymentId: payment.id,
        });
      }

      const completed = await markWebhookProcessed(eventId, processingToken);
      if (!completed) {
        throw new AppError("WEBHOOK_CLAIM_LOST", "Webhook processing claim expired", 503);
      }

      return ok({ received: true });
    } catch (error) {
      if (processingToken) {
        await markWebhookFailed(eventId, processingToken, error.message).catch(() => false);
      }
      throw error;
    }
  } catch (error) {
    return fail(error);
  }
}
