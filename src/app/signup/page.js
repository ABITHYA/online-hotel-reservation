"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useUser } from "@/context/UserContext";
import AuthLayout, { AUTH_INPUT_CLASS } from "@/components/auth/AuthLayout";

export default function SignupPage() {
  const router = useRouter();
  const { reloadProfile } = useUser();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSignup(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!fullName.trim()) return setError("Please enter your full name.");
    if (!email.trim()) return setError("Please enter your email address.");
    if (password.length < 8 || new TextEncoder().encode(password).length > 72) {
      return setError("Password must be 8 to 72 characters.");
    }
    if (password !== confirmPassword) return setError("Passwords do not match.");

    setLoading(true);
    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ fullName: fullName.trim(), email: email.trim(), password }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.error?.message || result.message || "Registration failed");
      }

      if (result.data.signedIn) {
        setMessage("Your account was created. Redirecting to your dashboard...");
        await reloadProfile();
        router.push("/dashboard");
        router.refresh();
      } else {
        setMessage(`Your account was created. Check ${email.trim()} and click the verification link in the email before logging in.`);
      }
    } catch (signupError) {
      setError(signupError.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      eyebrow="Staylane"
      title="Make room for the journeys ahead."
      text="Save stays and keep your travel details together."
      image="https://images.unsplash.com/photo-1445019980597-93fa8acb246c?auto=format&fit=crop&w=1000&h=1300&q=80"
      imageAlt="Rooftop terrace with folded towels overlooking mountains at sunrise"
    >
      <p className="text-xs font-semibold uppercase tracking-[.14em] text-primary">New here?</p>
      <h2 className="mt-2 font-serif text-3xl text-on-surface">Create an account</h2>
      <p className="mt-2 text-sm text-text-secondary">Register to book hotels and manage your reservations.</p>

      <form onSubmit={handleSignup} className="mt-7 space-y-4">
        <label className="block text-xs font-semibold text-on-surface">
          Full name
          <input type="text" value={fullName} onChange={(event) => setFullName(event.target.value)} required maxLength={100} autoComplete="name" className={AUTH_INPUT_CLASS} />
        </label>
        <label className="block text-xs font-semibold text-on-surface">
          Email address
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" className={AUTH_INPUT_CLASS} />
        </label>
        <label className="block text-xs font-semibold text-on-surface">
          Password
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} maxLength={72} autoComplete="new-password" className={AUTH_INPUT_CLASS} />
        </label>
        <label className="block text-xs font-semibold text-on-surface">
          Confirm password
          <input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required autoComplete="new-password" className={AUTH_INPUT_CLASS} />
        </label>

        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        {message && <p role="status" className="rounded-xl bg-badge-green-subtle p-3 text-sm text-secondary">{message}</p>}

        <button type="submit" disabled={loading} className="min-h-12 w-full rounded-full bg-primary text-sm font-semibold text-white transition-colors hover:bg-primary-hover disabled:opacity-60">
          {loading ? "Creating account…" : "Register"}
        </button>
      </form>

      <p className="mt-8 text-sm text-text-secondary">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-primary hover:underline">Sign in</Link>
      </p>
    </AuthLayout>
  );
}
