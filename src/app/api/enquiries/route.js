import { requireUser } from "@/lib/auth/session";
import { listCustomerEnquiries } from "@/lib/db/enquiries.repo";
import { loadCustomerEnquiries } from "@/lib/services/enquiries/customer-enquiries.mjs";
import { fail, ok } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await loadCustomerEnquiries({
      authenticate: requireUser,
      listCustomerEnquiries,
    });
    return ok(data);
  } catch (error) {
    return fail(error);
  }
}
