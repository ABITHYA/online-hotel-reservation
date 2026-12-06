"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { resolvePostAuthDestination } from "@/app/auth/recovery-flow.mjs";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const callbackError = searchParams.get("error");
  const postAuthNext = resolvePostAuthDestination(searchParams.get("next"));
  const signupHref = postAuthNext === "/"
    ? "/auth/signup"
    : `/auth/signup?next=${encodeURIComponent(postAuthNext)}`;
  const callbackErrorMsg = callbackError === "auth_callback_failed" || callbackError === "confirm_failed"
    ? "That confirmation link could not be verified. It may have expired; request a new sign-up confirmation."
    : "";
  const passwordResetSuccess = searchParams.get("password_reset") === "success";

  async function handleLoginSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setErrorMsg("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        setErrorMsg(result?.error?.message || "We couldn't sign you in. Check your details and try again.");
        return;
      }

      router.replace(postAuthNext);
      router.refresh();
    } catch {
      setErrorMsg("We couldn't reach the sign-in service. Check your connection and try again.");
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
          <h1 className="font-serif text-2xl font-semibold text-on-surface">Welcome back</h1>
          <p className="text-xs text-text-secondary mt-1">Sign in to continue to your Staylane account.</p>
        </div>

        <form onSubmit={handleLoginSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <label htmlFor="login-email" className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              placeholder="name@email.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="h-11 px-3.5 bg-surface-sand/50 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-primary border border-border-muted/50"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="login-password" className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
              Password
            </label>
            <div className="relative flex items-center">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full h-11 pl-3.5 pr-10 bg-surface-sand/50 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-primary border border-border-muted/50"
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((visible) => !visible)}
                className="absolute right-3 text-text-secondary hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[18px]">
                  {showPassword ? "visibility_off" : "visibility"}
                </span>
              </button>
            </div>
          </div>

          <div className="text-right -mt-2">
            <Link href="/auth/forgot-password" className="text-xs font-semibold text-primary hover:underline">
              Forgot password?
            </Link>
          </div>

          {passwordResetSuccess && (
            <p role="status" className="text-xs text-secondary">Your password was updated. Sign in with your new password.</p>
          )}

          {(errorMsg || callbackErrorMsg) && (
            <p role="alert" className="text-xs text-red-600">{errorMsg || callbackErrorMsg}</p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-12 bg-primary hover:bg-primary-hover active:scale-[0.99] disabled:opacity-60 text-white font-semibold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
          >
            {isSubmitting ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <p className="text-center text-xs text-text-secondary">
          New to Staylane?{" "}
          <Link href={signupHref} className="text-primary font-semibold hover:underline">Create an account</Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="flex-1 flex items-center justify-center p-4">Loading sign-in…</div>}>
      <LoginForm />
    </Suspense>
  );
}
