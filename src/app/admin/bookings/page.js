"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

const statuses = ["", "pending_payment", "payment_verified", "confirming", "confirmed", "completed", "failed", "needs_review", "cancelled"];

async function requestBookings(page, status, search) {
  const query = new URLSearchParams({ page: String(page) });
  if (status) query.set("status", status);
  if (search) query.set("q", search);
  const response = await fetch(`/api/admin/bookings?${query}`, { credentials: "same-origin", cache: "no-store" });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success !== true) throw new Error(payload?.error?.message || "Could not load bookings.");
  return payload.data;
}

export default function AdminBookingsPage() {
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("");
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [state, setState] = useState("loading");
  const [error, setError] = useState("");
  const [reasonById, setReasonById] = useState({});
  const [actingId, setActingId] = useState(null);
  const load = useCallback(async (requestedPage = page, requestedFilter = filter, requestedSearch = search) => {
    setState("loading");
    setError("");
    try { setData(await requestBookings(requestedPage, requestedFilter, requestedSearch)); setState("ready"); }
    catch (cause) { setError(cause.message); setState("error"); }
  }, [filter, page, search]);
  useEffect(() => {
    let active = true;
    requestBookings(page, filter, search)
      .then((result) => { if (active) { setData(result); setState("ready"); setError(""); } })
      .catch((cause) => { if (active) { setError(cause.message); setState("error"); } });
    return () => { active = false; };
  }, [page, filter, search]);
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

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 md:py-12">
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Administration</p><h1 className="mt-2 font-serif text-3xl font-semibold text-on-surface sm:text-4xl">Bookings</h1><p className="mt-2 text-sm text-text-secondary">Search by booking reference or ID. Payment state is managed separately from booking status.</p></div><div className="flex flex-wrap gap-2"><form onSubmit={(event) => { event.preventDefault(); setPage(1); setSearch(searchInput.trim()); }} className="flex gap-2"><input aria-label="Search booking reference or ID" value={searchInput} maxLength={100} onChange={(event) => setSearchInput(event.target.value)} placeholder="Reference or booking ID" className="max-w-56 rounded-xl border border-border-muted bg-surface-card px-3 py-2 text-sm"/><button className="rounded-xl border border-border-muted px-3 py-2 text-sm font-semibold">Search</button></form><select aria-label="Filter bookings by status" value={filter} onChange={(event) => { setPage(1); setFilter(event.target.value); }} className="rounded-xl border border-border-muted bg-surface-card px-3 py-2 text-sm"><option value="">All statuses</option>{statuses.slice(1).map((status) => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}</select><button type="button" onClick={() => load(page, filter, search)} className="rounded-xl border border-border-muted/60 bg-surface-card px-4 py-2 text-sm font-semibold text-on-surface hover:bg-surface-sand">Refresh</button></div></header>
      {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
      {state === "loading" && <p role="status" className="rounded-2xl bg-surface-card p-6 text-sm text-text-secondary">Loading bookings…</p>}
      {state === "error" && <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800"><p>Bookings could not be loaded.</p><button type="button" onClick={() => load(page, filter)} className="mt-3 font-semibold underline">Try again</button></div>}
      {state === "ready" && data?.bookings.length === 0 && <div className="rounded-2xl border border-dashed border-border-muted bg-surface-card p-8 text-center text-sm text-text-secondary">No bookings match this filter.</div>}
      {state === "ready" && data?.bookings.length > 0 && <>
        <div className="space-y-4">{data.bookings.map((booking) => <article key={booking.id} className="rounded-2xl border border-border-muted/60 bg-surface-card p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold text-on-surface"><Link href={`/admin/bookings/${encodeURIComponent(booking.id)}`} className="text-primary hover:underline">{booking.reference}</Link></h2><p className="mt-1 text-sm text-text-secondary">{booking.hotelName} · {booking.roomName} · {booking.customerName}</p></div><div className="flex flex-wrap gap-2"><span className="rounded-full bg-surface-sand px-3 py-1 text-xs font-semibold">{booking.bookingStatus.replaceAll("_", " ")}</span><span className="rounded-full bg-surface-sand px-3 py-1 text-xs font-semibold">Payment: {booking.paymentStatus.replaceAll("_", " ")}</span></div></div>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4"><div><dt className="text-xs text-text-secondary">Stay</dt><dd>{booking.checkIn || "—"} – {booking.checkOut || "—"}</dd></div><div><dt className="text-xs text-text-secondary">Occupancy</dt><dd>{booking.adults} adults{booking.children ? `, ${booking.children} children` : ""} · {booking.rooms} {booking.rooms === 1 ? "room" : "rooms"}</dd></div><div><dt className="text-xs text-text-secondary">Amount</dt><dd>{booking.currency || ""} {booking.amount?.toLocaleString("en-IN") ?? "—"}</dd></div><div><dt className="text-xs text-text-secondary">Created</dt><dd>{booking.createdAt ? new Date(booking.createdAt).toLocaleString("en-IN") : "—"}</dd></div></dl>
          {booking.bookingStatus === "confirming" && <div className="mt-5 border-t border-border-muted/50 pt-4"><p className="text-sm font-semibold text-on-surface">Manual stale-booking reconciliation</p><p className="mt-1 text-xs text-text-secondary">The server checks staleness and supplier evidence. This action can only move an eligible booking to needs review.</p><div className="mt-3 flex flex-col gap-2 sm:flex-row"><input value={reasonById[booking.id] ?? ""} onChange={(event) => setReasonById((current) => ({ ...current, [booking.id]: event.target.value }))} maxLength={500} aria-label={`Reconciliation reason for ${booking.reference}`} placeholder="Reason for reconciliation" className="min-w-0 flex-1 rounded-xl border border-border-muted bg-white px-3 py-2 text-sm"/><button type="button" disabled={actingId !== null || !reasonById[booking.id]?.trim()} onClick={() => reconcile(booking.id)} className="rounded-xl border border-border-muted px-4 py-2 text-sm font-semibold text-on-surface disabled:opacity-50">{actingId === booking.id ? "Checking…" : "Review stale booking"}</button></div></div>}
        </article>)}</div>
        <footer className="mt-5 flex items-center justify-between text-sm"><span className="text-text-secondary">{data.pagination.total} bookings · Page {page} of {pageCount}</span><div className="flex gap-2"><button type="button" disabled={page <= 1 || state === "loading"} onClick={() => setPage((value) => value - 1)} className="rounded-lg border border-border-muted bg-surface-card px-3 py-1.5 disabled:opacity-50">Previous</button><button type="button" disabled={page >= pageCount || state === "loading"} onClick={() => setPage((value) => value + 1)} className="rounded-lg border border-border-muted bg-surface-card px-3 py-1.5 disabled:opacity-50">Next</button></div></footer>
      </>}
    </main>
  );
}
