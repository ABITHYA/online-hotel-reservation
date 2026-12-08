"use client";

import { useEffect, useState } from "react";

export default function AdminHotelsPage() {
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    fetch(`/api/admin/hotels?page=${page}`, { cache: "no-store", credentials: "same-origin" }).then(async (response) => {
      const result = await response.json();
      if (!response.ok || result.success !== true) throw new Error(result?.error?.message || "Could not load hotels.");
      if (active) setData(result.data);
    }).catch((cause) => { if (active) setError(cause.message); });
    return () => { active = false; };
  }, [page]);
  const pages = Math.max(1, Math.ceil((data?.pagination.total ?? 0) / (data?.pagination.limit ?? 25)));
  return <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 md:py-12"><header><p className="text-xs font-semibold uppercase tracking-widest text-primary">Administration</p><h1 className="mt-2 font-serif text-3xl font-semibold">Hotels</h1><p className="mt-2 text-sm text-text-secondary">Supplier catalog snapshots. Hotel activation and editing are not supported by the current database schema.</p></header>
    {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-red-800">{error}</p>}{!data && !error && <p role="status" className="mt-5">Loading hotels…</p>}
    {data && <><div className="mt-6 space-y-3">{data.hotels.map((hotel) => <article key={hotel.id} className="rounded-2xl border border-border-muted/60 bg-surface-card p-5"><h2 className="font-semibold">{hotel.name}</h2><p className="mt-1 text-sm text-text-secondary">{[hotel.city, hotel.country].filter(Boolean).join(", ") || hotel.address || "Location unavailable"}</p><p className="mt-2 text-xs text-text-secondary">Supplier: {hotel.supplier} · Rating: {hotel.star_rating ?? "—"} · Last synced: {hotel.last_synced_at ? new Date(hotel.last_synced_at).toLocaleString("en-IN") : "unknown"}</p></article>)}</div><footer className="mt-5 flex items-center justify-between text-sm"><span>{data.pagination.total} hotels · Page {page} of {pages}</span><div className="flex gap-2"><button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-lg border px-3 py-1.5 disabled:opacity-50">Previous</button><button disabled={page >= pages} onClick={() => setPage(page + 1)} className="rounded-lg border px-3 py-1.5 disabled:opacity-50">Next</button></div></footer></>}
  </main>;
}
