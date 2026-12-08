"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

export default function AdminBookingDetailPage() {
  const { id } = useParams();
  const [booking, setBooking] = useState(null);
  const [reason, setReason] = useState("");
  const [state, setState] = useState("loading");
  const [error, setError] = useState("");
  const [acting, setActing] = useState(false);
  const load = useCallback(async () => {
    setState("loading"); setError("");
    try {
      const response = await fetch(`/api/admin/bookings/${encodeURIComponent(id)}`, { cache: "no-store", credentials: "same-origin" });
      const result = await response.json();
      if (!response.ok || result.success !== true) throw new Error(result?.error?.message || "Could not load booking.");
      setBooking(result.data.booking); setState("ready");
    } catch (cause) { setError(cause.message); setState("error"); }
  }, [id]);
  useEffect(() => {
    let active = true;
    fetch(`/api/admin/bookings/${encodeURIComponent(id)}`, { cache: "no-store", credentials: "same-origin" })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok || result.success !== true) throw new Error(result?.error?.message || "Could not load booking.");
        if (active) { setBooking(result.data.booking); setState("ready"); }
      })
      .catch((cause) => { if (active) { setError(cause.message); setState("error"); } });
    return () => { active = false; };
  }, [id]);
  async function act(action) {
    setActing(true); setError("");
    try {
      const response = await fetch(`/api/admin/bookings/${encodeURIComponent(id)}`, { method: "PATCH", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, ...(action === "cancel" ? { reason } : {}) }) });
      const result = await response.json();
      if (!response.ok || result.success !== true) throw new Error(result?.error?.message || "Could not update booking.");
      setBooking(result.data.booking);
    } catch (cause) { setError(cause.message); }
    finally { setActing(false); }
  }
  const canConfirm = booking?.bookingStatus === "payment_verified" && booking.paymentStatus === "paid";
  const canCancel = booking?.bookingStatus === "pending_payment" && booking.paymentStatus === "unpaid";
  const canComplete = booking?.bookingStatus === "confirmed" && booking.paymentStatus === "paid" && booking.supplierConfirmed && booking.checkOut < new Date().toISOString().slice(0, 10);
  return <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 md:py-12">
    <Link href="/admin/bookings" className="text-sm font-semibold text-primary hover:underline">← Back to bookings</Link>
    {state === "loading" && <p role="status" className="mt-5">Loading booking…</p>}
    {state === "error" && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-red-800">{error}</p>}
    {booking && <><header className="mt-5 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-widest text-primary">Booking details</p><h1 className="mt-2 font-serif text-3xl font-semibold">{booking.reference}</h1><p className="mt-2 text-sm text-text-secondary">Booking status: {booking.bookingStatus.replaceAll("_", " ")} · Payment status: {booking.paymentStatus.replaceAll("_", " ")}</p></div><button type="button" onClick={load} className="rounded-xl border border-border-muted px-4 py-2 text-sm font-semibold">Refresh</button></header>
      {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p>}
      <section className="mt-6 grid gap-4 rounded-2xl border border-border-muted/60 bg-surface-card p-5 sm:grid-cols-2">
        <div><h2 className="font-semibold">Customer</h2><p className="mt-2">{booking.customer.fullName}</p><p className="text-sm text-text-secondary">{booking.customer.email || "Email unavailable"}</p><p className="text-sm text-text-secondary">{booking.customer.phone || "Phone unavailable"}</p></div>
        <div><h2 className="font-semibold">Hotel and room</h2><p className="mt-2">{booking.hotel.name}</p><p className="text-sm text-text-secondary">{[booking.hotel.city, booking.hotel.country].filter(Boolean).join(", ")}</p><p className="text-sm text-text-secondary">{booking.roomName}</p></div>
        <div><h2 className="font-semibold">Stay</h2><p className="mt-2">Check-in: {booking.checkIn || "—"}</p><p>Check-out: {booking.checkOut || "—"}</p><p>{booking.adults} adults, {booking.children} children · {booking.rooms} rooms</p></div>
        <div><h2 className="font-semibold">Amount and status</h2><p className="mt-2">{booking.currency || ""} {booking.amount?.toLocaleString("en-IN") ?? "—"}</p><p>Booking: {booking.bookingStatus.replaceAll("_", " ")}</p><p>Payment: {booking.paymentStatus.replaceAll("_", " ")}</p></div>
      </section>
      <section className="mt-6 rounded-2xl border border-border-muted/60 bg-surface-card p-5"><h2 className="font-semibold">Admin actions</h2><p className="mt-1 text-sm text-text-secondary">Payment status is never changed by these booking actions.</p>
        {canConfirm && <button disabled={acting} onClick={() => act("confirm")} className="mt-4 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{acting ? "Sending to supplier…" : "Confirm with supplier"}</button>}
        {canCancel && <div className="mt-4 flex flex-col gap-2 sm:flex-row"><input aria-label="Cancellation reason" value={reason} maxLength={500} onChange={(event) => setReason(event.target.value)} placeholder="Reason (5–500 characters)" className="flex-1 rounded-xl border border-border-muted px-3 py-2 text-sm"/><button disabled={acting || reason.trim().length < 5} onClick={() => act("cancel")} className="rounded-xl border border-border-muted px-4 py-2 text-sm font-semibold disabled:opacity-50">Cancel unpaid booking</button></div>}
        {canComplete && <button disabled={acting} onClick={() => act("complete")} className="mt-4 rounded-xl border border-border-muted px-4 py-2 text-sm font-semibold disabled:opacity-50">Mark stay completed</button>}
        {!canConfirm && !canCancel && !canComplete && <p className="mt-3 text-sm text-text-secondary">No admin status action is available for this booking state.</p>}
        {booking.paymentStatus === "paid" && booking.bookingStatus !== "cancelled" && <p className="mt-3 text-sm text-amber-800">Paid bookings require the supplier cancellation and refund workflow; local cancellation is disabled.</p>}
      </section>
    </>}
  </main>;
}
