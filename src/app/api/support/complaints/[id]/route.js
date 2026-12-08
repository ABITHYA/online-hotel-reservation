import { requireUser } from "@/lib/auth/session";
import { addComplaintMessage, getCustomerComplaint } from "@/lib/db/support.repo";
import { assertSameOrigin, parseJson } from "@/lib/security/request";
import { isSupportUuid, mapCustomerComplaintDetail, validateComplaintMessage } from "@/lib/services/support/support-data.mjs";
import { AppError } from "@/lib/utils/errors";
import { fail, ok } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

async function load(params, userId) {
  const id = (await params)?.id;
  if (!isSupportUuid(id)) throw new AppError("VALIDATION_ERROR", "A valid complaint ID is required", 400);
  const complaint = await getCustomerComplaint(id, userId);
  if (!complaint) throw new AppError("COMPLAINT_NOT_FOUND", "Support request was not found", 404);
  return { id, complaint };
}

export async function GET(_request, { params }) {
  try {
    const user = await requireUser();
    const { complaint } = await load(params, user.id);
    return ok({ complaint: mapCustomerComplaintDetail(complaint) });
  } catch (error) { return fail(error); }
}

export async function POST(request, { params }) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const { id } = await load(params, user.id);
    const input = validateComplaintMessage(await parseJson(request));
    if (!input.ok) throw new AppError("VALIDATION_ERROR", input.message, 400);
    await addComplaintMessage({ complaintId: id, actorId: user.id, ...input.value });
    const complaint = await getCustomerComplaint(id, user.id);
    return ok({ complaint: mapCustomerComplaintDetail(complaint) }, 201);
  } catch (error) { return fail(error); }
}
