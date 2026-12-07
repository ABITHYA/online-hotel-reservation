
import { POST as verifyPaymentPOST } from "@/lib/services/payment/verify/route";

export const dynamic = "force-dynamic";

export async function POST(request) {
  return verifyPaymentPOST(request);
}
