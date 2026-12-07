

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  getConfirmFailureDestination,
  POST_AUTH_NEXT_COOKIE,
  resolveConfirmDestination,
} from "../recovery-flow.mjs";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);

  const authError = searchParams.get("error");
  const errorCode = searchParams.get("error_code");

  if (authError) {
    console.error("Supabase auth callback error:", {
      error: authError,
      errorCode,
    });

    return NextResponse.redirect(
      new URL(
        `/login?error=${encodeURIComponent(errorCode || authError)}`,
        origin
      )
    );
  }

  const code = searchParams.get("code");
  const flowId = searchParams.get("sb_flow_id");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");

  const cookieStore = await cookies();
  const requestedNext =
    searchParams.get("next") ??
    cookieStore.get(POST_AUTH_NEXT_COOKIE)?.value;

  const destination = resolveConfirmDestination(
    type,
    requestedNext,
    Boolean(code)
  );

  if (!destination || (!code && !(tokenHash && type))) {
    cookieStore.delete(POST_AUTH_NEXT_COOKIE);

    return NextResponse.redirect(
      new URL(getConfirmFailureDestination(type, requestedNext), origin)
    );
  }

  const supabase = await createSupabaseServerClient();

  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(
        code,
        flowId ? { flowId } : undefined
      )
    : await supabase.auth.verifyOtp({
        type,
        token_hash: tokenHash,
      });

  if (error) {
    console.error("Supabase confirmation failed:", {
      message: error.message,
      code: error.code,
    });

    cookieStore.delete(POST_AUTH_NEXT_COOKIE);

    return NextResponse.redirect(
      new URL(getConfirmFailureDestination(type, requestedNext), origin)
    );
  }

  cookieStore.delete(POST_AUTH_NEXT_COOKIE);

  return NextResponse.redirect(new URL(destination, origin));
}
