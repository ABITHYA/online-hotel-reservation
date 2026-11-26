"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function SignUpPage() {
  const router = useRouter();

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

  const handleSignUpSubmit = (e) => {
    e.preventDefault();
    if (!email || !password) return;
    setStep("verify_email");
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

  const handleVerifyOtp = () => {
    const fullCode = digits.join("");
    if (fullCode.length < 6) {
      setErrorMsg("Please enter all 6 digits.");
      return;
    }

    setIsVerifying(true);
    setTimeout(() => {
      setIsVerifying(false);
      setStep("welcome_onboarding");
    }, 1000);
  };

  const handleResend = () => {
    setCountdown(30);
    setResendActive(false);
    setDigits(["", "", "", "", "", ""]);
    inputsRef.current[0]?.focus();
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
              <h2 className="font-serif text-2xl font-semibold text-on-surface">Create your account</h2>
              <p className="text-xs text-text-secondary mt-1">
                Unlock honest rates in Indian Rupees (₹) with verified host communication.
              </p>
            </div>

            {/* Social Logins */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setEmail("demo.user@gmail.com");
                  setStep("verify_email");
                }}
                className="h-11 bg-surface-sand hover:bg-surface-container active:scale-[0.98] transition-all rounded-xl border border-border-muted/50 flex items-center justify-center gap-2 text-xs font-semibold text-on-surface cursor-pointer"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" fill="#4285F4" />
                  <path d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24Z" fill="#34A853" />
                  <path d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.17 0 9.96 0 12c0 2.04.45 3.83 1.25 5.42l4.03-3.15Z" fill="#FBBC05" />
                  <path d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98Z" fill="#EA4335" />
                </svg>
                <span>Google</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setEmail("demo.apple@icloud.com");
                  setStep("verify_email");
                }}
                className="h-11 bg-on-surface hover:bg-black active:scale-[0.98] transition-all rounded-xl text-white flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer shadow-sm"
              >
                <svg className="w-4 h-4 fill-current mb-0.5" viewBox="0 0 170 170">
                  <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.16-1.9-14.42-6.08-3.69-3.08-7.74-7.92-12.15-14.5-5.99-9.13-10.74-19.65-14.25-31.57-3.51-11.92-5.27-23.07-5.27-33.46 0-14.63 3.66-26.68 10.99-36.14 7.33-9.46 16.48-14.28 27.46-14.47 5.09 0 10.63 1.34 16.62 4.01 5.99 2.67 9.87 4.07 11.64 4.2 1.48-.2 5.56-1.67 12.24-4.41 6.69-2.73 12.5-3.9 17.45-3.5 12.87.97 22.84 5.75 29.9 14.34-11.45 6.94-17.06 16.38-16.85 28.32.22 9.38 3.79 17.26 10.7 23.63 6.91 6.37 15.15 10.13 24.71 11.29-2.01 6.13-4.59 12.35-7.74 18.66zM119.22 33.15c0-7.39 2.68-14.29 8.04-20.7 5.36-6.41 12.01-10.78 19.95-13.12.85 7.4-1.85 14.34-8.1 20.82-6.25 6.48-13.23 10.82-19.89 13z" />
                </svg>
                <span>Apple</span>
              </button>
            </div>

            <div className="relative flex items-center justify-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full h-[1px] bg-border-muted"></div>
              </div>
              <span className="relative bg-surface-card px-3 text-[11px] uppercase tracking-wider text-text-secondary font-semibold">
                or with email
              </span>
            </div>

            {/* Email & Password Form */}
            <form onSubmit={handleSignUpSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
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
              </div>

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
                <span>Continue to Email Verification</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </button>
            </form>

            <div className="text-center text-xs text-text-secondary">
              Already have an account?{" "}
              <Link href="/profile" className="text-primary font-semibold hover:underline">
                Sign in to Profile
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
                We sent a 6-digit code to <strong className="text-on-surface font-semibold">{email}</strong>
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

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => setStep("welcome_onboarding")}
                  className="text-xs text-text-secondary hover:text-on-surface underline cursor-pointer"
                >
                  Skip for now
                </button>
                <p className="text-[10px] text-text-secondary/80 mt-1 max-w-xs mx-auto">
                  Skipping prevents booking confirmations, WhatsApp concierge alerts, and cancellation refunds from reaching you.
                </p>
              </div>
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

