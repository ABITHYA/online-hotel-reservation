import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getConfirmFailureDestination, POST_AUTH_NEXT_COOKIE, resolveConfirmDestination } from "../recovery-flow.mjs";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const flowId = searchParams.get("sb_flow_id");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const requestedNext = searchParams.get("next");
  const cookieStore = await cookies();
  const nextDestination = requestedNext ?? cookieStore.get(POST_AUTH_NEXT_COOKIE)?.value;
  const destination = resolveConfirmDestination(type, nextDestination, Boolean(code));

  if ((code || tokenHash) && destination) {
    const supabase = await createSupabaseServerClient();
    const { error } = code
      ? await supabase.auth.exchangeCodeForSession(
        code,
        flowId ? { flowId } : undefined
      )
      : await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) {
      cookieStore.delete(POST_AUTH_NEXT_COOKIE);
      return NextResponse.redirect(new URL(destination, origin));
    }
  }

  cookieStore.delete(POST_AUTH_NEXT_COOKIE);
  return NextResponse.redirect(new URL(getConfirmFailureDestination(type, requestedNext), origin));
}
