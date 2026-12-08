import { Resend } from "resend";
import { getCurrentUser } from "@/lib/auth/session";
import { createEnquiry } from "@/lib/db/enquiries.repo";
import { AppError } from "@/lib/utils/errors";
import { rateLimit, getClientIp } from "@/lib/security/rateLimit";
import { assertSameOrigin } from "@/lib/security/request";
import { fail, ok } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

const ENQUIRY_TYPES = new Set(["general", "booking_support", "cancellation", "payment_issue", "hotel_information", "other"]);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9().\s-]{7,30}$/;

function clean(value) {
  return typeof value === "string" ? value.replace(/\0/g, "").trim() : "";
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}

async function notifySupport(enquiry) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.CONTACT_EMAIL_FROM || process.env.BOOKING_EMAIL_FROM;
  if (!apiKey || !from) return false;
  try {
    const resend = new Resend(apiKey);
    const subject = `Staylane enquiry: ${enquiry.subject}`;
    const result = await resend.emails.send({
      from,
      to: "support@staylane.com",
      replyTo: enquiry.email,
      subject,
      text: `Submission: ${enquiry.id}\nFrom: ${enquiry.name} <${enquiry.email}>\nPhone: ${enquiry.phone}\nType: ${enquiry.enquiry_type}\nBooking ID: ${enquiry.booking_id || "Not provided"}\n\n${enquiry.message}`,
      html: `<p><strong>Submission:</strong> ${escapeHtml(enquiry.id)}</p><p><strong>From:</strong> ${escapeHtml(enquiry.name)} &lt;${escapeHtml(enquiry.email)}&gt;</p><p><strong>Phone:</strong> ${escapeHtml(enquiry.phone)}</p><p><strong>Type:</strong> ${escapeHtml(enquiry.enquiry_type)}</p><p><strong>Booking ID:</strong> ${escapeHtml(enquiry.booking_id || "Not provided")}</p><p><strong>Subject:</strong> ${escapeHtml(enquiry.subject)}</p><p>${escapeHtml(enquiry.message).replace(/\n/g, "<br>")}</p>`,
    });
    if (result.error) console.error("[contact:notification] delivery failed", result.error.name || "provider_error");
    return !result.error && Boolean(result.data?.id);
  } catch (error) {
    console.error("[contact:notification] delivery failed", error?.name || "provider_error");
    return false;
  }
}

export async function POST(request) {
  try {
    assertSameOrigin(request);
    const limit = rateLimit({ key: `contact:${getClientIp(request)}`, limit: 5, windowMs: 10 * 60_000 });
    if (!limit.allowed) {
      throw new AppError("RATE_LIMITED", "Too many enquiries. Please wait a few minutes and try again.", 429, { retryAfterSeconds: limit.retryAfter });
    }

    let body;
    try { body = await request.json(); }
    catch { throw new AppError("INVALID_CONTACT_MESSAGE", "Enter valid enquiry details and try again.", 400); }
    if (clean(body?.website)) throw new AppError("INVALID_CONTACT_MESSAGE", "We could not accept this enquiry.", 400);

    const name = clean(body?.name);
    const email = clean(body?.email).toLowerCase();
    const phone = clean(body?.phone);
    const subject = clean(body?.subject);
    const enquiryType = clean(body?.enquiryType);
    const bookingId = clean(body?.bookingId) || null;
    const message = clean(body?.message);
    const phoneDigits = phone.replace(/\D/g, "");
    const hasControlCharacters = [name, email, phone, subject, enquiryType, bookingId || ""].some((value) => /[\u0001-\u001f\u007f]/.test(value)) || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(message);

    if (name.length < 2 || name.length > 150 || email.length > 254 || !EMAIL_RE.test(email) || phone.length > 30 || !PHONE_RE.test(phone) || phoneDigits.length < 7 || phoneDigits.length > 15 || subject.length < 2 || subject.length > 160 || !ENQUIRY_TYPES.has(enquiryType) || bookingId?.length > 100 || message.length < 10 || message.length > 5000 || hasControlCharacters) {
      throw new AppError("INVALID_CONTACT_MESSAGE", "Check the required fields, email, phone number, and message, then try again.", 400);
    }

    let customer = null;
    try { customer = await getCurrentUser(); } catch { /* Enquiry submission also supports guests. */ }
    const enquiry = await createEnquiry({
      user_id: customer?.id ?? null,
      name,
      email: customer?.email || email,
      phone,
      subject,
      enquiry_type: enquiryType,
      booking_id: bookingId,
      message,
    }, { authenticatedCustomer: Boolean(customer) });
    const notificationSent = await notifySupport(enquiry);
    return ok({ submissionId: enquiry.id, received: true, notificationSent });
  } catch (error) {
    return fail(error);
  }
}
