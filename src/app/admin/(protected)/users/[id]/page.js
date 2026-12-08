"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

async function requestCustomer(id, signal) {
  const response = await fetch(`/api/admin/users/${encodeURIComponent(id)}`, {
    cache: "no-store",
    credentials: "same-origin",
    signal,
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.success !== true) {
    throw new Error(result?.error?.message || "Could not load customer details.");
  }
  return result.data;
}

export default function AdminCustomerDetailPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [state, setState] = useState("loading");
  const [error, setError] = useState("");

  const load = useCallback(async (signal) => {
    setState("loading");
    setError("");
    try {
      setData(await requestCustomer(id, signal));
      setState("ready");
    } catch (cause) {
      if (cause.name !== "AbortError") {
        setError(cause.message || "Could not load customer details.");
        setState("error");
      }
    }
  }, [id]);

  useEffect(() => {
    const controller = new AbortController();
    requestCustomer(id, controller.signal)
      .then((result) => {
        setData(result);
        setError("");
        setState("ready");
      })
      .catch((cause) => {
        if (cause.name !== "AbortError") {
          setError(cause.message || "Could not load customer details.");
          setState("error");
        }
      });
    return () => controller.abort();
  }, [id]);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 md:py-12">
      <Link href="/admin/users" className="text-sm font-semibold text-primary hover:underline">← Back to customers</Link>
      <header className="mt-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">Customer profile</p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-on-surface">Customer details</h1>
        </div>
        <button type="button" onClick={() => load()} disabled={state === "loading"} className="rounded-xl border border-border-muted px-4 py-2 text-sm font-semibold disabled:opacity-50">Refresh</button>
      </header>

      {state === "loading" && <p role="status" className="mt-5 rounded-2xl bg-surface-card p-6 text-sm text-text-secondary">Loading customer details…</p>}
      {state === "error" && <section className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800"><p role="alert">{error}</p><button type="button" onClick={() => load()} className="mt-3 font-semibold underline">Try again</button></section>}

      {state === "ready" && data && <>
        <section aria-labelledby="customer-profile-heading" className="mt-6 rounded-2xl border border-border-muted/60 bg-surface-card p-5 sm:p-6">
          <h2 id="customer-profile-heading" className="font-semibold text-on-surface">Profile</h2>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            <div><dt className="text-xs font-semibold uppercase tracking-wide text-text-secondary">Name</dt><dd className="mt-1 text-sm text-on-surface">{data.customer.fullName || "Name unavailable"}</dd></div>
            <div><dt className="text-xs font-semibold uppercase tracking-wide text-text-secondary">Email</dt><dd className="mt-1 break-all text-sm text-on-surface">{data.customer.email || "Email unavailable"}</dd></div>
            <div><dt className="text-xs font-semibold uppercase tracking-wide text-text-secondary">Phone</dt><dd className="mt-1 text-sm text-on-surface">{data.customer.phone || "Phone unavailable"}</dd></div>
            <div><dt className="text-xs font-semibold uppercase tracking-wide text-text-secondary">Joined</dt><dd className="mt-1 text-sm text-on-surface">{data.customer.createdAt ? new Date(data.customer.createdAt).toLocaleDateString("en-IN") : "Date unavailable"}</dd></div>
          </dl>
        </section>

        <section aria-labelledby="customer-bookings-heading" className="mt-6 overflow-hidden rounded-2xl border border-border-muted/60 bg-surface-card">
          <h2 id="customer-bookings-heading" className="p-5 font-semibold text-on-surface">Booking history ({data.bookings.length})</h2>
          {data.bookings.length === 0 ? <p className="px-5 pb-5 text-sm text-text-secondary">No bookings found for this customer.</p> : <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-surface-sand/60 text-xs uppercase text-text-secondary"><tr><th className="px-5 py-3">Reference</th><th className="px-5 py-3">Hotel / room</th><th className="px-5 py-3">Stay</th><th className="px-5 py-3">Guests / rooms</th><th className="px-5 py-3">Amount</th><th className="px-5 py-3">Status</th></tr></thead>
              <tbody>{data.bookings.map((booking) => <tr key={booking.id} className="border-t border-border-muted/50">
                <td className="px-5 py-4 font-semibold text-on-surface">{booking.reference || "Reference unavailable"}</td>
                <td className="px-5 py-4">{booking.hotelName}<span className="block text-xs text-text-secondary">{booking.roomName || "Room details unavailable"}</span></td>
                <td className="px-5 py-4">{booking.checkIn || "—"} – {booking.checkOut || "—"}</td>
                <td className="px-5 py-4">{booking.adults} adults, {booking.children} children<span className="block text-xs text-text-secondary">{booking.rooms} rooms</span></td>
                <td className="px-5 py-4">{booking.currency || ""} {booking.amount == null ? "—" : booking.amount.toLocaleString("en-IN")}</td>
                <td className="px-5 py-4"><span className="block">Booking: {booking.bookingStatus.replaceAll("_", " ")}</span><span className="text-xs text-text-secondary">Payment: {booking.paymentStatus.replaceAll("_", " ")}</span></td>
              </tr>)}</tbody>
            </table>
          </div>}
        </section>
      </>}
    </main>
  );
}
