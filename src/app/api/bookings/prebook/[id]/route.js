import { getOwnedPrebook, toPublicPrebook } from "@/lib/services/booking/prebook.service";
import { validateUuid } from "@/lib/validation/prebook";
import { requireUser } from "@/lib/auth/session";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function GET(request, { params }) {
  try {
    const user = await requireUser();
    const id = validateUuid((await params).id);
    const prebook = await getOwnedPrebook(id, user);
    return ok({ prebook: toPublicPrebook(prebook) });
  } catch (e) {
    return fail(e);
  }
}