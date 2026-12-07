"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password }) });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error?.message || "We could not sign you in.");
      const requested = new URLSearchParams(window.location.search).get("next");
      const destination = requested?.startsWith("/") && !requested.startsWith("//") ? requested : "/profile";
      router.push(destination);
    } catch (submitError) {
      setError(submitError.message || "A network issue interrupted sign-in.");
    } finally {
      setLoading(false);
    }
  }

  return <main className="mx-auto flex min-h-[75vh] w-full max-w-6xl flex-1 items-center px-5 py-12 md:px-8"><div className="grid w-full overflow-hidden rounded-3xl border border-border-muted bg-white md:grid-cols-2"><div className="hidden min-h-[540px] bg-[#263d33] p-12 text-white md:flex md:flex-col md:justify-end"><p className="text-xs font-semibold uppercase tracking-[.18em] text-white/75">Welcome back</p><h1 className="mt-4 font-serif text-4xl leading-tight">Your next good stay is closer.</h1></div><section className="mx-auto w-full max-w-md px-6 py-12 sm:px-10 md:py-16"><p className="text-xs font-semibold uppercase tracking-[.14em] text-primary">Your account</p><h2 className="mt-2 font-serif text-3xl">Sign in</h2><form onSubmit={submit} className="mt-7 space-y-4"><label className="block text-xs font-semibold">Email address<input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-border-muted px-3 text-sm font-normal" /></label><label className="block text-xs font-semibold">Password<input required type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-border-muted px-3 text-sm font-normal" /></label>{error && <p role="alert" className="text-sm text-red-700">{error}</p>}<button disabled={loading} className="min-h-12 w-full rounded-full bg-primary text-sm font-semibold text-white disabled:opacity-60">{loading ? "Signing in…" : "Sign in"}</button></form><p className="mt-8 text-sm text-text-secondary">New to Staylane? <Link href="/auth/signup" className="font-semibold text-primary">Create an account</Link></p></section></div></main>;
}
