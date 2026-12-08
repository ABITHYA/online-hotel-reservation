import { requireUser } from "@/lib/auth/session";
import { getCustomerRefundRequest } from "@/lib/db/support.repo";
import { isSupportUuid, mapRefund } from "@/lib/services/support/support-data.mjs";
import { AppError } from "@/lib/utils/errors";
import { fail, ok } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function GET(_request, { params }) {
  try {
    const user = await requireUser();
    const id = (await params)?.id;
    if (!isSupportUuid(id)) throw new AppError("VALIDATION_ERROR", "A valid refund request ID is required", 400);
    const refund = await getCustomerRefundRequest(id, user.id);
    if (!refund) throw new AppError("REFUND_NOT_FOUND", "Refund request was not found", 404);
    return ok({ refund: mapRefund(refund) });
  } catch (error) { return fail(error); }
}
