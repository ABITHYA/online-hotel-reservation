"use client";

import { useState } from "react";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import AuthLayout, { AUTH_INPUT_CLASS } from "@/components/auth/AuthLayout";

// The "forgot password" page, used by /forgot-password and /auth/forgot-password.
// resetPath is the page the emailed link opens once Supabase confirms it.
export default function ForgotPasswordForm({ resetPath, initialEmail = "" }) {
  const [email, setEmail] = useState(initialEmail.slice(0, 254));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [sentTo, setSentTo] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setErrorMsg("");
    try {
      const supabase = createSupabaseBrowserClient();
      const redirectTo = new URL(`/auth/confirm?next=${resetPath}`, window.location.origin).toString();
      const address = email.trim();
      const { error } = await supabase.auth.resetPasswordForEmail(address, { redirectTo });

      if (error) {
        setErrorMsg(error.status === 429
          ? "Too many reset requests. Please wait a minute and try again."
          : "We couldn't send a reset link right now. Please wait a moment and try again.");
        return;
      }

      setSentTo(address);
    } catch {
      setErrorMsg("We couldn't reach the password reset service. Check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthLayout
      eyebrow="Account recovery"
      title="Locked out? We'll get you back in."
      text="We'll email you a secure link to choose a new password."
      image="https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1000&h=1300&q=80"
      imageAlt="Hotel entrance and reflecting pool lit up at dusk"
    >
      {sentTo ? (
        <div>
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-subtle text-primary" aria-hidden="true">
            <span className="material-symbols-outlined text-[28px]">mark_email_read</span>
          </span>
          <h2 className="mt-6 font-serif text-3xl text-on-surface">Check your email</h2>
          <p role="status" className="mt-3 text-sm leading-6 text-text-secondary">
            If an account exists for <span className="font-semibold text-on-surface">{sentTo}</span>, we&apos;ve sent a link to
            reset your password. It can take a minute to arrive, so check your spam folder too.
          </p>

          <Link href="/login" className="mt-8 flex min-h-12 w-full items-center justify-center rounded-full bg-primary text-white transition-colors hover:bg-primary-hover">
            Back to sign in
          </Link>
          <button
            type="button"
            onClick={() => setSentTo("")}
            className="mt-4 w-full text-primary hover:underline"
          >
            Use a different email
          </button>
        </div>
      ) : (
        <>
          <p className="text-xs font-semibold uppercase tracking-[.14em] text-primary">Your account</p>
          <h2 className="mt-2 font-serif text-3xl text-on-surface">Forgot your password?</h2>
          <p className="mt-2 text-sm text-text-secondary">
            Enter the email you signed up with and we&apos;ll send you a link to reset it.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <label className="block text-xs font-semibold text-on-surface">
              Email address
              <input
                type="email"
                required
                maxLength={254}
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className={AUTH_INPUT_CLASS}
              />
            </label>

            {errorMsg && <p role="alert" className="text-sm text-red-700">{errorMsg}</p>}

            <button type="submit" disabled={isSubmitting} className="min-h-12 w-full rounded-full bg-primary text-sm font-semibold text-white transition-colors hover:bg-primary-hover disabled:opacity-60">
              {isSubmitting ? "Sending link…" : "Send reset link"}
            </button>
          </form>

          <p className="mt-8 text-sm text-text-secondary">
            Remembered it?{" "}
            <Link href="/login" className="font-semibold text-primary hover:underline">Back to sign in</Link>
          </p>
        </>
      )}
    </AuthLayout>
  );
}
