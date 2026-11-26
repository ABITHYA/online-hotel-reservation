"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Footer from "@/components/layout/Footer";
import { useUser } from "@/context/UserContext";

export default function CheckoutPage() {
  const { profile } = useUser();

  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [postal, setPostal] = useState("");

  const [firstName, setFirstName] = useState(profile?.firstName || "Nusarat");
  const [lastName, setLastName] = useState(profile?.lastName || "Khan");
  const [email, setEmail] = useState(profile?.email || "nusarat.khan@example.com");
  const [phone, setPhone] = useState(profile?.phone?.replace(/^\+91\s*/, "") || "98765 43210");

  useEffect(() => {
    if (profile?.firstName) setFirstName(profile.firstName);
    if (profile?.lastName) setLastName(profile.lastName);
    if (profile?.email) setEmail(profile.email);
    if (profile?.phone) setPhone(profile.phone.replace(/^\+91\s*/, ""));
  }, [profile]);

  const [specialRequestsOpen, setSpecialRequestsOpen] = useState(false);
  const [specialNotes, setSpecialNotes] = useState("");
  const [whatsappCoord, setWhatsappCoord] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  const isVerified = profile?.verification?.status === "verified";

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  const handleCardFormat = (e) => {
    let val = e.target.value.replace(/\D/g, "");
    let formatted = "";
    for (let i = 0; i < val.length; i++) {
      if (i > 0 && i % 4 === 0) formatted += " ";
      formatted += val[i];
    }
    setCardNumber(formatted.substring(0, 19));
  };

  const handleExpiryFormat = (e) => {
    let val = e.target.value.replace(/\D/g, "");
    if (val.length >= 2) {
      setExpiry(val.substring(0, 2) + "/" + val.substring(2, 4));
    } else {
      setExpiry(val);
    }
  };

  const addTag = (tag) => {
    if (!specialNotes.includes(tag)) {
      setSpecialNotes((prev) => (prev ? `${prev}, ${tag}` : tag));
    }
  };

  const handleBooking = (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setIsConfirmed(true);
      showToast("Booking authorized! WhatsApp check-in pack dispatched.");
    }, 1500);
  };

  return (
    <div className="flex flex-col w-full min-h-screen">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-20 md:bottom-8 left-1/2 -translate-x-1/2 bg-on-surface text-surface-card px-5 py-3 rounded-full text-xs font-semibold shadow-2xl flex items-center gap-2 z-50 animate-in fade-in slide-in-from-bottom-4 duration-300">
          <span className="material-symbols-outlined text-secondary text-[20px]">check_circle</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Security Header */}
      <div className="max-w-4xl mx-auto w-full px-4 md:px-8 pt-4 pb-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Link
            href="/hotels/fateh-garh-palace"
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-surface-sand transition-colors text-text-secondary"
          >
            <span className="material-symbols-outlined text-[20px]">arrow_back</span>
          </Link>
          <h1 className="font-serif text-2xl font-semibold text-on-surface">Complete reservation</h1>
        </div>

        <div className="flex items-center gap-1.5 bg-surface-sand px-3 py-1 rounded-full text-secondary text-xs font-semibold">
          <span className="material-symbols-outlined text-[15px]" style={{ fontVariationSettings: "'FILL' 1" }}>
            lock
          </span>
          <span className="uppercase tracking-wider">256-bit SSL</span>
        </div>
      </div>

      {/* Main Flow Form */}
      <div className="max-w-4xl mx-auto w-full px-4 md:px-8 py-4 flex flex-col md:flex-row gap-8">
        {/* Left Column: Checkout Inputs */}
        <div className="flex-1 flex flex-col gap-6">
          {/* Verified Patron Banner if verified */}
          {isVerified && (
            <div className="p-3.5 bg-badge-green-subtle rounded-2xl flex items-center justify-between text-xs text-secondary border border-secondary/20">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">verified_user</span>
                <span>
                  Booking as <strong>{profile.firstName} {profile.lastName}</strong> (Verified Staylane Patron)
                </span>
              </div>
              <span className="text-[10px] bg-secondary text-white font-bold px-2 py-0.5 rounded-full">
                Zero Security Deposit
              </span>
            </div>
          )}

          {/* Express Pay Options (UPI + GPay) */}
          <div className="flex flex-col gap-2">
            <span className="text-[11px] uppercase tracking-wider font-semibold text-text-secondary">
              Instant 1-Click Pay
            </span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => showToast("Opening Indian UPI App (Google Pay / PhonePe)...")}
                className="h-12 bg-on-surface active:scale-[0.98] transition-transform text-white rounded-xl flex items-center justify-center gap-2 shadow-sm font-semibold text-xs cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">account_balance</span>
                <span>Pay with UPI</span>
              </button>

              <button
                type="button"
                onClick={() => showToast("Google Pay authenticating in INR...")}
                className="h-12 bg-surface-sand active:scale-[0.98] transition-transform text-on-surface rounded-xl flex items-center justify-center gap-2 shadow-sm font-semibold text-xs cursor-pointer border border-border-muted/50"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" fill="#4285F4" />
                  <path d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24Z" fill="#34A853" />
                  <path d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.17 0 9.96 0 12c0 2.04.45 3.83 1.25 5.42l4.03-3.15Z" fill="#FBBC05" />
                  <path d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98Z" fill="#EA4335" />
                </svg>
                <span>Google Pay</span>
              </button>
            </div>
          </div>

          {/* Divider */}
          <div className="relative py-1 flex items-center justify-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full h-[1px] bg-border-muted"></div>
            </div>
            <span className="relative bg-surface-base px-3 text-[11px] uppercase tracking-widest text-text-secondary font-semibold">
              or pay with RuPay / Credit Card
            </span>
          </div>

          {/* Payment Card Section */}
          <div className="bg-surface-card rounded-2xl p-5 md:p-6 shadow-sm border border-border-muted/50 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px]">credit_card</span>
                <h3 className="font-serif text-lg font-semibold text-on-surface">Payment method</h3>
              </div>
              <div className="flex items-center gap-1.5 text-secondary text-xs font-semibold">
                <span className="uppercase text-[10px] tracking-wider text-text-secondary">RBI Encrypted</span>
                <span className="material-symbols-outlined text-[16px]">verified_user</span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex flex-col gap-1">
                <label className="text-[11px] text-text-secondary uppercase tracking-wider font-semibold">
                  Card details (RuPay, Visa, MasterCard)
                </label>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={handleCardFormat}
                    maxLength={19}
                    placeholder="4242 •••• •••• 4242"
                    className="w-full bg-surface-sand/50 text-on-surface text-sm rounded-xl py-3 pl-3 pr-10 outline-none focus:bg-surface-card focus:ring-2 focus:ring-primary transition-all"
                  />
                  <span className="material-symbols-outlined absolute right-3 text-text-secondary text-[20px]">
                    lock
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] text-text-secondary uppercase tracking-wider font-semibold">
                    Expires
                  </label>
                  <input
                    type="text"
                    value={expiry}
                    onChange={handleExpiryFormat}
                    maxLength={5}
                    placeholder="MM/YY"
                    className="w-full bg-surface-sand/50 text-on-surface text-sm rounded-xl py-3 px-3 outline-none focus:bg-surface-card focus:ring-2 focus:ring-primary transition-all"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] text-text-secondary uppercase tracking-wider font-semibold">
                    CVV
                  </label>
                  <input
                    type="password"
                    value={cvc}
                    onChange={(e) => setCvc(e.target.value.substring(0, 4))}
                    maxLength={4}
                    placeholder="•••"
                    className="w-full bg-surface-sand/50 text-on-surface text-sm rounded-xl py-3 px-3 outline-none focus:bg-surface-card focus:ring-2 focus:ring-primary transition-all"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] text-text-secondary uppercase tracking-wider font-semibold">
                    PIN / Postal
                  </label>
                  <input
                    type="text"
                    value={postal}
                    onChange={(e) => setPostal(e.target.value)}
                    placeholder="302006"
                    className="w-full bg-surface-sand/50 text-on-surface text-sm rounded-xl py-3 px-3 outline-none focus:bg-surface-card focus:ring-2 focus:ring-primary transition-all"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Guest Information Section (Auto-filled from User Profile!) */}
          <div className="bg-surface-card rounded-2xl p-5 md:p-6 shadow-sm border border-border-muted/50 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px]">person</span>
                <h3 className="font-serif text-lg font-semibold text-on-surface">Guest details</h3>
              </div>

              <Link href="/profile" className="text-xs text-primary font-semibold hover:underline">
                Update in Profile →
              </Link>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] text-text-secondary uppercase tracking-wider font-semibold">
                    First name
                  </label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full bg-surface-sand/50 text-on-surface text-sm rounded-xl py-2.5 px-3 outline-none focus:bg-surface-card focus:ring-2 focus:ring-primary transition-all"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] text-text-secondary uppercase tracking-wider font-semibold">
                    Last name
                  </label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full bg-surface-sand/50 text-on-surface text-sm rounded-xl py-2.5 px-3 outline-none focus:bg-surface-card focus:ring-2 focus:ring-primary transition-all"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] text-text-secondary uppercase tracking-wider font-semibold">
                  Email address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-surface-sand/50 text-on-surface text-sm rounded-xl py-2.5 px-3 outline-none focus:bg-surface-card focus:ring-2 focus:ring-primary transition-all"
                />
                <span className="text-[11px] text-text-secondary flex items-center gap-1 mt-0.5">
                  <span className="material-symbols-outlined text-[13px] text-primary">key</span>
                  Digital door codes & tax invoice dispatched here
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] text-text-secondary uppercase tracking-wider font-semibold">
                  Mobile phone
                </label>
                <div className="flex gap-2">
                  <span className="bg-surface-sand text-on-surface text-xs font-semibold px-3 py-2.5 rounded-xl flex items-center shrink-0">
                    🇮🇳 +91
                  </span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-surface-sand/50 text-on-surface text-sm rounded-xl py-2.5 px-3 outline-none focus:bg-surface-card focus:ring-2 focus:ring-primary transition-all"
                  />
                </div>
              </div>

              {/* Special Requests Accordion */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setSpecialRequestsOpen(!specialRequestsOpen)}
                  className="w-full py-2.5 px-3 bg-surface-sand/40 hover:bg-surface-sand/70 rounded-xl flex items-center justify-between text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-text-secondary text-[18px]">room_service</span>
                    <span className="text-xs font-medium text-on-surface">Arrival & dietary requests (optional)</span>
                  </div>
                  <span
                    className={`material-symbols-outlined text-text-secondary text-[18px] transition-transform ${
                      specialRequestsOpen ? "rotate-180" : ""
                    }`}
                  >
                    expand_more
                  </span>
                </button>

                {specialRequestsOpen && (
                  <div className="pt-3 flex flex-col gap-2">
                    <textarea
                      value={specialNotes}
                      onChange={(e) => setSpecialNotes(e.target.value)}
                      placeholder="e.g. Vegetarian breakfast, upper jharokha suite, quiet floor"
                      rows={2}
                      className="w-full bg-surface-sand/50 text-on-surface text-xs rounded-xl p-3 outline-none focus:bg-surface-card focus:ring-2 focus:ring-primary transition-all"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {["Pure Vegetarian", "Quiet room", "Late arrival (~8 PM)", "Ground floor"].map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => addTag(t)}
                          className="text-[11px] bg-surface-sand hover:bg-surface-variant text-text-secondary px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                        >
                          + {t}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Assurance & WhatsApp Coordination */}
          <div className="bg-badge-amber-subtle/50 rounded-2xl p-5 border border-border-muted/40 flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-badge-amber-subtle flex items-center justify-center shrink-0 text-tertiary">
                <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                  shield
                </span>
              </div>
              <div>
                <span className="text-sm font-semibold text-on-surface">Hold with zero upfront risk</span>
                <p className="text-xs text-text-secondary mt-0.5">
                  Your card is authorized now, but <strong className="text-on-surface">won't be charged until 48 hrs before check-in</strong>.
                </p>
              </div>
            </div>

            <label className="flex items-center justify-between bg-surface-card p-3 rounded-xl cursor-pointer shadow-sm select-none border border-border-muted/50">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-secondary-fixed flex items-center justify-center text-secondary shrink-0">
                  <span className="material-symbols-outlined text-[18px]">chat</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-semibold text-on-surface">Host WhatsApp coordination</span>
                  <span className="text-[11px] text-text-secondary">Instant check-in updates & gate entry</span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={whatsappCoord}
                onChange={() => setWhatsappCoord(!whatsappCoord)}
                className="accent-primary w-4 h-4 cursor-pointer"
              />
            </label>
          </div>

          {/* Final Submit Button */}
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={handleBooking}
              disabled={isSubmitting || isConfirmed}
              className={`w-full h-14 rounded-2xl font-semibold text-sm shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer ${
                isConfirmed
                  ? "bg-secondary text-white"
                  : "bg-primary hover:bg-primary-hover active:scale-[0.99] text-white"
              }`}
            >
              {isSubmitting ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white inline-block" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>Authorizing Reservation in INR...</span>
                </>
              ) : isConfirmed ? (
                <>
                  <span className="material-symbols-outlined text-[22px]">check</span>
                  <span>Reserved & Confirmed!</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[20px]">lock</span>
                  <span>Authorize & Book · ₹50,400</span>
                </>
              )}
            </button>

            <div className="flex flex-col items-center text-center gap-1">
              <p className="text-[11px] text-text-secondary">
                By selecting Authorize & Book, you agree to the heritage property's house rules & cancellation policy.
              </p>
              <div className="flex items-center gap-1.5 text-secondary text-[11px] font-medium">
                <span className="material-symbols-outlined text-[15px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                  security
                </span>
                <span>100% Staylane arrival guarantee backed by Escrow</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Reservation & Price Summary Card in Indian Rupees */}
        <div className="w-full md:w-80 lg:w-96 shrink-0 flex flex-col gap-4">
          <div className="bg-surface-card rounded-2xl p-5 shadow-sm border border-border-muted/50 flex flex-col gap-4">
            <div className="flex gap-3 items-start">
              <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 bg-surface-sand shadow-inner">
                <img
                  src="https://images.unsplash.com/photo-1596178065887-1198b6148b2b?w=600&auto=format&fit=crop&q=80"
                  alt="Fateh Garh Palace"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="flex flex-col min-w-0 justify-center">
                <div className="flex items-center gap-1 text-primary mb-0.5">
                  <span className="material-symbols-outlined text-[14px]">castle</span>
                  <span className="text-[10px] font-bold uppercase tracking-wider">Heritage Sanctuary</span>
                </div>
                <h2 className="font-serif text-base font-semibold text-on-surface truncate">Fateh Garh Heritage Palace</h2>
                <p className="text-xs text-text-secondary truncate mt-0.5">Heritage Renaissance Suite · 3 nights</p>
              </div>
            </div>

            {/* Schedule & Assurance */}
            <div className="flex flex-col gap-2 pt-1 border-t border-border-muted/40">
              <div className="flex items-center gap-2 bg-surface-sand/80 px-3 py-2 rounded-xl text-on-surface text-xs">
                <span className="material-symbols-outlined text-[16px] text-text-secondary">calendar_today</span>
                <span>Nov 24, 2026 → Nov 27, 2026 (3 nights)</span>
              </div>
              <div className="flex items-center gap-1.5 bg-badge-green-subtle px-3 py-1.5 rounded-xl text-secondary text-xs font-semibold">
                <span className="material-symbols-outlined text-[15px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                  verified
                </span>
                <span>Free cancellation up to 48h prior</span>
              </div>
            </div>

            {/* Transparent Price Breakdown */}
            <div className="flex flex-col gap-3 pt-3 border-t border-border-muted/40">
              <div className="flex items-center justify-between pb-1">
                <h3 className="font-serif text-base font-semibold text-on-surface">Price summary</h3>
                <span className="text-[10px] font-bold uppercase bg-badge-amber-subtle text-tertiary px-2 py-0.5 rounded-full">
                  Guaranteed Rate
                </span>
              </div>

              <div className="flex flex-col gap-2 text-xs text-text-secondary">
                <div className="flex justify-between items-center">
                  <span>₹16,800 × 3 nights</span>
                  <span className="font-medium text-on-surface">₹50,400.00</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="underline decoration-dotted underline-offset-2">State & Central GST (18%)</span>
                  <span className="text-on-surface">Included</span>
                </div>
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-1">
                    <span>Staylane Concierge fee</span>
                    <span className="bg-secondary-fixed text-on-secondary-fixed text-[9px] font-bold px-1.5 py-0.2 rounded">
                      PATRON
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="line-through text-outline">₹1,500.00</span>
                    <span className="text-secondary font-semibold">₹0.00</span>
                  </div>
                </div>
              </div>

              <div className="mt-2 pt-3 bg-surface-sand/60 -mx-5 -mb-5 p-5 rounded-b-2xl flex flex-col gap-1">
                <div className="flex justify-between items-baseline">
                  <span className="text-sm font-semibold text-on-surface">Total due now</span>
                  <span className="font-serif text-2xl font-bold text-primary tracking-tight">₹50,400.00</span>
                </div>
                <p className="text-[11px] text-secondary flex items-center gap-1 mt-0.5 font-medium">
                  <span className="material-symbols-outlined text-[13px]">check_circle</span>
                  All taxes & heritage levies included upfront
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
