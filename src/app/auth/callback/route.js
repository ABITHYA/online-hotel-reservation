import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { POST_AUTH_NEXT_COOKIE, resolvePostAuthDestination } from "../recovery-flow.mjs";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const flowId = searchParams.get("sb_flow_id");
  const cookieStore = await cookies();
  const next = resolvePostAuthDestination(
    searchParams.get("next") ?? cookieStore.get(POST_AUTH_NEXT_COOKIE)?.value
  );

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(
      code,
      flowId ? { flowId } : undefined
    );
    if (!error) {
      cookieStore.delete(POST_AUTH_NEXT_COOKIE);
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  cookieStore.delete(POST_AUTH_NEXT_COOKIE);
  return NextResponse.redirect(`${origin}/auth/login?error=auth_callback_failed`);
}
