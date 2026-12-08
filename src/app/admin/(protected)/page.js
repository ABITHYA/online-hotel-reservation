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
          <p className="mt-2 text-sm text-text-secondary">Live counts, booking activity and customer support requests.</p>
        </div>
        <button type="button" onClick={load} className="rounded-xl border border-border-muted/60 bg-surface-card px-4 py-2 text-sm font-semibold text-on-surface hover:bg-surface-sand">Refresh</button>
      </header>

      {state === "loading" && <p role="status" className="rounded-2xl bg-surface-card p-6 text-sm text-text-secondary">Loading dashboard…</p>}
      {state === "error" && <section className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800"><p role="alert">{error}</p><button type="button" onClick={load} className="mt-3 font-semibold underline">Try again</button></section>}
      {state === "ready" && data && (
        <>
          <section aria-label="Platform counts" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <Metric label="Users" value={data.counts.users} />
            <Metric label="Hotels" value={data.counts.hotels} />
            <Metric label="Bookings" value={data.counts.bookings} />
            <Metric label="Awaiting payment" value={data.counts.awaitingPayment} />
            <Metric label="Supplier confirmation in progress" value={data.counts.confirming} />
            <Metric label="Pending reviews" value={data.reviewsAvailable ? data.counts.pendingReviews : "Migration required"} />
            <Metric label="Total enquiries" value={data.enquiriesAvailable ? data.counts.enquiries : "Migration required"} />
            <Metric label="New enquiries" value={data.enquiriesAvailable ? data.counts.newEnquiries : "Migration required"} />
            <Metric label="In Progress enquiries" value={data.enquiriesAvailable ? data.counts.inProgressEnquiries : "Migration required"} />
            <Metric label="Resolved enquiries" value={data.enquiriesAvailable ? data.counts.resolvedEnquiries : "Migration required"} />
          </section>
          {!data.reviewsAvailable && <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Review counts are unavailable until the Phase 14 reviews migration is applied.</p>}
          {!data.enquiriesAvailable && <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Enquiry records are unavailable until the Phase 15 migration in <code>docs/sql/phase15_enquiries.sql</code> is applied.</p>}
          {data.enquiriesAvailable && <section className="mt-8 rounded-2xl border border-border-muted/60 bg-surface-card p-5 shadow-sm sm:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-serif text-xl font-semibold text-on-surface">Recent customer enquiries</h2><Link href="/admin/enquiries" className="text-sm font-semibold text-primary hover:underline">View all</Link></div>{data.recentEnquiries.length === 0 ? <p className="mt-4 text-sm text-text-secondary">No customer enquiries yet.</p> : <div className="mt-4 divide-y divide-border-muted/60">{data.recentEnquiries.map((enquiry) => <Link key={enquiry.id} href={`/admin/enquiries/${encodeURIComponent(enquiry.id)}`} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"><div className="min-w-0"><p className="truncate text-sm font-semibold text-on-surface">{enquiry.subject}</p><p className="mt-1 text-xs text-text-secondary">{enquiry.name} · {enquiry.email}</p></div><span className="rounded-full bg-surface-sand px-3 py-1 text-xs font-semibold capitalize">{enquiry.status.replaceAll("_", " ")}</span></Link>)}</div>}</section>}
          <section className="mt-8 rounded-2xl border border-border-muted/60 bg-surface-card p-5 shadow-sm sm:p-6">
            <h2 className="font-serif text-xl font-semibold text-on-surface">Recent bookings</h2>
            {data.recentBookings.length === 0 ? <p className="mt-4 text-sm text-text-secondary">No bookings yet.</p> : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[620px] text-left text-sm">
                  <thead className="text-xs uppercase text-text-secondary"><tr><th className="py-2 pr-4">Reference</th><th className="py-2 pr-4">Hotel</th><th className="py-2 pr-4">Dates</th><th className="py-2 pr-4">Booking</th><th className="py-2">Payment</th></tr></thead>
                  <tbody>{data.recentBookings.map((booking) => <tr key={booking.id} className="border-t border-border-muted/50"><td className="py-3 pr-4 font-medium">{booking.reference}</td><td className="py-3 pr-4">{booking.hotelName}</td><td className="py-3 pr-4">{booking.checkIn || "—"} – {booking.checkOut || "—"}</td><td className="py-3 pr-4">{booking.bookingStatus}</td><td className="py-3">{booking.paymentStatus}</td></tr>)}</tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
