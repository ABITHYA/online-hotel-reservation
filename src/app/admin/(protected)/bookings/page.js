"use client";

import { useCallback, useEffect, useState } from "react";

const statuses = ["", "pending_payment", "payment_verified", "confirming", "confirmed", "failed", "needs_review", "cancelled"];

async function requestBookings(page, status) {
  const query = new URLSearchParams({ page: String(page) });
  if (status) query.set("status", status);
  const response = await fetch(`/api/admin/bookings?${query}`, { credentials: "same-origin", cache: "no-store" });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success !== true) throw new Error(payload?.error?.message || "Could not load bookings.");
  return payload.data;
}

export default function AdminBookingsPage() {
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("");
  const [state, setState] = useState("loading");
  const [error, setError] = useState("");
  const [reasonById, setReasonById] = useState({});
  const [actingId, setActingId] = useState(null);
  const [refundActingId, setRefundActingId] = useState(null);
  const [refundKeys, setRefundKeys] = useState({});
  const load = useCallback(async (requestedPage = page, requestedFilter = filter) => {
    setState("loading");
    setError("");
    try { setData(await requestBookings(requestedPage, requestedFilter)); setState("ready"); }
    catch (cause) { setError(cause.message); setState("error"); }
  }, [filter, page]);
  useEffect(() => {
    let active = true;
    requestBookings(page, filter)
      .then((result) => { if (active) { setData(result); setState("ready"); setError(""); } })
      .catch((cause) => { if (active) { setError(cause.message); setState("error"); } });
    return () => { active = false; };
  }, [page, filter]);
  const pageCount = Math.max(1, Math.ceil((data?.pagination.total ?? 0) / (data?.pagination.limit ?? 25)));

  async function reconcile(bookingId) {
    const reason = reasonById[bookingId]?.trim();
    if (!reason) { setError("Enter a reason before requesting reconciliation."); return; }
    setActingId(bookingId);
    setError("");
    try {
      const response = await fetch("/api/admin/bookings/reconcile-supplier", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId, reason }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || payload?.success !== true || payload?.data?.reconciled !== true) {
        throw new Error(payload?.error?.message || "Booking is not eligible for reconciliation. Refresh and review its current state.");
      }
      await load(page, filter);
    } catch (cause) {
      setError(cause.message);
    } finally {
      setActingId(null);
    }
  }

  async function requestFullRefund(booking) {
    const amount = Number(booking.amount);
    if (!Number.isFinite(amount) || amount <= 0 || !booking.currency) {
      setError("A verified booking amount is unavailable; the refund was not started.");
      return;
    }
    const displayAmount = new Intl.NumberFormat("en-IN", { style: "currency", currency: booking.currency }).format(amount);
    if (!window.confirm(`Initiate a full ${displayAmount} refund? This is only available before supplier booking starts. Confirmed or uncertain supplier bookings cannot be refunded here.`)) return;

    let idempotencyKey = refundKeys[booking.id];
    if (!idempotencyKey) {
      if (!globalThis.crypto?.randomUUID) {
        setError("This browser cannot safely create a refund request key. Refresh and try a supported browser.");
        return;
      }
      idempotencyKey = globalThis.crypto.randomUUID();
      setRefundKeys((current) => ({ ...current, [booking.id]: idempotencyKey }));
    }

    setRefundActingId(booking.id);
    setError("");
    try {
      const response = await fetch("/api/admin/bookings/refund", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId: booking.id, idempotencyKey }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || payload?.success !== true) {
        throw new Error(payload?.error?.message || "Could not initiate the refund.");
      }
      await load(page, filter);
    } catch (cause) {
      setError(cause.message);
    } finally {
      setRefundActingId(null);
    }
  }

  async function refreshRefundStatus(booking) {
    if (!globalThis.crypto?.randomUUID) {
      setError("This browser cannot create a safe request key. Refresh and try a supported browser.");
      return;
    }
    setRefundActingId(booking.id);
    setError("");
    try {
      const response = await fetch("/api/admin/bookings/refund", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId: booking.id, idempotencyKey: globalThis.crypto.randomUUID() }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || payload?.success !== true) {
        throw new Error(payload?.error?.message || "Could not refresh refund status.");
      }
      await load(page, filter);
    } catch (cause) {
      setError(cause.message);
    } finally {
      setRefundActingId(null);
    }
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 md:py-12">
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Administration</p><h1 className="mt-2 font-serif text-3xl font-semibold text-on-surface sm:text-4xl">Bookings</h1><p className="mt-2 text-sm text-text-secondary">Refunds are available only before supplier booking starts. Confirmed and uncertain supplier bookings require supplier cancellation support, which is not currently available.</p></div><div className="flex gap-2"><select aria-label="Filter bookings by status" value={filter} onChange={(event) => { setPage(1); setFilter(event.target.value); }} className="rounded-xl border border-border-muted bg-surface-card px-3 py-2 text-sm"><option value="">All statuses</option>{statuses.slice(1).map((status) => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}</select><button type="button" onClick={() => load(page, filter)} className="rounded-xl border border-border-muted/60 bg-surface-card px-4 py-2 text-sm font-semibold text-on-surface hover:bg-surface-sand">Refresh</button></div></header>
      {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
      {state === "loading" && <p role="status" className="rounded-2xl bg-surface-card p-6 text-sm text-text-secondary">Loading bookings…</p>}
      {state === "error" && <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800"><p>Bookings could not be loaded.</p><button type="button" onClick={() => load(page, filter)} className="mt-3 font-semibold underline">Try again</button></div>}
      {state === "ready" && data?.bookings.length === 0 && <div className="rounded-2xl border border-dashed border-border-muted bg-surface-card p-8 text-center text-sm text-text-secondary">No bookings match this filter.</div>}
      {state === "ready" && data?.bookings.length > 0 && <>
        <div className="space-y-4">{data.bookings.map((booking) => <article key={booking.id} className="rounded-2xl border border-border-muted/60 bg-surface-card p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold text-on-surface">{booking.reference}</h2><p className="mt-1 text-sm text-text-secondary">{booking.hotelName} · {booking.customerName}</p></div><div className="flex flex-wrap gap-2"><span className="rounded-full bg-surface-sand px-3 py-1 text-xs font-semibold">{booking.bookingStatus.replaceAll("_", " ")}</span><span className="rounded-full bg-surface-sand px-3 py-1 text-xs font-semibold">Payment: {booking.paymentStatus.replaceAll("_", " ")}</span></div></div>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4"><div><dt className="text-xs text-text-secondary">Stay</dt><dd>{booking.checkIn || "—"} – {booking.checkOut || "—"}</dd></div><div><dt className="text-xs text-text-secondary">Occupancy</dt><dd>{booking.adults} adults{booking.children ? `, ${booking.children} children` : ""} · {booking.rooms} {booking.rooms === 1 ? "room" : "rooms"}</dd></div><div><dt className="text-xs text-text-secondary">Booking amount</dt><dd>{booking.amount !== null && booking.currency ? new Intl.NumberFormat("en-IN", { style: "currency", currency: booking.currency }).format(booking.amount) : "Unavailable"}</dd></div><div><dt className="text-xs text-text-secondary">Created</dt><dd>{booking.createdAt ? new Date(booking.createdAt).toLocaleString("en-IN") : "—"}</dd></div></dl>
          {booking.refund ? <div className="mt-4 rounded-xl border border-border-muted bg-surface-sand/50 p-4 text-sm"><p className="font-semibold">Refund: {booking.refund.status.replaceAll("_", " ")}</p><p className="mt-1">{booking.refund.amountPaise !== null && booking.refund.currency ? new Intl.NumberFormat("en-IN", { style: "currency", currency: booking.refund.currency }).format(booking.refund.amountPaise / 100) : "Amount unavailable"}</p>{booking.refund.failureDescription && <p role="status" className="mt-2 text-xs text-text-secondary">{booking.refund.failureDescription} Manual provider reconciliation may be required.</p>}{booking.refund.status === "creating" && <><p className="mt-2 text-xs text-text-secondary">Checking this state does not submit another refund. An expired request is moved to manual review.</p><button type="button" disabled={refundActingId !== null} onClick={() => refreshRefundStatus(booking)} className="mt-3 rounded-xl border border-border-muted px-4 py-2 text-sm font-semibold text-on-surface disabled:opacity-50">{refundActingId === booking.id ? "Checking…" : "Refresh refund status"}</button></>}</div> : booking.bookingStatus === "payment_verified" && booking.paymentStatus === "paid" ? <div className="mt-5 border-t border-border-muted/50 pt-4"><p className="text-sm font-semibold text-on-surface">Full refund before supplier booking</p><p className="mt-1 text-xs text-text-secondary">This action atomically cancels the local booking before the supplier request can start. It does not cancel a confirmed hotel reservation.</p><button type="button" disabled={refundActingId !== null} onClick={() => requestFullRefund(booking)} className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-800 disabled:opacity-50">{refundActingId === booking.id ? "Requesting refund…" : "Request full refund"}</button></div> : ["confirmed", "confirming", "needs_review"].includes(booking.bookingStatus) && booking.paymentStatus === "paid" ? <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">Refund unavailable: supplier cancellation or status reconciliation is required first.</p> : null}
          {booking.bookingStatus === "confirming" && <div className="mt-5 border-t border-border-muted/50 pt-4"><p className="text-sm font-semibold text-on-surface">Manual stale-booking reconciliation</p><p className="mt-1 text-xs text-text-secondary">The server checks staleness and supplier evidence. This action can only move an eligible booking to needs review.</p><div className="mt-3 flex flex-col gap-2 sm:flex-row"><input value={reasonById[booking.id] ?? ""} onChange={(event) => setReasonById((current) => ({ ...current, [booking.id]: event.target.value }))} maxLength={500} aria-label={`Reconciliation reason for ${booking.reference}`} placeholder="Reason for reconciliation" className="min-w-0 flex-1 rounded-xl border border-border-muted bg-white px-3 py-2 text-sm"/><button type="button" disabled={actingId !== null || !reasonById[booking.id]?.trim()} onClick={() => reconcile(booking.id)} className="rounded-xl border border-border-muted px-4 py-2 text-sm font-semibold text-on-surface disabled:opacity-50">{actingId === booking.id ? "Checking…" : "Review stale booking"}</button></div></div>}
        </article>)}</div>
        <footer className="mt-5 flex items-center justify-between text-sm"><span className="text-text-secondary">{data.pagination.total} bookings · Page {page} of {pageCount}</span><div className="flex gap-2"><button type="button" disabled={page <= 1 || state === "loading"} onClick={() => setPage((value) => value - 1)} className="rounded-lg border border-border-muted bg-surface-card px-3 py-1.5 disabled:opacity-50">Previous</button><button type="button" disabled={page >= pageCount || state === "loading"} onClick={() => setPage((value) => value + 1)} className="rounded-lg border border-border-muted bg-surface-card px-3 py-1.5 disabled:opacity-50">Next</button></div></footer>
      </>}
    </main>
  );
}
