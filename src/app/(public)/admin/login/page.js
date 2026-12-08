"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getAdminLoginOutcome } from "@/lib/services/auth/admin-login.mjs";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isUnauthorized, setIsUnauthorized] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage("");
    setIsUnauthorized(false);

    try {
      const loginResponse = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const loginPayload = await loginResponse.json().catch(() => null);

      if (!loginResponse.ok || loginPayload?.success !== true) {
        const outcome = getAdminLoginOutcome(
          { ok: loginResponse.ok, payload: loginPayload },
          null
        );
        setErrorMessage(outcome.message);
        return;
      }

      const profileResponse = await fetch("/api/auth/me", {
        credentials: "same-origin",
        cache: "no-store",
      });
      const profilePayload = await profileResponse.json().catch(() => null);
      const outcome = getAdminLoginOutcome(
        { ok: loginResponse.ok, payload: loginPayload },
        { ok: profileResponse.ok, payload: profilePayload }
      );

      if (outcome.state === "unauthorized") {
        setIsUnauthorized(true);
        return;
      }
      if (outcome.state !== "admin") {
        setErrorMessage(outcome.message);
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setErrorMessage("We couldn't reach the sign-in service. Check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
      <section className="w-full max-w-md rounded-3xl border border-border-muted/60 bg-surface-card p-6 shadow-xl sm:p-8">
        <header className="mb-7 text-center">
          <Link href="/" className="mb-5 inline-flex items-center gap-2">
            <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary font-serif text-xl font-bold text-white">S</span>
            <span className="font-serif text-2xl font-semibold tracking-tight text-on-surface">Staylane</span>
          </Link>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Administration</p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-on-surface">Admin Login</h1>
          <p className="mt-2 text-sm text-text-secondary">Sign in with your Staylane administrator account.</p>
        </header>

        {isUnauthorized && (
          <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            Unauthorized Access. This account does not have administrator permissions.
          </p>
        )}
        {errorMessage && !isUnauthorized && (
          <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {errorMessage}
          </p>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <label className="flex flex-col gap-2 text-xs font-semibold uppercase tracking-wider text-text-secondary">
            Email address
            <input
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="h-12 rounded-xl border border-border-muted/60 bg-surface-sand/40 px-4 text-sm font-medium normal-case tracking-normal text-on-surface outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </label>

          <label className="flex flex-col gap-2 text-xs font-semibold uppercase tracking-wider text-text-secondary">
            Password
            <span className="relative flex items-center">
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="h-12 w-full rounded-xl border border-border-muted/60 bg-surface-sand/40 px-4 pr-20 text-sm font-medium normal-case tracking-normal text-on-surface outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 text-xs font-semibold normal-case tracking-normal text-primary hover:underline"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </span>
          </label>

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-1 min-h-12 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-hover disabled:cursor-wait disabled:opacity-60"
          >
            Login
          </button>
        </form>
      </section>
    </main>
  );
}
