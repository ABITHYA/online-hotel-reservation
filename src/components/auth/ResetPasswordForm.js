"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import AuthLayout, { AUTH_INPUT_CLASS } from "@/components/auth/AuthLayout";
import { getPasswordUpdateErrorMessage, getPasswordValidationError } from "@/app/auth/recovery-flow.mjs";

// The "choose a new password" page the emailed reset link opens, used by
// /reset-password and /auth/reset-password. forgotPath is where to send the
// customer for a new link when this one has expired.
export default function ResetPasswordForm({ forgotPath }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [linkExpired, setLinkExpired] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    const validationError = getPasswordValidationError(password, confirmation);
    if (validationError) {
      setErrorMsg(validationError);
      setLinkExpired(false);
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");
    setLinkExpired(false);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        const message = getPasswordUpdateErrorMessage(error);
        setErrorMsg(message);
        setLinkExpired(/expired/i.test(message));
        return;
      }

      router.replace("/login?password_reset=success");
      router.refresh();
    } catch {
      setErrorMsg("We couldn't update your password. The reset link may have expired; request a new one to continue.");
      setLinkExpired(true);
    } finally {
      setIsSubmitting(false);
    }
  }

  const fieldType = showPassword ? "text" : "password";

  return (
    <AuthLayout
      eyebrow="Account recovery"
      title="A fresh start for your account."
      text="Choose a new password and you'll be back to planning your next stay."
      image="https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&w=1000&h=1300&q=80"
      imageAlt="Wooden pool deck beside an infinity pool overlooking the sea"
    >
      <p className="text-xs font-semibold uppercase tracking-[.14em] text-primary">Your account</p>
      <h2 className="mt-2 font-serif text-3xl text-on-surface">Choose a new password</h2>
      <p className="mt-2 text-sm text-text-secondary">Use at least 8 characters. You&apos;ll sign in with it next time.</p>

      <form onSubmit={handleSubmit} className="mt-7 space-y-4">
        <label className="block text-xs font-semibold text-on-surface">
          New password
          <input
            type={fieldType}
            required
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={AUTH_INPUT_CLASS}
          />
        </label>
        <label className="block text-xs font-semibold text-on-surface">
          Confirm new password
          <input
            type={fieldType}
            required
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            className={AUTH_INPUT_CLASS}
          />
        </label>
        <label className="flex w-fit cursor-pointer items-center gap-2 text-sm text-text-secondary">
          <input
            type="checkbox"
            checked={showPassword}
            onChange={(event) => setShowPassword(event.target.checked)}
            className="h-4 w-4 rounded border-border-muted accent-primary"
          />
          Show passwords
        </label>

        {errorMsg && (
          <div role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
            <p>{errorMsg}</p>
            {linkExpired && (
              <Link href={forgotPath} className="mt-2 inline-block font-semibold underline">
                Request a new reset link
              </Link>
            )}
          </div>
        )}

        <button type="submit" disabled={isSubmitting} className="min-h-12 w-full rounded-full bg-primary text-sm font-semibold text-white transition-colors hover:bg-primary-hover disabled:opacity-60">
          {isSubmitting ? "Updating password…" : "Update password"}
        </button>
      </form>

      <p className="mt-8 text-sm text-text-secondary">
        Changed your mind?{" "}
        <Link href="/login" className="font-semibold text-primary hover:underline">Back to sign in</Link>
      </p>
    </AuthLayout>
  );
}
