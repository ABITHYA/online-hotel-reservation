import { cookies } from "next/headers";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { assertSameOrigin, parseJson } from "@/lib/security/request";
import { validateSignup } from "@/lib/validation/auth";
import { mapAuthError } from "@/lib/auth/authErrors";
import { isRepeatedSignupError, toPublicSignupResult } from "@/lib/services/auth/signup-result.mjs";
import { POST_AUTH_NEXT_COOKIE, resolvePostAuthDestination } from "@/app/auth/recovery-flow.mjs";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    assertSameOrigin(request);
    const body = await parseJson(request);
    const { email, password, fullName } = validateSignup(body);
    const next = resolvePostAuthDestination(body.next);

    const supabase = await createSupabaseServerClient();
    const { origin } = new URL(request.url);

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName }, // read by the profiles trigger
        emailRedirectTo: `${origin}/auth/callback`,
      },
    });
    if (error && !isRepeatedSignupError(error)) throw mapAuthError(error);

    if (!error && !data?.session) {
      const cookieStore = await cookies();
      if (next === "/") {
        cookieStore.delete(POST_AUTH_NEXT_COOKIE);
      } else {
        cookieStore.set(POST_AUTH_NEXT_COOKIE, next, {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: 10 * 60,
        });
      }
    }

    // A no-session response can mean a new unconfirmed address or an existing
    // address hidden by Supabase's anti-enumeration behavior. Keep the public
    // response identical and do not claim that an email was sent.
    return ok(toPublicSignupResult(error ? null : data), 201);
  } catch (e) {
    return fail(e);
  }
}
