import { createSupabaseServerClient } from "@/lib/supabase/server";
import { assertSameOrigin, parseJson } from "@/lib/security/request";
import { validateLogin } from "@/lib/validation/auth";
import { mapAuthError } from "@/lib/auth/authErrors";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    assertSameOrigin(request);
    const { email, password } = validateLogin(await parseJson(request));

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw mapAuthError(error);

    // Session lives in httpOnly cookies; tokens are not returned in the body.
    return ok({ user: { id: data.user.id, email: data.user.email } });
  } catch (e) {
    return fail(e);
  }
}