"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

const STATUS_OPTIONS = [["", "All statuses"], ["open", "Open"], ["awaiting_customer", "Awaiting customer"], ["resolved", "Resolved"]];

async function fetchEnquiries(page, status, search) {
  const params = new URLSearchParams({ page: String(page), limit: "25" });
  if (status) params.set("status", status);
  if (search) params.set("q", search);
  const response = await fetch(`/api/admin/enquiries?${params}`, { cache: "no-store" });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success !== true) throw new Error(payload?.error?.message || "Could not load enquiries.");
  return payload.data;
}

function dateText(value) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export default function AdminEnquiriesPage() {
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [state, setState] = useState("loading");
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);

  const load = useCallback(async (signal) => {
    setState("loading");
    setError("");
    try {
      const result = await fetchEnquiries(page, status, search);
      if (!signal?.aborted) { setData(result); setState("ready"); }
    } catch (cause) {
      if (!signal?.aborted) { setError(cause.message || "Could not load enquiries."); setState("error"); }
    }
  }, [page, status, search]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => load(controller.signal), 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [load, refresh]);

  const pageCount = Math.max(1, Math.ceil((data?.pagination.total ?? 0) / (data?.pagination.limit ?? 25)));
  function submitSearch(event) { event.preventDefault(); setPage(1); setSearch(query.trim()); }

  return <section className="mx-auto w-full max-w-7xl">
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9f3c16]">Customer support</p><h1 className="mt-2 font-serif text-3xl font-semibold sm:text-4xl">Enquiries</h1><p className="mt-2 text-sm text-[#6f6962]">Review customer messages and keep case progress up to date.</p></div><button type="button" onClick={() => setRefresh((value) => value + 1)} className="rounded-xl border border-[#ded8d0] bg-white px-4 py-2 text-sm font-semibold hover:bg-[#f5f2ee]">Refresh</button></header>
    <form onSubmit={submitSearch} className="mb-5 grid gap-3 rounded-2xl border border-[#e3ded6] bg-white p-4 sm:grid-cols-[minmax(0,1fr)_190px_auto]"><label className="sr-only" htmlFor="enquiry-search">Search by customer name, email or submission ID</label><input id="enquiry-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, email or submission ID" maxLength={100} className="min-h-11 rounded-xl border border-[#ded8d0] px-3 text-sm"/><label className="sr-only" htmlFor="enquiry-status">Filter by status</label><select id="enquiry-status" value={status} onChange={(event) => { setPage(1); setStatus(event.target.value); }} className="min-h-11 rounded-xl border border-[#ded8d0] bg-white px-3 text-sm">{STATUS_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><button className="min-h-11 rounded-xl bg-[#282522] px-5 text-sm font-semibold text-white">Search</button></form>
    {error && <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}<button type="button" onClick={() => setRefresh((value) => value + 1)} className="ml-2 font-semibold underline">Try again</button></div>}
    {state === "loading" && <p role="status" className="rounded-2xl bg-white p-6 text-sm text-[#6f6962]">Loading enquiries…</p>}
    {state === "ready" && data?.enquiries.length === 0 && <div className="rounded-2xl border border-dashed border-[#d8d1c8] bg-white p-10 text-center"><span className="material-symbols-outlined text-4xl text-[#9f3c16]">inbox</span><p className="mt-3 font-semibold">No enquiries found</p><p className="mt-1 text-sm text-[#6f6962]">New customer submissions will appear here.</p></div>}
    {state === "ready" && data?.enquiries.length > 0 && <><div className="space-y-3">{data.enquiries.map((item) => <Link key={item.id} href={`/admin/enquiries/${encodeURIComponent(item.id)}`} className="block rounded-2xl border border-[#e3ded6] bg-white p-5 transition-shadow hover:shadow-md"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><p className="break-all text-[11px] font-semibold uppercase tracking-wide text-[#81776c]">{item.id}</p><h2 className="mt-1 font-serif text-xl font-semibold">{item.subject}</h2><p className="mt-1 text-sm text-[#625d57]">{item.name} · {item.email} · {item.phone}</p></div><span className="rounded-full bg-[#f6f3ef] px-3 py-1 text-xs font-semibold capitalize">{item.status.replaceAll("_", " ")}</span></div><div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#81776c]"><span>{item.enquiry_type.replaceAll("_", " ")}</span>{item.booking_id && <span>Booking ID: {item.booking_id}</span>}<span>{dateText(item.created_at)}</span></div><p className="mt-3 line-clamp-2 whitespace-pre-wrap text-sm leading-6 text-[#625d57]">{item.message}</p><p className="mt-3 text-xs font-semibold text-[#9f3c16]">Open enquiry →</p></Link>)}</div><footer className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm"><span className="text-[#6f6962]">{data.pagination.total} enquiries · Page {page} of {pageCount}</span><div className="flex gap-2"><button type="button" disabled={page <= 1 || state === "loading"} onClick={() => setPage((value) => value - 1)} className="min-h-10 rounded-lg border border-[#ded8d0] bg-white px-3 disabled:opacity-50">Previous</button><button type="button" disabled={page >= pageCount || state === "loading"} onClick={() => setPage((value) => value + 1)} className="min-h-10 rounded-lg border border-[#ded8d0] bg-white px-3 disabled:opacity-50">Next</button></div></footer></>}
  </section>;
}
