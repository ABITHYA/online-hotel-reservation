"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useUser } from "@/context/UserContext";
import AuthLayout from "@/components/auth/AuthLayout";

// Messages for the ?error= and ?password_reset= values that the auth
// callback, confirm and reset-password pages send here.
const LINK_ERROR = "That sign-in link is invalid or has expired. Sign in below, or request a new link.";
const ERROR_MESSAGES = {
  auth_callback_failed: LINK_ERROR,
  confirm_failed: LINK_ERROR,
  otp_expired: "That link has expired. Sign in below, or request a new link.",
  access_denied: LINK_ERROR,
};

// Only same-site paths are allowed as the post-login destination.
function safeNext(value) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return "/dashboard";
  }
  return value;
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const { reloadProfile } = useUser();
  const searchParams = useSearchParams();
  const next = safeNext(searchParams.get("next"));
  const linkError = searchParams.get("error");
  const notice = searchParams.get("password_reset") === "success"
    ? "Your password was updated. Sign in with your new password."
    : "";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email, password }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error?.message || result.message || "Login failed");
      }

      // Update the header and checkout prefill with the signed-in account
      await reloadProfile();
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  const input = "mt-2 h-12 w-full rounded-xl border border-border-muted bg-white px-3 text-sm font-normal text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

  return (
    <AuthLayout
      eyebrow="Welcome back"
      title="Your next good stay is closer."
      image="https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1000&h=1300&q=80"
      imageAlt="Warmly lit hotel room opening onto a tropical garden"
    >
      <p className="text-xs font-semibold uppercase tracking-[.14em] text-primary">Your account</p>
      <h2 className="mt-2 font-serif text-3xl text-on-surface">Sign in</h2>
      <p className="mt-2 text-sm text-text-secondary">Sign in to see your bookings and saved stays.</p>

      {notice && <p role="status" className="mt-5 rounded-xl bg-badge-green-subtle p-3 text-sm text-secondary">{notice}</p>}
      {linkError && !error && (
        <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{ERROR_MESSAGES[linkError] || LINK_ERROR}</p>
      )}

      <form onSubmit={handleLogin} className="mt-7 space-y-4">
        <label className="block text-xs font-semibold text-on-surface">
          Email address
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
        </label>
        <label className="block text-xs font-semibold text-on-surface">
          Password
          <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
        </label>
        <div className="text-right">
          <Link href="/forgot-password" className="text-sm font-medium text-primary hover:underline">Forgot password?</Link>
        </div>

        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

        <button type="submit" disabled={loading} className="min-h-12 w-full rounded-full bg-primary text-sm font-semibold text-white transition-colors hover:bg-primary-hover disabled:opacity-60">
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <p className="mt-8 text-sm text-text-secondary">
        New to Staylane?{" "}
        <Link href={next === "/dashboard" ? "/auth/signup" : `/auth/signup?next=${encodeURIComponent(next)}`} className="font-semibold text-primary hover:underline">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
