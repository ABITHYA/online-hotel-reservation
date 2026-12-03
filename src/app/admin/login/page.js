"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true); setError("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (authError) throw authError;
      router.replace("/admin/dashboard");
      router.refresh();
    } catch (authError) {
      setError(authError.message || "Sign in failed. Check your credentials and try again.");
    } finally { setSubmitting(false); }
  };

  return <main className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-lg items-center px-4 py-12">
    <section className="w-full rounded-2xl border border-border-muted bg-surface-card p-6 shadow-sm md:p-8">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Staylane operations</p>
      <h1 className="mt-2 font-serif text-3xl font-semibold">Admin sign in</h1>
      <p className="mt-2 text-sm text-text-secondary">Use an existing account assigned the server-side admin role. Admin registration is not available here.</p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <label className="block text-sm font-semibold">Email<input required type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 block w-full rounded-xl bg-surface-sand p-3 font-normal" /></label>
        <label className="block text-sm font-semibold">Password<input required type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1 block w-full rounded-xl bg-surface-sand p-3 font-normal" /></label>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={submitting} className="w-full rounded-xl bg-primary p-3 font-semibold text-white disabled:opacity-60">{submitting ? "Signing in…" : "Sign in to admin"}</button>
      </form>
      <Link href="/" className="mt-5 inline-block text-sm font-semibold text-primary">Return to Staylane</Link>
    </section>
  </main>;
}
