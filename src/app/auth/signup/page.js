"use client";

import { Suspense, useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

function SignUpContent() {
  const router = useRouter();
  const params = useSearchParams();
  const isLogin = params.get("mode") === "login";
  const requestedNext = params.get("next") || "/";
  const nextPath = requestedNext.startsWith("/") && !requestedNext.startsWith("//") && !requestedNext.includes("\\") ? requestedNext : "/";
  const [submitting, setSubmitting] = useState(false);

  // Step 1: 'signup' -> Step 2: 'verify_email' -> Step 3: 'welcome_onboarding'
  const [step, setStep] = useState("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // OTP state
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [countdown, setCountdown] = useState(30);
  const [resendActive, setResendActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const inputsRef = useRef([]);

  const returnTo = () => nextPath;

  useEffect(() => {
    if (step === "verify_email") {
      inputsRef.current[0]?.focus();
      const timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            setResendActive(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [step]);

  const handleSignUpSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password || submitting) return;
    setSubmitting(true); setErrorMsg("");
    try {
      const response = await fetch(isLogin ? "/api/auth/login" : "/api/auth/signup", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isLogin ? { email, password } : { email, password, fullName, next: returnTo() }),
      });
      const payload = await response.json();
      if (!response.ok || payload?.success === false) throw new Error(payload?.error?.message || "Could not authenticate. Please try again.");
      if (isLogin || payload?.data?.signedIn) router.replace(returnTo());
      else setStep("verify_email");
    } catch (error) { setErrorMsg(error.message); }
    finally { setSubmitting(false); }
  };

  const handleOtpChange = (index, value) => {
    const clean = value.replace(/\D/g, "");
    if (!clean && value !== "") return;

    const newDigits = [...digits];
    newDigits[index] = clean.slice(-1);
    setDigits(newDigits);
    setErrorMsg("");

    if (clean && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  const handleVerifyOtp = async () => {
    const fullCode = digits.join("");
    if (fullCode.length < 6) {
      setErrorMsg("Please enter all 6 digits.");
      return;
    }

    setIsVerifying(true); setErrorMsg("");
    try {
      const { createSupabaseBrowserClient } = await import("@/lib/supabase/browser");
      const { error } = await createSupabaseBrowserClient().auth.verifyOtp({ email, token: fullCode, type: "email" });
      if (error) throw error;
      router.replace(returnTo());
    } catch (error) { setErrorMsg(error.message || "The verification code is invalid or expired."); }
    finally { setIsVerifying(false); }
  };

  const handleResend = () => {
    setCountdown(30);
    setResendActive(false);
    setDigits(["", "", "", "", "", ""]);
    inputsRef.current[0]?.focus();
    import("@/lib/supabase/browser").then(({ createSupabaseBrowserClient }) => createSupabaseBrowserClient().auth.resend({ type: "signup", email })).catch((error) => setErrorMsg(error.message));
  };

  return (
    <div className="flex-1 flex items-center justify-center p-4 min-h-[85vh]">
      <div className="w-full max-w-md bg-surface-card rounded-3xl p-6 sm:p-8 shadow-xl border border-border-muted/60 relative">
        {/* Step 1: Sign Up Form */}
        {step === "signup" && (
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
              <h2 className="font-serif text-2xl font-semibold text-on-surface">{isLogin ? "Sign in to continue" : "Create your account"}</h2>
              <p className="text-xs text-text-secondary mt-1">
                Create an account to manage your bookings and traveler profile.
              </p>
            </div>

            {!isLogin && <>
            <div className="relative flex items-center justify-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full h-[1px] bg-border-muted"></div>
              </div>
              <span className="relative bg-surface-card px-3 text-[11px] uppercase tracking-wider text-text-secondary font-semibold">
                or with email
              </span>
            </div>
            </>}

            {/* Email & Password Form */}
            <form onSubmit={handleSignUpSubmit} className="flex flex-col gap-4">
              {!isLogin && <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Nusarat Khan"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="h-11 px-3.5 bg-surface-sand/50 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-primary border border-border-muted/50"
                />
              </div>}

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="name@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11 px-3.5 bg-surface-sand/50 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-primary border border-border-muted/50"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
                  Password
                </label>
                <div className="relative flex items-center">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    placeholder="Min 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full h-11 pl-3.5 pr-10 bg-surface-sand/50 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-primary border border-border-muted/50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 text-text-secondary hover:text-on-surface"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      {showPassword ? "visibility_off" : "visibility"}
                    </span>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full h-12 bg-primary hover:bg-primary-hover active:scale-[0.99] text-white font-semibold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
              >
                <span>{submitting ? "Please wait…" : isLogin ? "Sign in" : "Continue to Email Verification"}</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </button>
            </form>

            {errorMsg && <p role="alert" className="text-xs text-red-700">{errorMsg}</p>}
            <div className="text-center text-xs text-text-secondary">
              {isLogin ? "New to Staylane? " : "Already have an account? "}
              <Link href={isLogin ? `/auth/signup?next=${encodeURIComponent(returnTo())}` : `/auth/signup?mode=login&next=${encodeURIComponent(returnTo())}`} className="text-primary font-semibold hover:underline">
                {isLogin ? "Create an account" : "Sign in"}
              </Link>
            </div>
          </div>
        )}

        {/* Step 2: Email OTP Verification Screen */}
        {step === "verify_email" && (
          <div className="flex flex-col gap-6">
            <div className="text-center flex flex-col items-center">
              <div className="w-14 h-14 rounded-2xl bg-primary-subtle text-primary flex items-center justify-center shadow-inner mb-3">
                <span className="material-symbols-outlined text-[28px]">mark_email_read</span>
              </div>
              <h2 className="font-serif text-2xl font-semibold text-on-surface">Verify your email</h2>
              <p className="text-xs text-text-secondary mt-1">
                Enter the verification code sent to <strong className="text-on-surface font-semibold">{email}</strong>. After verification, we’ll return you to your selected stay.
              </p>
              <button
                type="button"
                onClick={() => setStep("signup")}
                className="text-xs text-primary font-semibold hover:underline mt-1 cursor-pointer"
              >
                Change email address
              </button>
            </div>

            {/* OTP input boxes */}
            <div className="flex flex-col gap-3">
              <div className="flex justify-between gap-2">
                {digits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => (inputsRef.current[idx] = el)}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(idx, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                    className="w-11 h-14 sm:w-12 sm:h-14 text-center font-serif text-2xl font-bold rounded-2xl outline-none bg-surface-sand/70 text-on-surface border border-border-muted focus:border-primary focus:bg-surface-card transition-all"
                  />
                ))}
              </div>

              {errorMsg && (
                <p className="text-xs text-red-600 flex items-center gap-1 justify-center">
                  <span className="material-symbols-outlined text-[15px]">error</span>
                  <span>{errorMsg}</span>
                </p>
              )}
            </div>

            {/* Resend & Countdown */}
            <div className="text-center text-xs">
              {resendActive ? (
                <button
                  type="button"
                  onClick={handleResend}
                  className="font-semibold text-primary hover:underline cursor-pointer"
                >
                  Resend verification code
                </button>
              ) : (
                <p className="text-text-secondary">
                  Resend code in <strong className="text-on-surface">{countdown}s</strong>
                </p>
              )}
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={handleVerifyOtp}
                disabled={isVerifying || digits.join("").length < 6}
                className="w-full h-12 bg-primary hover:bg-primary-hover active:scale-[0.99] disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {isVerifying ? (
                  <>
                    <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Verifying Code...</span>
                  </>
                ) : (
                  <span>Verify Email & Activate</span>
                )}
              </button>

            </div>
          </div>
        )}

        {/* Step 3: Welcome Screen & Profile Completion Nudge */}
        {step === "welcome_onboarding" && (
          <div className="flex flex-col gap-6 text-center items-center animate-in zoom-in-95 duration-300">
            <div className="w-16 h-16 rounded-full bg-badge-green-subtle text-secondary flex items-center justify-center shadow-sm">
              <span className="material-symbols-outlined text-[36px]">verified</span>
            </div>

            <div className="flex flex-col gap-1">
              <h2 className="font-serif text-2xl font-semibold text-on-surface">
                Welcome to Staylane, {fullName || "Traveler"}!
              </h2>
              <p className="text-xs text-text-secondary max-w-xs">
                Your account is active. Complete your profile details to unlock instant booking vouchers and verified patron privileges.
              </p>
            </div>

            {/* Profile 60% Complete Progress Card */}
            <div className="w-full bg-surface-sand/70 p-5 rounded-2xl border border-border-muted/50 flex flex-col gap-3 text-left">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-on-surface">Profile 60% Complete</span>
                <span className="font-bold text-primary">3 steps left</span>
              </div>

              <div className="w-full h-2.5 bg-surface-card rounded-full overflow-hidden">
                <div className="h-full bg-primary rounded-full" style={{ width: "60%" }} />
              </div>

              <div className="space-y-2 pt-1 text-xs text-text-secondary">
                <div className="flex items-center gap-2 text-secondary">
                  <span className="material-symbols-outlined text-[16px]">check_circle</span>
                  <span>Email verified ({email || "registered"})</span>
                </div>
                <div className="flex items-center gap-2 text-on-surface font-medium">
                  <span className="material-symbols-outlined text-[16px] text-primary">radio_button_unchecked</span>
                  <span>Verify Indian mobile number for WhatsApp gate codes</span>
                </div>
                <div className="flex items-center gap-2 text-on-surface font-medium">
                  <span className="material-symbols-outlined text-[16px] text-primary">radio_button_unchecked</span>
                  <span>Upload government ID for Verified Trust Shield</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2 w-full">
              <Link
                href="/profile"
                className="w-full py-3.5 bg-primary hover:bg-primary-hover active:scale-[0.99] text-white font-semibold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
              >
                <span>Complete Profile & Verification</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </Link>

              <Link
                href="/hotels"
                className="w-full py-3 bg-surface-sand hover:bg-surface-container text-on-surface text-xs font-semibold rounded-xl transition-all"
              >
                Explore Curated Stays First
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function SignUpPage() {
  return <Suspense fallback={<div className="p-8 text-center">Loading account form…</div>}><SignUpContent /></Suspense>;
}

