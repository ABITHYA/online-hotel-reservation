import "server-only";

import { Resend } from "resend";
import { AppError } from "@/lib/utils/errors";
import {
  deliverBookingConfirmationEmail,
  getBookingEmailConfiguration,
  prepareBookingConfirmationEmail,
} from "@/lib/services/booking/confirmation-email.mjs";

export async function sendBookingConfirmationEmail({ booking, user }) {
  let configuration;
  try {
    configuration = getBookingEmailConfiguration(process.env);
  } catch {
    throw new AppError("EMAIL_CONFIG_MISSING", "Booking email delivery is not configured", 503);
  }

  let email;
  try {
    email = prepareBookingConfirmationEmail({
      booking,
      userId: user?.id,
      recipient: user?.email,
      from: configuration.from,
    });
  } catch (error) {
    const statuses = {
      BOOKING_NOT_FOUND: 404,
      BOOKING_NOT_CONFIRMED: 409,
      BOOKING_REFERENCE_MISSING: 409,
      BOOKING_DETAILS_UNAVAILABLE: 409,
      EMAIL_CONFIG_MISSING: 503,
    };
    throw new AppError(error.code || "EMAIL_INVALID", error.message, statuses[error.code] || 400);
  }

  const resend = new Resend(configuration.apiKey);
  try {
    const result = await deliverBookingConfirmationEmail(email, (payload, options) =>
      resend.emails.send(payload, options)
    );
    return { sent: true, reference: booking.reference.trim(), emailId: result.emailId };
  } catch {
    throw new AppError("EMAIL_DELIVERY_FAILED", "We could not send the confirmation email. Please try again later", 502);
  }
}
