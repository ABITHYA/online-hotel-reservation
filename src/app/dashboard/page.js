"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  createInitialCustomerDashboardState,
  loadCustomerDashboard,
  removeCustomerWishlist,
} from "@/lib/services/dashboard/customer-dashboard.mjs";

function displayDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return "Date unavailable";
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return "Date unavailable";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function displayAmount(amount, currency) {
  if (amount == null || amount === "" || !Number.isFinite(Number(amount)) || typeof currency !== "string" || !/^[A-Z]{3}$/.test(currency)) {
    return "Amount unavailable";
  }
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(Number(amount));
  } catch {
    return `${currency} ${Number(amount).toFixed(2)}`;
  }
}

function statusLabel(value) {
  return typeof value === "string" ? value.replaceAll("_", " ") : "Unknown";
}

function statusClass(value) {
  if (value === "confirmed" || value === "paid") return "bg-badge-green-subtle text-secondary";
  if (value === "needs_review" || value === "failed" || value === "cancelled") return "bg-red-50 text-red-800";
  return "bg-badge-amber-subtle text-amber-900";
}

function SummaryCard({ title, value, detail }) {
  return (
    <article className="rounded-2xl border border-border-muted bg-surface-card p-5 shadow-sm">
      <p className="text-sm text-text-secondary">{title}</p>
      <p className="mt-2 font-serif text-3xl font-semibold text-on-surface">{value}</p>
      <p className="mt-1 text-xs text-text-secondary">{detail}</p>
    </article>
  );
}

export default function CustomerDashboardPage() {
  const [dashboard, setDashboard] = useState(createInitialCustomerDashboardState);
  const [retryCount, setRetryCount] = useState(0);
  const [removingId, setRemovingId] = useState(null);
  const [wishlistMessage, setWishlistMessage] = useState("");
  const [showAllBookings, setShowAllBookings] = useState(false);

  useEffect(() => {
    let current = true;
    setDashboard(createInitialCustomerDashboardState());

    loadCustomerDashboard(fetch)
      .then((data) => {
        if (current) setDashboard({ ...data, status: "ready" });
      })
      .catch((error) => {
        if (!current) return;
        setDashboard({
          ...createInitialCustomerDashboardState(),
          status: "error",
          error: error instanceof Error ? error.message : "We could not load your dashboard. Please try again.",
        });
      });

    return () => { current = false; };
  }, [retryCount]);

  async function handleRemoveWishlist(item) {
    if (!item?.supplierHotelId || removingId) return;
    setRemovingId(item.wishlistId);
    setWishlistMessage("");

    try {
      const removed = await removeCustomerWishlist(fetch, item.supplierHotelId);
      if (removed) {
        setDashboard((current) => ({
          ...current,
          wishlists: current.wishlists.filter((saved) => saved.wishlistId !== item.wishlistId),
          wishlistError: null,
        }));
        setWishlistMessage("Saved stay removed.");
      }
    } catch (error) {
      setDashboard((current) => ({
        ...current,
        wishlistError: error instanceof Error ? error.message : "Could not remove this saved stay.",
      }));
    } finally {
      setRemovingId(null);
    }
  }

  if (dashboard.status === "loading") {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-12 md:px-8" aria-busy="true">
        <p role="status" className="rounded-xl border border-border-muted bg-surface-card p-5 text-sm text-text-secondary">
          Loading your dashboard…
        </p>
      </main>
    );
  }

  if (dashboard.status === "error") {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-14 md:px-8">
        <section className="rounded-2xl border border-red-200 bg-surface-card p-6" role="alert">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-red-800">Dashboard unavailable</p>
          <h1 className="mt-2 font-serif text-2xl font-semibold text-on-surface">We couldn’t load your account</h1>
          <p className="mt-3 text-sm text-text-secondary">{dashboard.error}</p>
          <button type="button" onClick={() => setRetryCount((count) => count + 1)} className="mt-5 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover">
            Try again
          </button>
        </section>
      </main>
    );
  }

  const profile = dashboard.profile;
  const fullName = typeof profile?.full_name === "string" ? profile.full_name.trim() : "";
  const firstName = fullName.split(/\s+/)[0] || "traveler";

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 md:px-8 md:py-12">
      <header className="flex flex-col gap-5 border-b border-border-muted pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Your Staylane</p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-on-surface md:text-4xl">Welcome back, {firstName}</h1>
          <p className="mt-2 text-sm text-text-secondary">Your stays, saved places, and account details in one place.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/hotels" className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover">Explore stays</Link>
          <Link href="/profile" className="rounded-lg border border-border-muted bg-surface-card px-4 py-2.5 text-sm font-semibold text-on-surface hover:bg-surface-sand">Manage profile</Link>
        </div>
      </header>

      <section aria-label="Booking summary" className="mt-7 grid gap-4 sm:grid-cols-3">
        <SummaryCard title="Total bookings" value={dashboard.summary.total} detail="Across your booking history" />
        <SummaryCard title="Upcoming stays" value={dashboard.summary.upcoming} detail="Confirmed stays yet to begin" />
        <SummaryCard title="Past stays" value={dashboard.summary.past} detail="Confirmed stays completed" />
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(280px,0.8fr)]">
        <section aria-labelledby="dashboard-bookings-heading">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-text-secondary">Your trips</p>
              <h2 id="dashboard-bookings-heading" className="mt-1 font-serif text-2xl font-semibold text-on-surface">Recent bookings</h2>
            </div>
            {dashboard.bookings.length > 5 && (
              <button type="button" onClick={() => setShowAllBookings((value) => !value)} className="text-sm font-semibold text-primary hover:underline">
                {showAllBookings ? "Show fewer" : `View all (${dashboard.bookings.length})`}
              </button>
            )}
          </div>

          {dashboard.bookings.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-border-muted bg-surface-card p-6">
              <p className="font-medium text-on-surface">No bookings yet</p>
              <p className="mt-1 text-sm text-text-secondary">Your confirmed and in-progress bookings will appear here.</p>
              <Link href="/hotels" className="mt-4 inline-block text-sm font-semibold text-primary hover:underline">Find a stay</Link>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {(showAllBookings ? dashboard.bookings : dashboard.bookings.slice(0, 5)).map((booking) => (
                <article key={booking.id} className="rounded-2xl border border-border-muted bg-surface-card p-5 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-text-secondary">{booking.reference}</p>
                      <h3 className="mt-1 font-serif text-lg font-semibold text-on-surface">{booking.hotelName || "Hotel details unavailable"}</h3>
                      {booking.roomName && <p className="mt-1 text-sm text-text-secondary">{booking.roomName}</p>}
                    </div>
                    <p className="font-semibold text-on-surface">{displayAmount(booking.amount, booking.currency)}</p>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-text-secondary">
                    <span>{displayDate(booking.checkIn)} – {displayDate(booking.checkOut)}</span>
                    <span>{booking.guestSummary || "Guest details unavailable"}</span>
                    <span>{booking.rooms} {booking.rooms === 1 ? "room" : "rooms"}</span>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusClass(booking.bookingStatus)}`}>Booking: {statusLabel(booking.bookingStatus)}</span>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusClass(booking.paymentStatus)}`}>Payment: {statusLabel(booking.paymentStatus)}</span>
                    {booking.bookingStatus === "confirmed" && booking.hotelId && (
                      <Link href={`/hotel-reviews?hotel_id=${encodeURIComponent(booking.hotelId)}&booking_id=${encodeURIComponent(booking.id)}`} className="ml-auto text-sm font-semibold text-primary hover:underline">Write a review</Link>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <aside className="space-y-8">
          <section aria-labelledby="dashboard-profile-heading" className="rounded-2xl border border-border-muted bg-surface-card p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-text-secondary">Account</p>
                <h2 id="dashboard-profile-heading" className="mt-1 font-serif text-xl font-semibold text-on-surface">Profile summary</h2>
              </div>
              <Link href="/profile" className="text-sm font-semibold text-primary hover:underline">Edit</Link>
            </div>
            <dl className="mt-4 space-y-3 text-sm">
              <div><dt className="text-text-secondary">Name</dt><dd className="mt-0.5 font-medium text-on-surface">{profile?.full_name || "Not added"}</dd></div>
              <div><dt className="text-text-secondary">Email</dt><dd className="mt-0.5 break-all font-medium text-on-surface">{profile?.email || "Unavailable"}</dd></div>
              <div><dt className="text-text-secondary">Phone</dt><dd className="mt-0.5 font-medium text-on-surface">{profile?.phone || "Not added"}</dd></div>
            </dl>
          </section>

          <section aria-labelledby="dashboard-wishlist-heading">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-text-secondary">Saved for later</p>
                <h2 id="dashboard-wishlist-heading" className="mt-1 font-serif text-xl font-semibold text-on-surface">Saved stays</h2>
              </div>
              <Link href="/wishlist" className="text-sm font-semibold text-primary hover:underline">View all</Link>
            </div>

            {wishlistMessage && <p role="status" className="mt-3 text-sm text-secondary">{wishlistMessage}</p>}
            {dashboard.wishlistError && <p role="alert" className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">{dashboard.wishlistError}</p>}
            {dashboard.wishlistError ? null : dashboard.wishlists.length === 0 ? (
              <div className="mt-3 rounded-2xl border border-border-muted bg-surface-card p-5">
                <p className="text-sm text-text-secondary">No saved stays yet.</p>
                <Link href="/hotels" className="mt-3 inline-block text-sm font-semibold text-primary hover:underline">Explore hotels</Link>
              </div>
            ) : (
              <div className="mt-3 space-y-3">
                {dashboard.wishlists.slice(0, 4).map((item) => (
                  <article key={item.wishlistId} className="flex gap-3 rounded-2xl border border-border-muted bg-surface-card p-3 shadow-sm">
                    {item.mainImage ? (
                      <img src={item.mainImage} alt="" loading="lazy" className="h-20 w-20 shrink-0 rounded-xl object-cover" />
                    ) : (
                      <div aria-hidden="true" className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-surface-sand font-serif text-xl text-primary">S</div>
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-semibold text-on-surface">{item.name || "Hotel details unavailable"}</h3>
                      <p className="mt-1 line-clamp-2 text-xs text-text-secondary">{[item.city, item.country].filter(Boolean).join(", ") || item.address || "Location unavailable"}</p>
                      {item.starRating != null && <p className="mt-1 text-xs text-text-secondary">{item.starRating} stars</p>}
                      <button type="button" disabled={!item.supplierHotelId || removingId === item.wishlistId} onClick={() => handleRemoveWishlist(item)} className="mt-2 text-xs font-semibold text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-50">
                        {removingId === item.wishlistId ? "Removing…" : "Remove saved stay"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </aside>
      </div>
    </main>
  );
}
