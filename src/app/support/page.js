"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

async function readPayload(response, fallback) {
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success !== true) throw new Error(payload?.error?.message || fallback);
  return payload.data;
}

export default function CustomerSupportPage() {
  const [bookings, setBookings] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [refunds, setRefunds] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [complaint, setComplaint] = useState({ booking_id: "", subject: "", category: "booking", priority: "normal", description: "" });
  const [refund, setRefund] = useState({ booking_reference: "", amount: "", reason: "" });
  const load = useCallback(async () => {
    const [bookingData, complaintData, refundData] = await Promise.all([
      fetch("/api/bookings", { cache: "no-store" }).then((response) => readPayload(response, "Could not load bookings.")),
      fetch("/api/support/complaints", { cache: "no-store" }).then((response) => readPayload(response, "Could not load support requests.")),
      fetch("/api/refunds", { cache: "no-store" }).then((response) => readPayload(response, "Could not load refund requests.")),
    ]);
    setBookings(bookingData.bookings ?? []); setComplaints(complaintData.complaints ?? []); setRefunds(refundData.refunds ?? []);
  }, []);
  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/bookings", { cache: "no-store" }).then((r) => readPayload(r, "Could not load bookings.")),
      fetch("/api/support/complaints", { cache: "no-store" }).then((r) => readPayload(r, "Could not load support requests.")),
      fetch("/api/refunds", { cache: "no-store" }).then((r) => readPayload(r, "Could not load refund requests.")),
    ]).then(([b, c, f]) => { if (active) { setBookings(b.bookings ?? []); setComplaints(c.complaints ?? []); setRefunds(f.refunds ?? []); } })
      .catch((cause) => { if (active) setError(cause.message); });
    return () => { active = false; };
  }, []);
  async function submit(event, path, value, reset) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const payload = { ...value };
      if (payload.amount === "") delete payload.amount;
      const response = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      await readPayload(response, "Could not submit your request.");
      reset(); await load();
    } catch (cause) { setError(cause.message); }
    finally { setBusy(false); }
  }
  return <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 md:py-12">
    <header><Link href="/dashboard" className="text-sm font-semibold text-primary hover:underline">← Customer dashboard</Link><p className="mt-5 text-xs font-semibold uppercase tracking-widest text-primary">Staylane Support</p><h1 className="mt-2 font-serif text-3xl font-semibold">Help and refund requests</h1><p className="mt-2 text-sm text-text-secondary">Your requests and staff replies are private to your account. Refund requests are reviewed; submitting one does not issue a refund.</p></header>
    {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p>}
    <div className="mt-7 grid gap-6 lg:grid-cols-2">
      <form onSubmit={(event) => submit(event, "/api/support/complaints", complaint, () => setComplaint({ booking_id: "", subject: "", category: "booking", priority: "normal", description: "" }))} className="space-y-4 rounded-2xl border border-border-muted/60 bg-surface-card p-5 shadow-sm">
        <h2 className="font-serif text-xl font-semibold">Contact support</h2>
        <label className="block text-sm font-medium">Related booking (optional)<select value={complaint.booking_id} onChange={(e) => setComplaint({ ...complaint, booking_id: e.target.value })} className="mt-1 w-full rounded-xl border border-border-muted bg-white px-3 py-2"><option value="">No booking selected</option>{bookings.map((b) => <option key={b.id} value={b.id}>{b.reference} · {b.hotelName}</option>)}</select></label>
        <label className="block text-sm font-medium">Subject<input required minLength={3} maxLength={160} value={complaint.subject} onChange={(e) => setComplaint({ ...complaint, subject: e.target.value })} className="mt-1 w-full rounded-xl border border-border-muted bg-white px-3 py-2"/></label>
        <div className="grid gap-3 sm:grid-cols-2"><label className="block text-sm font-medium">Category<select value={complaint.category} onChange={(e) => setComplaint({ ...complaint, category: e.target.value })} className="mt-1 w-full rounded-xl border border-border-muted bg-white px-3 py-2">{["booking", "payment", "refund", "hotel", "account", "other"].map((v) => <option key={v}>{v}</option>)}</select></label><label className="block text-sm font-medium">Priority<select value={complaint.priority} onChange={(e) => setComplaint({ ...complaint, priority: e.target.value })} className="mt-1 w-full rounded-xl border border-border-muted bg-white px-3 py-2"><option>low</option><option>normal</option><option>high</option></select></label></div>
        <label className="block text-sm font-medium">Description<textarea required minLength={10} maxLength={5000} rows={5} value={complaint.description} onChange={(e) => setComplaint({ ...complaint, description: e.target.value })} className="mt-1 w-full rounded-xl border border-border-muted bg-white px-3 py-2"/></label>
        <button disabled={busy} className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Submitting…" : "Submit support request"}</button>
      </form>
      <form onSubmit={(event) => submit(event, "/api/refunds", refund, () => setRefund({ booking_reference: "", amount: "", reason: "" }))} className="space-y-4 rounded-2xl border border-border-muted/60 bg-surface-card p-5 shadow-sm">
        <h2 className="font-serif text-xl font-semibold">Request a refund review</h2><p className="text-sm text-text-secondary">Only verified captured payments can be requested. Final eligibility depends on the supplier booking and cancellation terms.</p>
        <label className="block text-sm font-medium">Paid booking<select required value={refund.booking_reference} onChange={(e) => setRefund({ ...refund, booking_reference: e.target.value })} className="mt-1 w-full rounded-xl border border-border-muted bg-white px-3 py-2"><option value="">Select booking</option>{bookings.filter((b) => b.paymentStatus === "paid").map((b) => <option key={b.id} value={b.reference}>{b.reference} · {b.hotelName} · {b.currency} {b.amount}</option>)}</select></label>
        <label className="block text-sm font-medium">Requested amount (optional; defaults to captured amount)<input type="number" min="0.01" step="0.01" value={refund.amount} onChange={(e) => setRefund({ ...refund, amount: e.target.value })} className="mt-1 w-full rounded-xl border border-border-muted bg-white px-3 py-2"/></label>
        <label className="block text-sm font-medium">Reason<textarea required minLength={5} maxLength={2000} rows={5} value={refund.reason} onChange={(e) => setRefund({ ...refund, reason: e.target.value })} className="mt-1 w-full rounded-xl border border-border-muted bg-white px-3 py-2"/></label>
        <button disabled={busy || !refund.booking_reference} className="rounded-xl border border-border-muted px-4 py-2.5 text-sm font-semibold disabled:opacity-50">Submit refund request</button>
      </form>
    </div>
    <section className="mt-8 grid gap-6 lg:grid-cols-2"><div><h2 className="font-serif text-xl font-semibold">Your support requests</h2>{complaints.length ? <div className="mt-3 space-y-3">{complaints.map((item) => <Link key={item.id} href={`/support/complaints/${item.id}`} className="block rounded-xl border border-border-muted bg-surface-card p-4 hover:bg-surface-sand"><div className="flex justify-between gap-2"><strong>{item.subject}</strong><span className="text-xs capitalize">{item.status.replaceAll("_", " ")}</span></div><p className="mt-1 text-xs text-text-secondary">{item.bookingReference || "No linked booking"} · Updated {item.updatedAt ? new Date(item.updatedAt).toLocaleString("en-IN") : "—"}</p></Link>)}</div> : <p className="mt-3 text-sm text-text-secondary">No support requests yet.</p>}</div>
      <div><h2 className="font-serif text-xl font-semibold">Your refund requests</h2>{refunds.length ? <div className="mt-3 space-y-3">{refunds.map((item) => <article key={item.id} className="rounded-xl border border-border-muted bg-surface-card p-4"><div className="flex justify-between gap-2"><strong>{item.bookingReference}</strong><span className="text-xs capitalize">{item.status}</span></div><p className="mt-1 text-sm">{item.currency} {Number(item.amount).toLocaleString("en-IN")} · {item.hotelName}</p><p className="mt-1 text-xs text-text-secondary">{item.decisionReason || item.reason}</p></article>)}</div> : <p className="mt-3 text-sm text-text-secondary">No refund requests yet.</p>}</div></section>
  </main>;
}
