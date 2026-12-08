import { requireAdmin } from "@/lib/auth/session";
import { addAdminEnquiryResponse, getAdminEnquiry, updateAdminEnquiry, updateEnquiryResponseDelivery } from "@/lib/db/enquiries.repo";
import { Resend } from "resend";
import { deliverEnquiryResponseEmail, prepareEnquiryResponseEmail } from "@/lib/services/enquiries/enquiry-response-email.mjs";
import { mapEnquiryResponse, normalizeEnquiryStatus, validateEnquiryResponse } from "@/lib/services/enquiries/enquiries-data.mjs";
import { assertSameOrigin, parseJson } from "@/lib/security/request";
import { AppError } from "@/lib/utils/errors";
import { fail, ok } from "@/lib/utils/response";

export const dynamic = "force-dynamic";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const STATUSES = new Set(["open", "awaiting_customer", "resolved"]);

async function validId(params) {
  const { id } = await params;
  if (!UUID_RE.test(id || "")) throw new AppError("VALIDATION_ERROR", "A valid enquiry ID is required", 400);
  return id;
}

export async function GET(_request, { params }) {
  try {
    await requireAdmin();
    const id = await validId(params);
    const enquiry = await getAdminEnquiry(id);
    if (!enquiry) throw new AppError("ENQUIRY_NOT_FOUND", "Enquiry not found", 404);
    return ok({ enquiry: {
      ...enquiry,
      status: normalizeEnquiryStatus(enquiry.status),
      responses: [...(enquiry.responses ?? [])].sort((left, right) => String(left.created_at ?? "").localeCompare(String(right.created_at ?? ""))).map(mapEnquiryResponse),
    } });
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request, { params }) {
  try {
    assertSameOrigin(request);
    await requireAdmin();
    const id = await validId(params);
    const body = await parseJson(request);
    if (!STATUSES.has(body.status)) throw new AppError("VALIDATION_ERROR", "Choose a valid enquiry status", 400);
    if (typeof body.adminNotes !== "string" || body.adminNotes.length > 5000 || /\0/.test(body.adminNotes)) {
      throw new AppError("VALIDATION_ERROR", "Admin notes must be 5000 characters or fewer", 400);
    }
    const enquiry = await updateAdminEnquiry(id, { status: body.status, adminNotes: body.adminNotes.trim() });
    if (!enquiry) throw new AppError("ENQUIRY_NOT_FOUND", "Enquiry not found", 404);
    return ok({ enquiry });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request, { params }) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const id = await validId(params);
    const validation = validateEnquiryResponse(await parseJson(request));
    if (!validation.ok) throw new AppError("VALIDATION_ERROR", validation.message, 400);

    const enquiry = await getAdminEnquiry(id);
    if (!enquiry) throw new AppError("ENQUIRY_NOT_FOUND", "Enquiry not found", 404);
    const saved = await addAdminEnquiryResponse({ enquiryId: id, adminId: admin.id, response: validation.response });
    if (!saved) throw new AppError("ENQUIRY_RESPONSE_NOT_SAVED", "Could not save the enquiry response", 500);

    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.CONTACT_EMAIL_FROM || process.env.BOOKING_EMAIL_FROM;
    const customer = Array.isArray(enquiry.customer) ? enquiry.customer[0] : enquiry.customer;
    const email = prepareEnquiryResponseEmail({
      enquiry: { ...enquiry, email: customer?.email || enquiry.email },
      response: { ...saved, response: validation.response },
      from,
    });
    const delivery = await deliverEnquiryResponseEmail(email, apiKey && email
      ? (payload, options) => new Resend(apiKey).emails.send(payload, options)
      : null);

    let persistedDelivery = delivery;
    try {
      const updated = await updateEnquiryResponseDelivery(saved.id, { status: delivery.status, emailId: delivery.emailId });
      if (!updated) persistedDelivery = { status: "unknown", emailId: null };
    } catch {
      persistedDelivery = { status: "unknown", emailId: null };
    }

    return ok({
      response: mapEnquiryResponse({ ...saved, response_text: validation.response, email_status: persistedDelivery.status }),
      emailDelivery: {
        status: persistedDelivery.status,
        message: persistedDelivery.status === "sent"
          ? "Response saved and email sent."
          : persistedDelivery.status === "not_configured"
            ? "Response saved. Email delivery is not configured."
            : persistedDelivery.status === "unknown"
              ? "Response saved, but email delivery is unconfirmed. Check delivery status before retrying."
              : "Response saved, but email delivery failed.",
      },
    }, 201);
  } catch (error) {
    return fail(error);
  }
}
