"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { useUser } from "@/context/UserContext";
import { getAdminPasswordRecoveryHref } from "@/lib/services/auth/admin-login.mjs";

export default function AdminLoginPage() {
  const router = useRouter();
  const { reloadProfile } = useUser();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    let supabase;
    try {
      supabase = createSupabaseBrowserClient();
      const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (authError) throw new Error("Sign in failed. Check your email and password.");

      const response = await fetch("/api/auth/me", { cache: "no-store" });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.success !== true || result.data?.profile?.role !== "admin") {
        await supabase.auth.signOut();
        throw new Error("This account does not have administrator access.");
      }

      // The root layout's UserProvider survives the route transition. Refresh
      // it explicitly so the shared header reflects the verified session.
      await reloadProfile();
      router.replace("/admin");
      router.refresh();
    } catch (loginError) {
      setError(loginError.message || "Could not sign in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const recoveryHref = getAdminPasswordRecoveryHref(email);

  return <main className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-lg items-center px-4 py-12"><section className="w-full rounded-2xl border border-border-muted bg-surface-card p-6 shadow-sm md:p-8"><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Staylane operations</p><h1 className="mt-2 font-serif text-3xl font-semibold">Admin sign in</h1><p className="mt-2 text-sm text-text-secondary">Sign in with an account assigned the administrator role.</p><form onSubmit={submit} className="mt-6 space-y-4"><label className="block text-sm font-semibold">Admin email<input required type="email" autoComplete="username" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 block w-full rounded-xl bg-surface-sand p-3 font-normal" /></label><label className="block text-sm font-semibold">Password<span className="mt-1 flex overflow-hidden rounded-xl bg-surface-sand"><input required type={showPassword ? "text" : "password"} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="min-w-0 flex-1 bg-transparent p-3 font-normal outline-none" /><button type="button" onClick={() => setShowPassword((value) => !value)} aria-pressed={showPassword} className="px-3 text-xs font-semibold text-primary">{showPassword ? "Hide" : "Show"}</button></span></label><Link href={recoveryHref} className="-mt-2 inline-flex text-sm font-semibold text-primary hover:underline">Forgot password?</Link>{error && <p role="alert" className="text-sm text-red-700">{error}</p>}<button type="submit" disabled={submitting} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary p-3 font-semibold text-white disabled:opacity-60">{submitting && <span aria-hidden="true" className="material-symbols-outlined animate-spin text-lg">progress_activity</span>}{submitting ? "Verifying administrator…" : "Sign in to admin"}</button></form><Link href="/" className="mt-5 inline-block text-sm font-semibold text-primary">Return to Staylane</Link></section></main>;
}
