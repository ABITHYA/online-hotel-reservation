"use client";

import { useState } from "react";

export default function LoyaltyAndNotificationsSection({ loyalty, onShowToast }) {
  const points = Number.isFinite(loyalty?.points) ? loyalty.points : null;
  const target = Number.isFinite(loyalty?.nextTierTarget) ? loyalty.nextTierTarget : null;
  const progress = Number.isFinite(loyalty?.progressPercentage)
    ? Math.max(0, Math.min(100, loyalty.progressPercentage))
    : null;
  const [notifications, setNotifications] = useState({
    bookingAlerts: { email: true, sms: true, whatsapp: true },
    flashDeals: { email: true, sms: false, whatsapp: true },
    priceDrops: { email: true, sms: false, whatsapp: false },
  });

  const toggleNotif = (category, channel) => {
    setNotifications((prev) => ({
      ...prev,
      [category]: {
        ...prev[category],
        [channel]: !prev[category][channel],
      },
    }));
    if (onShowToast) onShowToast("Notification preference updated.");
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Show loyalty only when a real backend model supplies a balance. */}
      {points !== null && <div className="bg-surface-card rounded-3xl p-6 md:p-8 shadow-sm border border-border-muted/60 flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-badge-amber-subtle text-tertiary flex items-center justify-center shadow-sm">
              <span className="material-symbols-outlined text-[26px]">workspace_premium</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-serif text-xl font-semibold text-on-surface">Staylane Heritage Club</h3>
                {loyalty?.tier && <span className="bg-badge-amber-subtle text-tertiary font-bold text-xs px-2.5 py-0.5 rounded-full">{loyalty.tier}</span>}
              </div>
              <p className="text-xs text-text-secondary mt-0.5">
                Your current rewards balance.
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <span className="font-serif text-3xl font-bold text-primary">
              {points.toLocaleString("en-IN")}
            </span>
            <span className="text-xs text-text-secondary block">Available Staylane Points</span>
          </div>
        </div>

        {/* Tier Progress Bar */}
        {target !== null && target > points && <div className="space-y-2 bg-surface-sand/50 p-4 rounded-2xl border border-border-muted/40">
          <div className="flex justify-between items-center text-xs">
            <span className="font-semibold text-on-surface">Current: {loyalty?.tier}</span>
            {loyalty?.nextTier && <span className="text-text-secondary font-medium">Next tier: <strong>{loyalty.nextTier}</strong> ({target.toLocaleString("en-IN")} pts)</span>}
          </div>

          <div className="w-full h-3 bg-surface-sand rounded-full overflow-hidden relative">
            <div
              className="h-full bg-primary rounded-full transition-all duration-500"
              style={{ width: `${progress ?? Math.min(100, (points / target) * 100)}%` }}
            />
          </div>

          <p className="text-[11px] text-text-secondary">
            {(target - points).toLocaleString("en-IN")} points to the next tier.
          </p>
        </div>}

        {/* Benefits List */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          {loyalty?.benefits?.map((benefit, i) => (
            <div key={i} className="p-3.5 bg-surface-sand/40 rounded-2xl flex items-start gap-2.5 text-xs">
              <span className="material-symbols-outlined text-secondary text-[18px] shrink-0">check_circle</span>
              <span className="text-on-surface leading-snug">{benefit}</span>
            </div>
          ))}
        </div>
      </div>}

      {/* Notification Preferences */}
      <div className="bg-surface-card rounded-3xl p-6 md:p-8 shadow-sm border border-border-muted/60 flex flex-col gap-6">
        <div>
          <h3 className="font-serif text-xl font-semibold text-on-surface">Communication & Alerts</h3>
          <p className="text-xs text-text-secondary mt-0.5">
            Choose exactly how you want to be notified across WhatsApp, SMS, and Email.
          </p>
        </div>

        <div className="space-y-4">
          {/* Row 1: Bookings & Door Codes */}
          <div className="p-4 bg-surface-sand/40 rounded-2xl border border-border-muted/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
            <div>
              <p className="font-semibold text-on-surface">Booking Vouchers & Door Codes</p>
              <p className="text-[11px] text-text-secondary mt-0.5">
                Check-in instructions, keyless access codes, and instant reservation changes.
              </p>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifications.bookingAlerts.whatsapp}
                  onChange={() => toggleNotif("bookingAlerts", "whatsapp")}
                  className="accent-primary w-4 h-4 cursor-pointer"
                />
                <span className="font-medium text-text-secondary">WhatsApp</span>
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifications.bookingAlerts.sms}
                  onChange={() => toggleNotif("bookingAlerts", "sms")}
                  className="accent-primary w-4 h-4 cursor-pointer"
                />
                <span className="font-medium text-text-secondary">SMS</span>
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifications.bookingAlerts.email}
                  onChange={() => toggleNotif("bookingAlerts", "email")}
                  className="accent-primary w-4 h-4 cursor-pointer"
                />
                <span className="font-medium text-text-secondary">Email</span>
              </label>
            </div>
          </div>

          {/* Row 2: Indian Flash Deals & Curations */}
          <div className="p-4 bg-surface-sand/40 rounded-2xl border border-border-muted/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
            <div>
              <p className="font-semibold text-on-surface">Exclusive Indian Stays & Flash Tariffs</p>
              <p className="text-[11px] text-text-secondary mt-0.5">
                Member-only early access to seasonal haveli rates in Rajasthan & coastal Goa villas.
              </p>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifications.flashDeals.whatsapp}
                  onChange={() => toggleNotif("flashDeals", "whatsapp")}
                  className="accent-primary w-4 h-4 cursor-pointer"
                />
                <span className="font-medium text-text-secondary">WhatsApp</span>
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifications.flashDeals.email}
                  onChange={() => toggleNotif("flashDeals", "email")}
                  className="accent-primary w-4 h-4 cursor-pointer"
                />
                <span className="font-medium text-text-secondary">Email</span>
              </label>
            </div>
          </div>

          {/* Row 3: Price Drops */}
          <div className="p-4 bg-surface-sand/40 rounded-2xl border border-border-muted/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
            <div>
              <p className="font-semibold text-on-surface">Saved Wishlist Price Drops</p>
              <p className="text-[11px] text-text-secondary mt-0.5">
                Alerts when suites in your wishlist drop by 15% or more.
              </p>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifications.priceDrops.email}
                  onChange={() => toggleNotif("priceDrops", "email")}
                  className="accent-primary w-4 h-4 cursor-pointer"
                />
                <span className="font-medium text-text-secondary">Email</span>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
