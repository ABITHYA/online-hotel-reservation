"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

async function fetchBookings() {
  const response = await fetch("/api/bookings", {
    credentials: "same-origin",
    cache: "no-store",
  });

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("The server returned an unreadable response. Please try again.");
  }

  if (!response.ok || payload?.success !== true) {
    throw new Error(payload?.error?.message || "Could not load your booking history.");
  }
  return Array.isArray(payload.data?.bookings) ? payload.data.bookings : [];
}

function formatDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}

function formatAmount(amount, currency) {
  if (!Number.isFinite(amount) || typeof currency !== "string") return "Amount unavailable";
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString("en-IN")}`;
  }
}

function statusLabel(value) {
  return String(value ?? "unknown")
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function bookingStatusClass(status) {
  if (status === "confirmed") return "bg-badge-green-subtle text-secondary";
  if (status === "needs_review" || status === "confirming" || status === "payment_verified") {
    return "bg-amber-50 text-amber-800";
  }
  if (status === "failed" || status === "cancelled") return "bg-red-50 text-red-700";
  return "bg-surface-sand text-text-secondary";
}

function paymentStatusClass(status) {
  if (status === "paid") return "text-secondary";
  if (status === "failed" || status === "refunded") return "text-red-700";
  return "text-text-secondary";
}

export default function BookingsTab() {
  const [status, setStatus] = useState("loading");
  const [bookings, setBookings] = useState([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [emailRequestById, setEmailRequestById] = useState({});
  const load = useCallback(() => fetchBookings(), []);

  useEffect(() => {
    let isCurrent = true;
    load()
      .then((items) => {
        if (!isCurrent) return;
        setBookings(items);
        setErrorMessage("");
        setStatus(items.length ? "ready" : "empty");
      })
      .catch((error) => {
        if (!isCurrent) return;
        setErrorMessage(error.message);
        setStatus("error");
      });

    return () => {
      isCurrent = false;
    };
  }, [load]);

  async function retry() {
    setStatus("loading");
    setErrorMessage("");
    try {
      const items = await load();
      setBookings(items);
      setStatus(items.length ? "ready" : "empty");
    } catch (error) {
      setErrorMessage(error.message);
      setStatus("error");
    }
  }

  async function requestConfirmationEmail(booking) {
    if (!booking?.id || emailRequestById[booking.id]?.state === "sending") return;
    setEmailRequestById((current) => ({
      ...current,
      [booking.id]: { state: "sending", message: "" },
    }));
    try {
      const response = await fetch(`/api/bookings/${encodeURIComponent(booking.id)}/confirmation-email`, {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || payload?.success !== true || payload?.data?.sent !== true) {
        throw new Error(payload?.error?.message || "We could not confirm that the email was sent.");
      }
      setEmailRequestById((current) => ({
        ...current,
        [booking.id]: { state: "sent", message: "Confirmation email sent to your account email." },
      }));
    } catch (error) {
      setEmailRequestById((current) => ({
        ...current,
        [booking.id]: { state: "error", message: error.message || "Could not request the confirmation email." },
      }));
    }
  }

  return (
    <section id="bookings" className="mt-8 scroll-mt-24 rounded-3xl border border-border-muted/60 bg-surface-card p-5 shadow-sm sm:p-8">
      <div className="mb-5 border-b border-border-muted/50 pb-4">
        <h2 className="font-serif text-xl font-semibold text-on-surface">Bookings & Travel Journal</h2>
        <p className="mt-1 text-xs leading-5 text-text-secondary">
          Your stays and their latest payment and booking status.
        </p>
      </div>

      {status === "loading" && (
        <p className="py-8 text-center text-sm text-text-secondary" aria-live="polite">
          Loading your bookings…
        </p>
      )}

      {status === "error" && (
        <div className="rounded-2xl border border-red-200 bg-red-50/60 p-5 text-center" aria-live="polite">
          <p className="text-sm text-red-800">{errorMessage}</p>
          <button type="button" onClick={retry} className="mt-3 text-sm font-semibold text-primary hover:underline">
            Try again
          </button>
        </div>
      )}

      {status === "empty" && (
        <div className="rounded-2xl border border-dashed border-border-muted bg-surface-sand/40 p-8 text-center">
          <span className="material-symbols-outlined text-3xl text-primary" aria-hidden="true">luggage</span>
          <h3 className="mt-2 font-serif text-lg font-semibold text-on-surface">No bookings yet</h3>
          <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-text-secondary">
            Your bookings will appear here after you reserve a stay.
          </p>
          <Link href="/hotels" className="mt-4 inline-flex rounded-xl bg-primary px-5 py-2.5 text-xs font-semibold text-white hover:bg-primary-hover">
            Explore stays
          </Link>
        </div>
      )}

      {status === "ready" && (
        <div className="space-y-4">
          {bookings.map((booking) => (
            <article key={booking.id ?? booking.reference} className="rounded-2xl border border-border-muted/50 bg-surface-sand/40 p-4 sm:p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-text-secondary">Reference: {booking.reference}</p>
                  <h3 className="mt-1 truncate font-serif text-lg font-semibold text-on-surface">{booking.hotelName}</h3>
                  {booking.roomName && <p className="mt-0.5 text-xs text-text-secondary">{booking.roomName}</p>}
                  <p className="mt-3 text-sm font-medium text-on-surface">
                    {formatDate(booking.checkIn)} – {formatDate(booking.checkOut)}
                  </p>
                  <p className="mt-1 text-xs text-text-secondary">
                    {booking.guestSummary} · {booking.rooms} {booking.rooms === 1 ? "room" : "rooms"}
                  </p>
                  {booking.primaryGuests?.length > 0 && (
                    <p className="mt-1 text-xs text-text-secondary">
                      Primary guest{booking.primaryGuests.length === 1 ? "" : "s"}: {booking.primaryGuests.join(", ")}
                    </p>
                  )}
                  {booking.bookingStatus === "confirmed" && booking.hotelId && booking.id && (
                    <Link
                      href={`/hotel-reviews?hotel_id=${encodeURIComponent(booking.hotelId)}&booking_id=${encodeURIComponent(booking.id)}`}
                      className="mt-3 inline-flex text-xs font-semibold text-primary hover:underline"
                    >
                      Read or write a review
                    </Link>
                  )}
                  {booking.bookingStatus === "confirmed" && booking.paymentStatus === "paid" && booking.id && booking.reference && (
                    <div className="mt-3">
                      <button
                        type="button"
                        disabled={emailRequestById[booking.id]?.state === "sending"}
                        onClick={() => requestConfirmationEmail(booking)}
                        className="inline-flex min-h-9 items-center justify-center rounded-lg border border-border-muted bg-white px-3 py-2 text-xs font-semibold text-on-surface transition hover:bg-surface-sand disabled:cursor-wait disabled:opacity-60"
                      >
                        {emailRequestById[booking.id]?.state === "sending" ? "Sending…" : "Email confirmation"}
                      </button>
                      {emailRequestById[booking.id]?.message && (
                        <p
                          role={emailRequestById[booking.id].state === "error" ? "alert" : "status"}
                          className={`mt-2 text-xs ${emailRequestById[booking.id].state === "error" ? "text-red-700" : "text-secondary"}`}
                        >
                          {emailRequestById[booking.id].message}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 flex-row items-center justify-between gap-4 border-t border-border-muted/50 pt-3 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <p className="font-serif text-lg font-bold text-on-surface">
                      {formatAmount(booking.amount, booking.currency)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 sm:justify-end">
                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${bookingStatusClass(booking.bookingStatus)}`}>
                      {statusLabel(booking.bookingStatus)}
                    </span>
                    <span className={`rounded-full bg-white/70 px-2.5 py-1 text-[10px] font-bold ${paymentStatusClass(booking.paymentStatus)}`}>
                      Payment: {statusLabel(booking.paymentStatus)}
                    </span>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
