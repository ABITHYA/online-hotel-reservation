import { requireAdmin } from "@/lib/auth/session";
import { addComplaintMessage, getAdminComplaint, updateComplaintStatus } from "@/lib/db/support.repo";
import { assertSameOrigin, parseJson } from "@/lib/security/request";
import { COMPLAINT_STATUSES, isSupportUuid, mapAdminComplaintDetail, resolveComplaintStatus, validateComplaintMessage } from "@/lib/services/support/support-data.mjs";
import { AppError } from "@/lib/utils/errors";
import { fail, ok } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

async function getId(params) {
  const id = (await params)?.id;
  if (!isSupportUuid(id)) throw new AppError("VALIDATION_ERROR", "A valid complaint ID is required", 400);
  return id;
}

export async function GET(_request, { params }) {
  try {
    await requireAdmin();
    const complaint = await getAdminComplaint(await getId(params));
    if (!complaint) throw new AppError("COMPLAINT_NOT_FOUND", "Support request was not found", 404);
    return ok({ complaint: mapAdminComplaintDetail(complaint) });
  } catch (error) { return fail(error); }
}

export async function PATCH(request, { params }) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const id = await getId(params);
    const existing = await getAdminComplaint(id);
    if (!existing) throw new AppError("COMPLAINT_NOT_FOUND", "Support request was not found", 404);
    const body = await parseJson(request);
    if (body.action === "status") {
      if (Object.keys(body).some((key) => !["action", "status", "note"].includes(key))) throw new AppError("VALIDATION_ERROR", "Unexpected status fields", 400);
      const plan = resolveComplaintStatus(existing.status, body.status);
      if (!plan.ok || !COMPLAINT_STATUSES.includes(body.status)) throw new AppError("VALIDATION_ERROR", plan.message || "Invalid status", 400);
      const note = typeof body.note === "string" ? body.note.trim() : "";
      if (note.length > 1000) throw new AppError("VALIDATION_ERROR", "Status note must be 1,000 characters or fewer", 400);
      await updateComplaintStatus({ complaintId: id, adminId: admin.id, status: plan.to, note });
    } else if (body.action === "message") {
      const input = validateComplaintMessage({ body: body.body, internal: body.internal }, { admin: true });
      if (Object.keys(body).some((key) => !["action", "body", "internal"].includes(key)) || !input.ok) throw new AppError("VALIDATION_ERROR", input.message || "Unexpected message fields", 400);
      await addComplaintMessage({ complaintId: id, actorId: admin.id, ...input.value });
    } else {
      throw new AppError("VALIDATION_ERROR", "Action must be status or message", 400);
    }
    const complaint = await getAdminComplaint(id);
    return ok({ complaint: mapAdminComplaintDetail(complaint) });
  } catch (error) { return fail(error); }
}
