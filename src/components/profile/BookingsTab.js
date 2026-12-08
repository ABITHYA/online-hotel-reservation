"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ProfileCard from "@/components/profile/ProfileCard";

// The signed-in customer's bookings from /api/bookings, grouped into tabs.

const CLOSED = new Set(["failed", "cancelled", "refunded", "expired"]);

const STATUS_LABELS = {
  confirmed: "Confirmed",
  pending_payment: "Awaiting payment",
  payment_verified: "Confirming with hotel",
  confirming: "Confirming with hotel",
  needs_review: "Under review",
  failed: "Not completed",
  cancelled: "Cancelled",
  refunded: "Refunded",
  expired: "Expired",
};

function todayText() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function tabFor(booking, today) {
  if (CLOSED.has(booking.bookingStatus)) return "cancelled";
  if (booking.checkOut && booking.checkOut < today) return "completed";
  return "upcoming";
}

function displayDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return "Date unavailable";
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date);
}

// Always two decimals (₹6,828.10), never ₹6,828.1
function displayAmount(amount, currency) {
  if (!Number.isFinite(amount)) return "—";
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: currency || "INR", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

function nightsBetween(checkIn, checkOut) {
  const nights = Math.round((Date.parse(`${checkOut}T00:00:00Z`) - Date.parse(`${checkIn}T00:00:00Z`)) / 86400000);
  return Number.isInteger(nights) && nights > 0 ? nights : null;
}

function badgeClass(booking, tab) {
  if (tab === "cancelled" || booking.bookingStatus === "needs_review") return "bg-red-50 text-red-600";
  if (booking.bookingStatus === "confirmed") return tab === "completed" ? "bg-surface-sand text-text-secondary" : "bg-badge-green-subtle text-secondary";
  return "bg-badge-amber-subtle text-amber-900";
}

const EMPTY_TEXT = {
  upcoming: ["No upcoming trips booked", "When you book a stay, it will appear here."],
  completed: ["No completed trips yet", "Stays you have finished will be listed here."],
  cancelled: ["No cancelled trips", "Cancelled or unfinished bookings will be listed here."],
};

export default function BookingsTab() {
  const [activeTab, setActiveTab] = useState("upcoming");
  const [state, setState] = useState({ status: "loading", bookings: [], error: "" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/bookings", { credentials: "same-origin", cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const payload = await response.json().catch(() => null);
        if (response.status === 401) return setState({ status: "signed_out", bookings: [], error: "" });
        if (!response.ok || payload?.success !== true) {
          throw new Error(payload?.error?.message || "We couldn't load your bookings.");
        }
        setState({ status: "ready", bookings: payload.data?.bookings || [], error: "" });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setState({ status: "error", bookings: [], error: error.message });
      });
    return () => controller.abort();
  }, [attempt]);

  if (state.status === "signed_out") return null;

  const today = todayText();
  const counts = { upcoming: 0, completed: 0, cancelled: 0 };
  for (const booking of state.bookings) counts[tabFor(booking, today)] += 1;
  const filtered = state.bookings.filter((booking) => tabFor(booking, today) === activeTab);

  const tabs = (
    <div className="flex w-full rounded-full border border-border-muted/70 bg-surface-sand/70 p-1 sm:inline-flex sm:w-auto" role="tablist" aria-label="Booking groups">
      {[
        { key: "upcoming", label: "Upcoming" },
        { key: "completed", label: "Completed" },
        { key: "cancelled", label: "Cancelled" },
      ].map((tab) => (
        <button
          key={tab.key}
          type="button"
          role="tab"
          aria-selected={activeTab === tab.key}
          onClick={() => setActiveTab(tab.key)}
          className={`flex-1 whitespace-nowrap rounded-full px-2 py-1.5 text-[11px] font-semibold transition sm:flex-none sm:px-4 sm:text-xs ${
            activeTab === tab.key ? "bg-surface-card text-on-surface shadow-sm" : "text-text-secondary hover:text-on-surface"
          }`}
        >
          {tab.label}
          {state.status === "ready" && counts[tab.key] > 0 && (
            <span className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] ${activeTab === tab.key ? "bg-primary-subtle text-primary" : "bg-border-muted/60"}`}>{counts[tab.key]}</span>
          )}
        </button>
      ))}
    </div>
  );

  return (
    <ProfileCard
      id="bookings"
      eyebrow="Your trips"
      title="Bookings"
      description="Booking references, stay dates and what you paid."
      action={tabs}
    >
      {state.status === "loading" && (
        <div className="space-y-3" role="status" aria-label="Loading your bookings">
          {[0, 1].map((n) => <div key={n} className="h-28 animate-pulse rounded-2xl bg-surface-sand/70" />)}
        </div>
      )}

      {state.status === "error" && (
        <div role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-800">
          <p>{state.error}</p>
          <button
            type="button"
            onClick={() => { setState({ status: "loading", bookings: [], error: "" }); setAttempt((n) => n + 1); }}
            className="mt-2 font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {state.status === "ready" && (filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border-muted bg-surface-sand/30 px-6 py-12 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-surface-card text-tertiary shadow-sm">
            <span className="material-symbols-outlined text-[26px]" aria-hidden="true">luggage</span>
          </span>
          <h3 className="font-serif text-lg font-semibold text-on-surface">{EMPTY_TEXT[activeTab][0]}</h3>
          <p className="max-w-sm text-sm leading-6 text-text-secondary">{EMPTY_TEXT[activeTab][1]}</p>
          <Link href="/hotels" className="mt-2 inline-flex min-h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold text-white transition hover:bg-primary-hover">
            Find a stay
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {filtered.map((booking) => {
            const nights = nightsBetween(booking.checkIn, booking.checkOut);
            return (
              <li key={booking.id} className="rounded-2xl border border-border-muted/70 bg-white p-5 transition hover:border-primary/25 hover:shadow-[0_12px_28px_-22px_rgba(37,40,36,0.5)] sm:p-6">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex min-w-0 gap-4">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-subtle text-primary" aria-hidden="true">
                      <span className="material-symbols-outlined text-[24px]">hotel</span>
                    </span>
                    <div className="min-w-0">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badgeClass(booking, activeTab)}`}>
                        {STATUS_LABELS[booking.bookingStatus] || booking.bookingStatus}
                      </span>
                      <h3 className="mt-2 font-serif text-lg font-semibold leading-snug text-on-surface">
                        {booking.hotelName || "Hotel details unavailable"}
                      </h3>
                      {booking.roomName && <p className="mt-0.5 text-sm text-text-secondary">{booking.roomName}</p>}
                    </div>
                  </div>
                  <div className="shrink-0 sm:text-right">
                    <p className="text-xl font-semibold tabular-nums tracking-tight text-on-surface">
                      {displayAmount(booking.amount, booking.currency)}
                    </p>
                    <p className="text-xs text-text-secondary">
                      {booking.paymentStatus === "paid" ? "Paid · taxes & fees included" : "Taxes & fees included"}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-col gap-4 border-t border-border-muted/60 pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <dl className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                    <div className="flex items-center gap-2">
                      <dt className="sr-only">Dates</dt>
                      <span className="material-symbols-outlined text-[18px] text-tertiary" aria-hidden="true">calendar_month</span>
                      <dd className="text-on-surface">
                        {displayDate(booking.checkIn)} – {displayDate(booking.checkOut)}
                        {nights ? <span className="text-text-secondary"> · {nights} {nights === 1 ? "night" : "nights"}</span> : null}
                      </dd>
                    </div>
                    {booking.guestSummary && (
                      <div className="flex items-center gap-2">
                        <dt className="sr-only">Guests</dt>
                        <span className="material-symbols-outlined text-[18px] text-tertiary" aria-hidden="true">group</span>
                        <dd className="text-on-surface">{booking.guestSummary}</dd>
                      </div>
                    )}
                  </dl>
                  <Link
                    href={`/booking-confirmation?reference=${encodeURIComponent(booking.reference)}`}
                    className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1 rounded-full border border-border-muted px-4 text-sm font-semibold text-on-surface transition hover:border-primary hover:text-primary"
                  >
                    View details
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
                  </Link>
                </div>
                <p className="mt-3 break-all text-[11px] text-text-secondary">Ref: {booking.reference}</p>
              </li>
            );
          })}
        </ul>
      ))}
    </ProfileCard>
  );
}
