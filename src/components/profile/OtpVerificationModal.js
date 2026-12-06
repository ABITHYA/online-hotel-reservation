"use client";

import { useState, useEffect, useRef } from "react";

export default function OtpVerificationModal({
  isOpen,
  type = "email", // "email" | "phone"
  targetValue = "",
  onClose,
  onSuccess,
}) {
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [countdown, setCountdown] = useState(30);
  const [errorMsg, setErrorMsg] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [resendActive, setResendActive] = useState(false);
  const inputsRef = useRef([]);

  useEffect(() => {
    if (!isOpen) {
      // Reset hidden modal state when the parent closes it.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDigits(["", "", "", "", "", ""]);
      setErrorMsg("");
      setIsSuccess(false);
      setCountdown(30);
      setResendActive(false);
      return;
    }

    // Auto focus first input on open
    setTimeout(() => {
      inputsRef.current[0]?.focus();
    }, 150);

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
  }, [isOpen]);

  if (!isOpen) return null;

  const handleChange = (index, value) => {
    // Only accept numbers
    const cleanVal = value.replace(/\D/g, "");
    if (!cleanVal && value !== "") return;

    const newDigits = [...digits];
    newDigits[index] = cleanVal.slice(-1);
    setDigits(newDigits);
    setErrorMsg("");

    // Auto-advance
    if (cleanVal && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    const newDigits = [...digits];
    for (let i = 0; i < pasted.length; i++) {
      newDigits[i] = pasted[i];
    }
    setDigits(newDigits);
    if (pasted.length === 6) {
      inputsRef.current[5]?.focus();
    }
  };

  const handleVerify = () => {
    const fullOtp = digits.join("");
    if (fullOtp.length < 6) {
      setErrorMsg("Please enter all 6 digits of the verification code.");
      return;
    }

    setIsVerifying(true);
    setErrorMsg("");

    setTimeout(() => {
      setIsVerifying(false);
      // For demo, test with any 6-digit number or fail if 000000
      if (fullOtp === "000000") {
        setErrorMsg("Incorrect code. Please double-check or request a new code.");
      } else {
        setIsSuccess(true);
        setTimeout(() => {
          if (onSuccess) onSuccess();
          onClose();
        }, 1200);
      }
    }, 900);
  };

  const handleResend = () => {
    setCountdown(30);
    setResendActive(false);
    setErrorMsg("");
    setDigits(["", "", "", "", "", ""]);
    inputsRef.current[0]?.focus();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="w-full max-w-md bg-surface-card rounded-3xl shadow-2xl p-6 sm:p-8 flex flex-col gap-6 relative border border-border-muted/60"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          type="button"
          className="absolute top-5 right-5 w-8 h-8 rounded-full flex items-center justify-center text-text-secondary hover:text-on-surface hover:bg-surface-sand transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>

        {/* Modal Header */}
        <div className="flex flex-col gap-2 text-center items-center">
          <div className="w-14 h-14 rounded-2xl bg-primary-subtle text-primary flex items-center justify-center shadow-inner">
            <span className="material-symbols-outlined text-[28px]">
              {type === "email" ? "mark_email_read" : "sms"}
            </span>
          </div>

          <h3 className="font-serif text-2xl font-semibold text-on-surface">
            {type === "email" ? "Verify your email" : "Verify phone number"}
          </h3>

          <p className="text-xs text-text-secondary max-w-xs leading-relaxed">
            We sent a 6-digit confirmation code to{" "}
            <strong className="text-on-surface font-semibold">{targetValue}</strong>
          </p>
        </div>

        {/* OTP Input Boxes */}
        <div className="flex flex-col gap-3">
          <div className="flex justify-between gap-2 on-paste" onPaste={handlePaste}>
            {digits.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => (inputsRef.current[idx] = el)}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                disabled={isVerifying || isSuccess}
                className={`w-11 h-14 sm:w-12 sm:h-14 text-center font-serif text-2xl font-bold rounded-2xl outline-none transition-all ${
                  isSuccess
                    ? "bg-badge-green-subtle text-secondary border-2 border-secondary"
                    : errorMsg
                    ? "bg-red-50 text-red-600 border-2 border-red-400"
                    : digit
                    ? "bg-surface-card text-on-surface border-2 border-primary shadow-sm"
                    : "bg-surface-sand/70 text-on-surface border border-border-muted focus:border-primary focus:bg-surface-card"
                }`}
              />
            ))}
          </div>

          {/* Inline Error Message */}
          {errorMsg && (
            <div className="flex items-center gap-1.5 text-xs text-red-600 bg-red-50 p-2.5 rounded-xl">
              <span className="material-symbols-outlined text-[16px]">error</span>
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Success State Notification */}
          {isSuccess && (
            <div className="flex items-center justify-center gap-2 text-xs font-semibold text-secondary bg-badge-green-subtle p-3 rounded-xl animate-in zoom-in-95">
              <span className="material-symbols-outlined text-[18px]">verified</span>
              <span>Successfully verified! Updating your trust badge...</span>
            </div>
          )}
        </div>

        {/* Resend & Alternative Action */}
        <div className="flex flex-col items-center gap-3 text-xs">
          {resendActive ? (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleResend}
                className="font-semibold text-primary hover:underline cursor-pointer"
              >
                Resend code
              </button>
              {type === "phone" && (
                <>
                  <span className="text-text-secondary">·</span>
                  <button
                    type="button"
                    onClick={() => {
                      alert("Initiating verified automated audio call with OTP code...");
                    }}
                    className="text-text-secondary hover:text-on-surface cursor-pointer"
                  >
                    Verify via phone call
                  </button>
                </>
              )}
            </div>
          ) : (
            <p className="text-text-secondary">
              Resend code in <span className="font-semibold text-on-surface">{countdown}s</span>
            </p>
          )}

          <button
            type="button"
            onClick={onClose}
            className="text-text-secondary hover:text-primary transition-colors underline cursor-pointer"
          >
            Change {type === "email" ? "email address" : "phone number"}
          </button>
        </div>

        {/* Primary Action Button */}
        <div className="flex flex-col gap-2 pt-2 border-t border-border-muted/50">
          <button
            type="button"
            onClick={handleVerify}
            disabled={isVerifying || isSuccess || digits.join("").length < 6}
            className={`w-full py-3.5 rounded-2xl font-semibold text-sm transition-all flex items-center justify-center gap-2 shadow-sm ${
              isSuccess
                ? "bg-secondary text-white"
                : digits.join("").length === 6
                ? "bg-primary hover:bg-primary-hover active:scale-[0.99] text-white cursor-pointer"
                : "bg-surface-sand text-text-secondary cursor-not-allowed"
            }`}
          >
            {isVerifying ? (
              <>
                <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Verifying...</span>
              </>
            ) : isSuccess ? (
              <>
                <span className="material-symbols-outlined text-[18px]">done</span>
                <span>Verified!</span>
              </>
            ) : (
              <span>Confirm & Verify</span>
            )}
          </button>

          {/* Skip for now note */}
          <div className="text-center pt-1">
            <button
              type="button"
              onClick={onClose}
              className="text-[11px] text-text-secondary hover:text-on-surface underline"
            >
              Skip for now
            </button>
            <p className="text-[10px] text-text-secondary/80 mt-0.5">
              Note: Unverified accounts cannot receive instant booking vouchers or heritage concierge access.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

