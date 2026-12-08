"use client";

import { useState } from "react";

const COUNTRY_CODES = [
  { code: "+91", country: "India", flag: "🇮🇳" },
  { code: "+1", country: "United States", flag: "🇺🇸" },
  { code: "+44", country: "United Kingdom", flag: "🇬🇧" },
  { code: "+971", country: "United Arab Emirates", flag: "🇦🇪" },
  { code: "+65", country: "Singapore", flag: "🇸🇬" },
  { code: "+61", country: "Australia", flag: "🇦🇺" },
];

export default function PhoneVerificationModal({
  isOpen,
  initialPhone = "9876543210",
  onClose,
  onProceedToOtp,
}) {
  const [selectedCode, setSelectedCode] = useState("+91");
  const [phoneNumber, setPhoneNumber] = useState(initialPhone.replace(/^\+91\s*/, ""));
  const [errorMsg, setErrorMsg] = useState("");

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanNumber = phoneNumber.replace(/\D/g, "");
    if (cleanNumber.length < 10) {
      setErrorMsg("Please enter a valid 10-digit mobile number.");
      return;
    }

    const fullPhone = `${selectedCode} ${cleanNumber}`;
    onProceedToOtp(fullPhone);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="w-full max-w-md bg-surface-card rounded-3xl shadow-2xl p-6 sm:p-8 flex flex-col gap-6 relative border border-border-muted/60"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          type="button"
          className="absolute top-5 right-5 w-8 h-8 rounded-full flex items-center justify-center text-text-secondary hover:text-on-surface hover:bg-surface-sand transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>

        <div className="flex flex-col gap-2 text-center items-center">
          <div className="w-14 h-14 rounded-2xl bg-secondary-container text-on-secondary-container flex items-center justify-center shadow-inner">
            <span className="material-symbols-outlined text-[28px]">phone_iphone</span>
          </div>

          <h3 className="font-serif text-2xl font-semibold text-on-surface">
            Verify Mobile Number
          </h3>

          <p className="text-xs text-text-secondary max-w-xs leading-relaxed">
            We will send a 6-digit WhatsApp or SMS verification code to verify your profile identity.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
              Mobile Phone
            </label>

            <div className="flex gap-2">
              {/* Country Picker */}
              <div className="relative">
                <select
                  value={selectedCode}
                  onChange={(e) => setSelectedCode(e.target.value)}
                  className="h-12 bg-surface-sand/80 text-on-surface font-semibold text-xs rounded-2xl px-3 pr-7 appearance-none outline-none focus:ring-2 focus:ring-primary border border-border-muted/50 cursor-pointer"
                >
                  {COUNTRY_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.flag} {c.code}
                    </option>
                  ))}
                </select>
                <span className="material-symbols-outlined absolute right-2 top-3.5 text-text-secondary text-[16px] pointer-events-none">
                  expand_more
                </span>
              </div>

              {/* Number Input */}
              <input
                type="tel"
                value={phoneNumber}
                onChange={(e) => {
                  setPhoneNumber(e.target.value.replace(/\D/g, "").slice(0, 10));
                  setErrorMsg("");
                }}
                placeholder="98765 43210"
                className="flex-1 h-12 bg-surface-sand/50 text-on-surface font-medium text-sm rounded-2xl px-4 outline-none focus:bg-surface-card focus:ring-2 focus:ring-primary border border-border-muted/50 transition-all"
              />
            </div>

            {errorMsg && (
              <p className="text-xs text-red-600 flex items-center gap-1 mt-1">
                <span className="material-symbols-outlined text-[14px]">error</span>
                <span>{errorMsg}</span>
              </p>
            )}
          </div>

          <div className="p-3 bg-badge-green-subtle/70 rounded-2xl flex items-center gap-2.5 text-xs text-secondary">
            <span className="material-symbols-outlined text-[18px]">verified</span>
            <span className="text-[11px] leading-tight font-medium">
              We never share your mobile number. It is only used for check-in door codes & instant arrival coordination.
            </span>
          </div>

          <button
            type="submit"
            className="w-full py-3.5 bg-primary hover:bg-primary-hover active:scale-[0.99] text-white font-semibold text-sm rounded-2xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
          >
            <span>Send 6-Digit Code</span>
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </button>
        </form>
      </div>
    </div>
  );
}

