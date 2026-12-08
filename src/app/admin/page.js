"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

async function loadDashboard() {
  const response = await fetch("/api/admin/dashboard", { credentials: "same-origin", cache: "no-store" });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success !== true) {
    throw new Error(payload?.error?.message || "Could not load the admin dashboard.");
  }
  return payload.data;
}

function Metric({ label, value }) {
  return (
    <div className="rounded-2xl border border-border-muted/60 bg-surface-card p-5 shadow-sm">
      <p className="text-sm text-text-secondary">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-on-surface">{value ?? "—"}</p>
    </div>
  );
}

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [state, setState] = useState("loading");
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setState("loading");
    setError("");
    try {
      setData(await loadDashboard());
      setState("ready");
    } catch (cause) {
      setError(cause.message);
      setState("error");
    }
  }, []);

  useEffect(() => {
    let active = true;
    loadDashboard()
      .then((result) => { if (active) { setData(result); setState("ready"); } })
      .catch((cause) => { if (active) { setError(cause.message); setState("error"); } });
    return () => { active = false; };
  }, []);

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 md:py-12">
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Administration</p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-on-surface sm:text-4xl">Dashboard</h1>
          <p className="mt-2 text-sm text-text-secondary">Live counts and recent booking activity.</p>
        </div>
        <button type="button" onClick={load} className="rounded-xl border border-border-muted/60 bg-surface-card px-4 py-2 text-sm font-semibold text-on-surface hover:bg-surface-sand">Refresh</button>
      </header>

      {state === "loading" && <p role="status" className="rounded-2xl bg-surface-card p-6 text-sm text-text-secondary">Loading dashboard…</p>}
      {state === "error" && <section className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800"><p role="alert">{error}</p><button type="button" onClick={load} className="mt-3 font-semibold underline">Try again</button></section>}
      {state === "ready" && data && (
        <>
          <section aria-label="Platform counts" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <Metric label="Customers" value={data.counts.customers} />
            <Metric label="Hotels" value={data.counts.hotels} />
            <Metric label="Bookings" value={data.counts.bookings} />
            <Metric label="Pending bookings" value={data.counts.pendingBookings} />
            <Metric label="Confirmed bookings" value={data.counts.confirmedBookings} />
            <Metric label="Cancelled bookings" value={data.counts.cancelledBookings} />
            <Metric label="Completed stays" value={data.counts.completedBookings} />
            <Metric label="Pending reviews" value={data.reviewsAvailable ? data.counts.pendingReviews : "Migration required"} />
            <Metric label="Open complaints" value={data.supportCounts?.available ? data.supportCounts.openComplaints : "Migration required"} />
            <Metric label="Unresolved complaints" value={data.supportCounts?.available ? data.supportCounts.unresolvedComplaints : "Migration required"} />
            <Metric label="Pending refund requests" value={data.supportCounts?.available ? data.supportCounts.pendingRefundRequests : "Migration required"} />
            <Metric label="Processing refunds" value={data.supportCounts?.available ? data.supportCounts.processingRefunds : "Migration required"} />
            <Metric label="Completed refunds" value={data.supportCounts?.available ? data.supportCounts.completedRefunds : "Migration required"} />
          </section>
          {!data.reviewsAvailable && <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Review counts are unavailable until the Phase 14 reviews migration is applied.</p>}
          {data.supportCounts?.available === false && <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Support and refund counts are unavailable until the Phase 16 migration is applied.</p>}
          <section className="mt-8 rounded-2xl border border-border-muted/60 bg-surface-card p-5 shadow-sm sm:p-6">
            <h2 className="font-serif text-xl font-semibold text-on-surface">Recent bookings</h2>
            {data.recentBookings.length === 0 ? <p className="mt-4 text-sm text-text-secondary">No bookings yet.</p> : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[620px] text-left text-sm">
                  <thead className="text-xs uppercase text-text-secondary"><tr><th className="py-2 pr-4">Reference</th><th className="py-2 pr-4">Customer</th><th className="py-2 pr-4">Hotel / room</th><th className="py-2 pr-4">Dates</th><th className="py-2 pr-4">Amount</th><th className="py-2 pr-4">Booking</th><th className="py-2">Payment</th></tr></thead>
                  <tbody>{data.recentBookings.map((booking) => <tr key={booking.id} className="border-t border-border-muted/50"><td className="py-3 pr-4 font-medium"><Link href={`/admin/bookings/${encodeURIComponent(booking.id)}`} className="text-primary hover:underline">{booking.reference}</Link></td><td className="py-3 pr-4">{booking.customerName}</td><td className="py-3 pr-4">{booking.hotelName}<span className="block text-xs text-text-secondary">{booking.roomName}</span></td><td className="py-3 pr-4">{booking.checkIn || "—"} – {booking.checkOut || "—"}</td><td className="py-3 pr-4">{booking.currency} {booking.amount?.toLocaleString("en-IN") ?? "—"}</td><td className="py-3 pr-4">{booking.bookingStatus}</td><td className="py-3">{booking.paymentStatus}</td></tr>)}</tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
