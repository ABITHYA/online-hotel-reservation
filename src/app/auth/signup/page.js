"use client";

import { useState } from "react";
import Link from "next/link";
import AuthLayout from "@/components/auth/AuthLayout";
import { useRouter } from "next/navigation";
import { CHECK_EMAIL_MESSAGE, getSignupUiOutcome } from "@/lib/services/auth/signup-result.mjs";
import { resolvePostAuthDestination } from "@/app/auth/recovery-flow.mjs";

export default function SignUpPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [step, setStep] = useState("signup");
  const [postAuthNext, setPostAuthNext] = useState("/");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSignUpSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setErrorMsg("");
    try {
      const next = resolvePostAuthDestination(
        new URLSearchParams(window.location.search).get("next")
      );
      setPostAuthNext(next);
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, password, next }),
      });
      const result = await response.json().catch(() => null);

      const outcome = getSignupUiOutcome(response.ok, result);
      if (outcome.state === "failure") {
        setErrorMsg(outcome.message);
        return;
      }

      if (outcome.state === "signed_in") {
        router.replace(next);
        router.refresh();
        return;
      }

      setStep("check_email");
    } catch {
      setErrorMsg("We couldn't reach the sign-up service. Check your connection and try again.");
    } finally {
      setIsSubmitting(false);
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
        {step === "signup" ? (
          <div className="flex flex-col gap-6">
            <div className="text-center">
              <Link href="/" className="inline-flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-lg bg-primary text-white flex items-center justify-center font-serif font-bold text-lg shadow-sm">
                  S
                </div>
                <span className="font-serif text-2xl font-semibold text-on-surface tracking-tight">
                  Staylane
                </span>
              </Link>
              <h2 className="font-serif text-2xl font-semibold text-on-surface">Create your account</h2>
              <p className="text-xs text-text-secondary mt-1">
                Create your Staylane account to save stays and manage your bookings.
              </p>
            </div>

            <p className="text-center text-xs text-text-secondary bg-surface-sand/60 rounded-xl p-3">
              Sign up securely with your email. Social sign-in is not configured yet.
            </p>

            <form onSubmit={handleSignUpSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label htmlFor="signup-name" className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
                  Full Name
                </label>
                <input
                  id="signup-name"
                  type="text"
                  required
                  maxLength={100}
                  autoComplete="name"
                  placeholder="Your full name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  className="h-11 px-3.5 bg-surface-sand/50 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-primary border border-border-muted/50"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="signup-email" className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
                  Email Address
                </label>
                <input
                  id="signup-email"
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
                <label htmlFor="signup-password" className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
                  Password
                </label>
                <div className="relative flex items-center">
                  <input
                    id="signup-password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    placeholder="Min 8 characters"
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

              {errorMsg && (
                <p role="alert" className="text-xs text-red-600">{errorMsg}</p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-12 bg-primary hover:bg-primary-hover active:scale-[0.99] disabled:opacity-60 text-white font-semibold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
              >
                <span>{isSubmitting ? "Creating account…" : "Create account"}</span>
                {!isSubmitting && <span className="material-symbols-outlined text-[18px]">arrow_forward</span>}
              </button>
            </form>

            <div className="text-center text-xs text-text-secondary">
              Already have an account?{" "}
              <Link href="/auth/login" className="text-primary font-semibold hover:underline">
                Sign in
              </Link>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-6 text-center items-center">
            <div className="w-14 h-14 rounded-2xl bg-primary-subtle text-primary flex items-center justify-center shadow-inner">
              <span className="material-symbols-outlined text-[28px]">mark_email_read</span>
            </div>
            <div>
              <h2 className="font-serif text-2xl font-semibold text-on-surface">Check your email</h2>
              <p className="text-xs text-text-secondary mt-2 leading-relaxed">
                {CHECK_EMAIL_MESSAGE}
              </p>
            </div>
            <div className="flex w-full flex-col gap-3">
              <Link
                href={postAuthNext === "/" ? "/auth/login" : `/auth/login?next=${encodeURIComponent(postAuthNext)}`}
                className="w-full rounded-xl bg-primary py-3.5 text-sm font-semibold text-white shadow-md transition-all hover:bg-primary-hover"
              >
                Sign in
              </Link>
              <Link href="/auth/forgot-password" className="text-xs font-semibold text-primary hover:underline">
                Reset your password
              </Link>
              <button
                type="button"
                onClick={() => setStep("signup")}
                className="text-xs font-semibold text-text-secondary hover:underline"
              >
                Back to sign up
              </button>
            </div>
          </div>
        )}
    </AuthLayout>
  );
}
