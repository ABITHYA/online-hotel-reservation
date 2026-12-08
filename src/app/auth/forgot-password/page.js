"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

function ForgotPasswordForm() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState(() => searchParams.get("email")?.slice(0, 254) ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [sent, setSent] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setErrorMsg("");
    setSent(false);
    try {
      const supabase = createSupabaseBrowserClient();
      const redirectTo = new URL(
        "/auth/confirm?next=/auth/reset-password",
        window.location.origin
      ).toString();
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });

      if (error) {
        setErrorMsg("We couldn't send a reset link right now. Please wait a moment and try again.");
        return;
      }

      setSent(true);
    } catch {
      setErrorMsg("We couldn't reach the password reset service. Check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex-1 flex items-center justify-center p-4 min-h-[85vh]">
      <div className="w-full max-w-md bg-surface-card rounded-3xl p-6 sm:p-8 shadow-xl border border-border-muted/60 flex flex-col gap-6">
        <div className="text-center">
          <Link href="/" className="inline-flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-lg bg-primary text-white flex items-center justify-center font-serif font-bold text-lg shadow-sm">
              S
            </div>
            <span className="font-serif text-2xl font-semibold text-on-surface tracking-tight">Staylane</span>
          </Link>
          <h1 className="font-serif text-2xl font-semibold text-on-surface">Reset your password</h1>
          <p className="text-xs text-text-secondary mt-1">
            Enter your account email and we will send instructions if an account matches.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <label htmlFor="recovery-email" className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
              Email Address
            </label>
            <input
              id="recovery-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@email.com"
              className="h-11 px-3.5 bg-surface-sand/50 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-primary border border-border-muted/50"
            />
          </div>

          {errorMsg && <p role="alert" className="text-xs text-red-600">{errorMsg}</p>}
          {sent && (
            <p role="status" className="text-xs text-secondary">
              If an account exists for that email, a password reset link will be sent.
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-12 bg-primary hover:bg-primary-hover active:scale-[0.99] disabled:opacity-60 text-white font-semibold text-sm rounded-xl shadow-md transition-all"
          >
            {isSubmitting ? "Sending link…" : "Send reset link"}
          </button>
        </form>

        <p className="text-center text-xs text-text-secondary">
          Remembered your password?{" "}
          <Link href="/auth/login" className="text-primary font-semibold hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<div className="flex min-h-[85vh] items-center justify-center p-4 text-sm text-text-secondary">Loading password recovery…</div>}>
      <ForgotPasswordForm />
    </Suspense>
  );
}
