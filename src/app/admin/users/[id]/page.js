"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function AdminCustomerDetailPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    fetch(`/api/admin/users/${encodeURIComponent(id)}`, { cache: "no-store", credentials: "same-origin" })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok || result.success !== true) throw new Error(result?.error?.message || "Could not load customer.");
        if (active) setData(result.data);
      })
      .catch((cause) => { if (active) setError(cause.message); });
    return () => { active = false; };
  }, [id]);
  return <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 md:py-12"><Link href="/admin/users" className="text-sm font-semibold text-primary hover:underline">← Back to customers</Link>
    {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-red-800">{error}</p>}
    {!data && !error && <p role="status" className="mt-5">Loading customer…</p>}
    {data && <><header className="mt-5"><p className="text-xs font-semibold uppercase tracking-widest text-primary">Customer profile</p><h1 className="mt-2 font-serif text-3xl font-semibold">{data.customer.fullName || "Name unavailable"}</h1><p className="mt-2 text-sm text-text-secondary">{data.customer.email || "Email unavailable"} · {data.customer.phone || "Phone unavailable"}</p><p className="mt-1 text-xs text-text-secondary">Joined {data.customer.createdAt ? new Date(data.customer.createdAt).toLocaleDateString("en-IN") : "date unavailable"}</p></header>
      <section className="mt-7 overflow-x-auto rounded-2xl border border-border-muted/60 bg-surface-card"><h2 className="p-5 font-semibold">Booking history ({data.bookings.length})</h2>{data.bookings.length ? <table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-surface-sand/60 text-xs uppercase text-text-secondary"><tr><th className="px-5 py-3">Reference</th><th className="px-5 py-3">Hotel / room</th><th className="px-5 py-3">Dates</th><th className="px-5 py-3">Amount</th><th className="px-5 py-3">Booking / payment</th></tr></thead><tbody>{data.bookings.map((booking) => <tr key={booking.id} className="border-t border-border-muted/50"><td className="px-5 py-4"><Link className="font-semibold text-primary hover:underline" href={`/admin/bookings/${encodeURIComponent(booking.id)}`}>{booking.reference}</Link></td><td className="px-5 py-4">{booking.hotelName}<span className="block text-xs text-text-secondary">{booking.roomName}</span></td><td className="px-5 py-4">{booking.checkIn || "—"} – {booking.checkOut || "—"}</td><td className="px-5 py-4">{booking.currency || ""} {booking.amount?.toLocaleString("en-IN") ?? "—"}</td><td className="px-5 py-4">{booking.bookingStatus} / {booking.paymentStatus}</td></tr>)}</tbody></table> : <p className="px-5 pb-5 text-sm text-text-secondary">No bookings found for this customer.</p>}</section>
    </>}
  </main>;
}
