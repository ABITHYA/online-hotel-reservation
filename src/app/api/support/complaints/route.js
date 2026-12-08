import { requireUser } from "@/lib/auth/session";
import { createCustomerComplaint, listCustomerComplaints } from "@/lib/db/support.repo";
import { assertSameOrigin, parseJson } from "@/lib/security/request";
import { mapCustomerComplaint, validateComplaintInput } from "@/lib/services/support/support-data.mjs";
import { AppError } from "@/lib/utils/errors";
import { fail, ok } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();
    const rows = await listCustomerComplaints(user.id);
    return ok({ complaints: rows.map(mapCustomerComplaint) });
  } catch (error) { return fail(error); }
}

export async function POST(request) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const input = validateComplaintInput(await parseJson(request));
    if (!input.ok) throw new AppError("VALIDATION_ERROR", input.message, 400);
    const complaint = await createCustomerComplaint({ customerId: user.id, ...input.value });
    return ok({ complaint: mapCustomerComplaint(complaint) }, 201);
  } catch (error) { return fail(error); }
}
