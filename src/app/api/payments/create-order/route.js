
import { POST as createOrderPOST } from "@/lib/services/payment/create-order/route";

export const dynamic = "force-dynamic";

export async function POST(request) {
  return createOrderPOST(request);
}
