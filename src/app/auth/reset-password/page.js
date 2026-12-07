"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { getPasswordUpdateErrorMessage, getPasswordValidationError } from "@/app/auth/recovery-flow.mjs";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    const validationError = getPasswordValidationError(password, confirmation);
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setErrorMsg(getPasswordUpdateErrorMessage(error));
        return;
      }

      router.replace("/auth/login?password_reset=success");
      router.refresh();
    } catch {
      setErrorMsg("We couldn't update your password. The reset link may have expired; request a new one to continue.");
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
          <h1 className="font-serif text-2xl font-semibold text-on-surface">Choose a new password</h1>
          <p className="text-xs text-text-secondary mt-1">
            Use at least 8 characters for your new password.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <label htmlFor="new-password" className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
              New Password
            </label>
            <input
              id="new-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="h-11 px-3.5 bg-surface-sand/50 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-primary border border-border-muted/50"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="confirm-password" className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
              Confirm New Password
            </label>
            <input
              id="confirm-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              className="h-11 px-3.5 bg-surface-sand/50 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-primary border border-border-muted/50"
            />
          </div>

          {errorMsg && (
            <div role="alert" className="text-xs text-red-600">
              <p>{errorMsg}</p>
              {/reset link|expired/i.test(errorMsg) && (
                <Link href="/auth/forgot-password" className="mt-2 inline-block font-semibold underline">
                  Request a new reset link
                </Link>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-12 bg-primary hover:bg-primary-hover active:scale-[0.99] disabled:opacity-60 text-white font-semibold text-sm rounded-xl shadow-md transition-all"
          >
            {isSubmitting ? "Updating password…" : "Update password"}
          </button>
        </form>
      </div>
    </div>
  );
}
