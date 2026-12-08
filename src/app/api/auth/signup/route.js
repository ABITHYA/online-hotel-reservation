import { createSupabaseServerClient } from "@/lib/supabase/server";
import { assertSameOrigin, parseJson } from "@/lib/security/request";
import { validateSignup } from "@/lib/validation/auth";
import { mapAuthError } from "@/lib/auth/authErrors";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    assertSameOrigin(request);
    const body = await parseJson(request);
    const { email, password, fullName } = validateSignup(body);
    const requestedNext = typeof body.next === "string" ? body.next : "/";
    const next = requestedNext.startsWith("/") && !requestedNext.startsWith("//") && !requestedNext.includes("\\") ? requestedNext : "/";

    const supabase = await createSupabaseServerClient();
    const { origin } = new URL(request.url);

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName }, // read by the profiles trigger
        emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    if (error) throw mapAuthError(error);

    // With "Confirm email" off, data.session exists and cookies are already set.
    return ok(
      {
        user: { id: data.user?.id ?? null, email: data.user?.email ?? email },
        signedIn: Boolean(data.session),
        emailConfirmationRequired: !data.session,
      },
      201
    );
  } catch (e) {
    return fail(e);
  }
}
