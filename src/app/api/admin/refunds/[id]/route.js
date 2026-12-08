import { requireAdmin } from "@/lib/auth/session";
import { decideRefundRequest, getAdminRefundRequest } from "@/lib/db/support.repo";
import { assertSameOrigin, parseJson } from "@/lib/security/request";
import { isSupportUuid, mapAdminRefundDetail, resolveRefundDecision } from "@/lib/services/support/support-data.mjs";
import { AppError } from "@/lib/utils/errors";
import { fail, ok } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

async function loadId(params) {
  const id = (await params)?.id;
  if (!isSupportUuid(id)) throw new AppError("VALIDATION_ERROR", "A valid refund request ID is required", 400);
  return id;
}

export async function GET(_request, { params }) {
  try {
    await requireAdmin();
    const refund = await getAdminRefundRequest(await loadId(params));
    if (!refund) throw new AppError("REFUND_NOT_FOUND", "Refund request was not found", 404);
    return ok({ refund: mapAdminRefundDetail(refund) });
  } catch (error) { return fail(error); }
}

export async function PATCH(request, { params }) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const id = await loadId(params);
    const existing = await getAdminRefundRequest(id);
    if (!existing) throw new AppError("REFUND_NOT_FOUND", "Refund request was not found", 404);
    const body = await parseJson(request);
    if (Object.keys(body).some((key) => !["decision", "reason"].includes(key))) throw new AppError("VALIDATION_ERROR", "Unexpected refund decision fields", 400);
    const plan = resolveRefundDecision(existing, body.decision, body.reason);
    if (!plan.ok) throw new AppError(plan.code, plan.code === "REFUND_NOT_PENDING" ? "Only requested refunds can be approved or rejected" : "Choose approve or reject and provide a reason", plan.code === "REFUND_NOT_PENDING" ? 409 : 400);
    await decideRefundRequest({ refundId: id, adminId: admin.id, decision: plan.decision, reason: plan.reason });
    const refund = await getAdminRefundRequest(id);
    return ok({ refund: mapAdminRefundDetail(refund), message: plan.decision === "approved" ? "Request approved for processing; no provider refund has been executed." : "Refund request rejected." });
  } catch (error) { return fail(error); }
}
