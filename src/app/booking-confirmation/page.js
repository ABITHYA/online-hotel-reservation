"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

// Shown after checkout verifies a payment. The booking is loaded from the
// signed-in customer's own booking history, so a reference in the URL only
// reveals a booking to the account that owns it.

function displayDate(value) {
  if (!value) return "Date unavailable";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return date.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

function displayAmount(amount, currency) {
  if (!Number.isFinite(amount)) return "Amount unavailable";
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: currency || "INR", maximumFractionDigits: 2 }).format(amount);
}

function nightsBetween(checkIn, checkOut) {
  const nights = Math.round((Date.parse(`${checkOut}T00:00:00Z`) - Date.parse(`${checkIn}T00:00:00Z`)) / 86400000);
  return Number.isInteger(nights) && nights > 0 ? nights : null;
}

const HEADINGS = {
  confirmed: {
    icon: "check_circle",
    tone: "text-secondary",
    title: "Booking confirmed",
    text: "Your stay is booked and paid. Keep your booking reference handy for check-in.",
  },
  needs_review: {
    icon: "schedule",
    tone: "text-amber-700",
    title: "Payment received – booking under review",
    text: "Your payment went through, but the hotel's confirmation needs a manual check. We'll update your booking; please don't pay again.",
  },
  unpaid: {
    icon: "payments",
    tone: "text-text-secondary",
    title: "Payment not completed",
    text: "This booking hasn't been paid, so it isn't reserved. You can start a new search to book again.",
  },
  failed: {
    icon: "error",
    tone: "text-red-700",
    title: "Booking not completed",
    text: "This booking didn't go through. If you were charged, contact support with your booking reference.",
  },
  pending: {
    icon: "hourglass_top",
    tone: "text-amber-700",
    title: "Payment received – confirming with the hotel",
    text: "Your payment went through and we're waiting for the hotel to confirm. This usually takes a moment; please don't pay again.",
  },
};

function headingFor(booking) {
  const status = booking.bookingStatus;
  if (status === "confirmed") return HEADINGS.confirmed;
  if (status === "needs_review") return HEADINGS.needs_review;
  if (["failed", "cancelled", "refunded", "expired"].includes(status)) return HEADINGS.failed;
  if (status === "pending_payment" || booking.paymentStatus !== "paid") return HEADINGS.unpaid;
  return HEADINGS.pending;
}

function Confirmation() {
  const searchParams = useSearchParams();
  const reference = searchParams.get("reference") || "";
  const confirmationCode = searchParams.get("code") || "";
  const [loaded, setState] = useState({ status: "loading", booking: null, error: "" });
  // Without a reference there is nothing to load.
  const state = reference ? loaded : { status: "missing", booking: null, error: "" };

  useEffect(() => {
    if (!reference) return;
    const controller = new AbortController();
    fetch("/api/bookings", { credentials: "same-origin", cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const payload = await response.json().catch(() => null);
        if (response.status === 401) return setState({ status: "signed_out", booking: null, error: "" });
        if (!response.ok || payload?.success !== true) {
          throw new Error(payload?.error?.message || "We couldn't load your booking.");
        }
        const booking = (payload.data?.bookings || []).find((item) => item.reference === reference);
        setState(booking ? { status: "ready", booking, error: "" } : { status: "missing", booking: null, error: "" });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setState({ status: "error", booking: null, error: error.message });
      });
    return () => controller.abort();
  }, [reference]);

  if (state.status === "loading") {
    return <p role="status" className="rounded-xl border border-border-muted bg-surface-card p-5 text-sm text-text-secondary">Loading your booking…</p>;
  }

  if (state.status === "signed_out") {
    const next = `/booking-confirmation?reference=${encodeURIComponent(reference)}`;
    return (
      <section className="rounded-2xl border border-border-muted bg-surface-card p-6">
        <h1 className="font-serif text-2xl font-semibold text-on-surface">Sign in to see your booking</h1>
        <p className="mt-2 text-sm text-text-secondary">Booking details are only shown to the account that made the booking.</p>
        <Link href={`/login?next=${encodeURIComponent(next)}`} className="mt-5 inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-hover">Sign in</Link>
      </section>
    );
  }

  if (state.status !== "ready") {
    return (
      <section className="rounded-2xl border border-border-muted bg-surface-card p-6" role="alert">
        <h1 className="font-serif text-2xl font-semibold text-on-surface">We couldn&apos;t find this booking</h1>
        <p className="mt-2 text-sm text-text-secondary">
          {state.error || "If you've just paid, your booking will appear in your bookings shortly. Please don't pay again."}
        </p>
        {reference && <p className="mt-2 text-sm text-text-secondary">Reference: <span className="font-semibold text-on-surface">{reference}</span></p>}
        <Link href="/dashboard" className="mt-5 inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-hover">Go to my bookings</Link>
      </section>
    );
  }

  const booking = state.booking;
  const heading = headingFor(booking);
  const nights = nightsBetween(booking.checkIn, booking.checkOut);

  return (
    <>
      <section className="rounded-3xl border border-border-muted bg-surface-card p-6 text-center shadow-sm md:p-10">
        <span className={`material-symbols-outlined text-6xl ${heading.tone}`} aria-hidden="true">{heading.icon}</span>
        <h1 className="mt-3 font-serif text-3xl font-semibold text-on-surface md:text-4xl">{heading.title}</h1>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-text-secondary">{heading.text}</p>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-text-secondary">Booking reference</p>
        <p className="mt-1 break-all font-semibold text-on-surface">{booking.reference}</p>
        {confirmationCode && (
          <>
            <p className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-text-secondary">Hotel confirmation code</p>
            <p className="mt-1 font-semibold text-on-surface">{confirmationCode}</p>
          </>
        )}
      </section>

      <section className="mt-6 rounded-2xl border border-border-muted bg-surface-card p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-text-secondary">Your stay</p>
        <h2 className="mt-1 font-serif text-2xl font-semibold text-on-surface">{booking.hotelName}</h2>
        {booking.roomName && <p className="mt-1 text-sm text-text-secondary">{booking.roomName}</p>}

        <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-text-secondary">Check-in</dt>
            <dd className="mt-1 font-semibold text-on-surface">{displayDate(booking.checkIn)}</dd>
          </div>
          <div>
            <dt className="text-text-secondary">Check-out</dt>
            <dd className="mt-1 font-semibold text-on-surface">{displayDate(booking.checkOut)}</dd>
          </div>
          <div>
            <dt className="text-text-secondary">Guests</dt>
            <dd className="mt-1 font-semibold text-on-surface">
              {booking.guestSummary}
              {booking.rooms > 0 && ` · ${booking.rooms} ${booking.rooms === 1 ? "room" : "rooms"}`}
              {nights && ` · ${nights} ${nights === 1 ? "night" : "nights"}`}
            </dd>
          </div>
          {booking.primaryGuests?.length > 0 && (
            <div>
              <dt className="text-text-secondary">Primary guest</dt>
              <dd className="mt-1 font-semibold text-on-surface">{booking.primaryGuests.join(", ")}</dd>
            </div>
          )}
        </dl>

        <div className="mt-6 flex items-center justify-between border-t border-border-muted pt-4">
          <span className="text-sm text-text-secondary">{booking.paymentStatus === "paid" ? "Amount paid" : "Amount"}</span>
          <span className="font-serif text-xl font-semibold text-on-surface">{displayAmount(booking.amount, booking.currency)}</span>
        </div>
      </section>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link href="/dashboard" className="inline-flex min-h-12 items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-white hover:bg-primary-hover">View my bookings</Link>
        <Link href="/" className="inline-flex min-h-12 items-center justify-center rounded-full border border-border-muted px-6 text-sm font-semibold text-on-surface hover:border-primary">Back to home</Link>
      </div>
    </>
  );
}

export default function BookingConfirmationPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 md:px-8 md:py-14">
      <Suspense fallback={<p className="text-sm text-text-secondary">Loading your booking…</p>}>
        <Confirmation />
      </Suspense>
    </main>
  );
}
