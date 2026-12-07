import { requireAdmin } from "@/lib/auth/session";
import { getAdminEnquiry, updateAdminEnquiry } from "@/lib/db/enquiries.repo";
import { assertSameOrigin, parseJson } from "@/lib/security/request";
import { AppError } from "@/lib/utils/errors";
import { fail, ok } from "@/lib/utils/response";

export const dynamic = "force-dynamic";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const STATUSES = new Set(["new", "in_progress", "resolved"]);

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
    return ok({ enquiry });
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
