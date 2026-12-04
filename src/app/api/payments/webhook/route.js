
import { POST as webhookPOST } from "@/lib/services/payment/webhook/route";

export const dynamic = "force-dynamic";

export async function POST(request) {
  return webhookPOST(request);
}
