import { createSupabaseServerClient } from "@/lib/supabase/server";
import { assertSameOrigin } from "@/lib/security/request";
import { AppError } from "@/lib/utils/errors";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    assertSameOrigin(request);
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signOut(); // clears the session cookies
    if (error) throw new AppError("AUTH_SIGNOUT_FAILED", "Could not sign out", 500);
    return ok({ signedOut: true });
  } catch (e) {
    return fail(e);
  }
}
