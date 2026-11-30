
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function safeNext(value) {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\")
  ) {
    return "/";
  }
  return value;
}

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
      `${origin}/login?error=${encodeURIComponent(errorCode || authError)}`
    );
  }

  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");

  const next = safeNext(
    searchParams.get("next") ||
      (type === "recovery" ? "/reset-password" : "/")
  );

  const supabase = await createSupabaseServerClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      console.error("Supabase code exchange failed:", error.message);
      return NextResponse.redirect(
        `${origin}/login?error=confirm_failed`
      );
    }
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });

    if (error) {
      console.error("Supabase OTP verification failed:", error.message);
      return NextResponse.redirect(
        `${origin}/login?error=confirm_failed`
      );
    }
  } else {
    return NextResponse.redirect(
      `${origin}/login?error=invalid_link`
    );
  }

  return NextResponse.redirect(`${origin}${next}`);
}
