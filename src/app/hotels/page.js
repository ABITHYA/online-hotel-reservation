"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import HotelCard from "@/components/hotels/HotelCard";
import Footer from "@/components/layout/Footer";

function Skeleton() { return <div aria-hidden="true" className="overflow-hidden rounded-2xl border border-border-muted bg-white"><div className="aspect-[16/10] animate-pulse bg-surface-sand"/><div className="space-y-3 p-5"><div className="h-3 w-1/3 animate-pulse rounded bg-surface-sand"/><div className="h-6 w-2/3 animate-pulse rounded bg-surface-sand"/><div className="h-12 animate-pulse rounded bg-surface-sand"/></div></div>; }

export default function HotelsSearchPage() {
  const [query, setQuery] = useState(null);
  const [hotels, setHotels] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [minRating, setMinRating] = useState("");
  const [minStars, setMinStars] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [refundableOnly, setRefundableOnly] = useState(false);
  const [sort, setSort] = useState("price_asc");
  const [page, setPage] = useState(1);

  // Parse the client URL once so server rendering stays deterministic.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const placeId = params.get("placeId");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!placeId) { setQuery({ invalid: true }); return; }
    const adults = Math.max(1, Number(params.get("adults")) || 2);
    const roomCount = Math.min(4, Math.max(1, Number(params.get("roomCount")) || 1));
    const roomGroups = Array.from({ length: roomCount }, (_, i) => ({ adults: Math.max(1, Math.floor(adults / roomCount) + (i < adults % roomCount ? 1 : 0)), children: [] }));
    setQuery({ placeId, destination: params.get("destination") || "Selected destination", checkIn: params.get("checkIn") || "", checkOut: params.get("checkOut") || "", rooms: roomGroups });
  }, []);

  const body = useMemo(() => query && !query.invalid ? {
    ...query,
    page,
    limit: 20,
    sort,
    filters: {
      ...(minRating ? { minRating: Number(minRating) } : {}),
      ...(minStars ? { minStars: Number(minStars) } : {}),
      ...(minPrice ? { minPrice: Number(minPrice) } : {}),
      ...(maxPrice ? { maxPrice: Number(maxPrice) } : {}),
      ...(refundableOnly ? { refundableOnly: true } : {}),
    },
  } : null, [query, page, sort, minRating, minStars, minPrice, maxPrice, refundableOnly]);

  const runSearch = useCallback(async () => {
    if (!body) return;
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/hotels/search", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const json = await response.json();
      if (!response.ok || !json.success) throw new Error(json.error?.message || "We couldn’t load stays right now.");
      setHotels(Array.isArray(json.data?.hotels) ? json.data.hotels : []);
      setMeta(json.data?.meta || null);
    } catch (e) { setError(e.message || "A network issue interrupted your search."); setHotels([]); }
    finally { setLoading(false); }
  }, [body]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (body) runSearch(); }, [body, runSearch]);

  const staySearch = query && !query.invalid ? { checkIn: query.checkIn, checkOut: query.checkOut, adults: String(query.rooms.reduce((n, r) => n + r.adults, 0)), roomCount: String(query.rooms.length) } : {};
  return <div className="flex min-h-[70vh] flex-col">
    <div className="sticky top-16 z-30 border-b border-border-muted bg-surface-base/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between md:px-8">
        <div><p className="text-xs text-text-secondary">Your search</p><p className="mt-1 text-sm font-semibold text-on-surface">{query?.destination || "Choose your destination"}{query?.checkIn && ` · ${query.checkIn} – ${query.checkOut}`}{query?.rooms && ` · ${query.rooms.reduce((n, r) => n + r.adults, 0)} guests`}</p></div>
        <div className="flex items-center gap-2"><button type="button" onClick={() => setFilterOpen((v) => !v)} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border-muted bg-white px-4 text-sm font-semibold text-on-surface"><span className="material-symbols-outlined text-[18px]">tune</span>Filters</button><label className="flex min-h-11 items-center gap-2 rounded-full border border-border-muted bg-white px-4 text-sm"><span className="sr-only">Sort stays</span><span className="text-text-secondary">Sort</span><select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} className="max-w-36 bg-transparent font-semibold text-on-surface"><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option><option value="rating_desc">Guest rating</option><option value="stars_desc">Star category</option></select></label></div>
      </div>
    </div>

    <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-8 md:px-8">
      {filterOpen && <section aria-label="Search filters" className="mb-6 grid gap-4 rounded-2xl border border-border-muted bg-white p-5 sm:grid-cols-2 lg:grid-cols-5">
        <label className="text-xs font-semibold text-text-secondary">Minimum supplier rate<input type="number" min="0" value={minPrice} onChange={(e) => { setMinPrice(e.target.value); setPage(1); }} className="mt-2 h-11 w-full rounded-lg border border-border-muted px-3 text-sm text-on-surface" placeholder="No minimum"/></label>
        <label className="text-xs font-semibold text-text-secondary">Maximum supplier rate<input type="number" min="0" value={maxPrice} onChange={(e) => { setMaxPrice(e.target.value); setPage(1); }} className="mt-2 h-11 w-full rounded-lg border border-border-muted px-3 text-sm text-on-surface" placeholder="No maximum"/></label>
        <label className="text-xs font-semibold text-text-secondary">Minimum guest rating<select value={minRating} onChange={(e) => { setMinRating(e.target.value); setPage(1); }} className="mt-2 h-11 w-full rounded-lg border border-border-muted bg-white px-3 text-sm text-on-surface"><option value="">Any rating</option><option value="7">7+</option><option value="8">8+</option><option value="9">9+</option></select></label>
        <label className="text-xs font-semibold text-text-secondary">Minimum star category<select value={minStars} onChange={(e) => { setMinStars(e.target.value); setPage(1); }} className="mt-2 h-11 w-full rounded-lg border border-border-muted bg-white px-3 text-sm text-on-surface"><option value="">Any category</option>{[2,3,4,5].map((n) => <option key={n} value={n}>{n} stars and above</option>)}</select></label>
        <label className="flex min-h-11 items-center gap-3 self-end text-sm text-on-surface"><input type="checkbox" checked={refundableOnly} onChange={(e) => { setRefundableOnly(e.target.checked); setPage(1); }} className="h-5 w-5 accent-primary"/>Refundable rates only</label>
      </section>}

      {query?.invalid && <div className="mx-auto max-w-xl rounded-2xl border border-border-muted bg-white p-8 text-center"><span className="material-symbols-outlined text-4xl text-primary">travel_explore</span><h1 className="mt-3 font-serif text-3xl text-on-surface">Where would you like to go?</h1><p className="mt-2 text-sm text-text-secondary">Start a search to see live stays, available rates, and the details for your dates.</p><Link href="/" className="mt-5 inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-white">Search destinations</Link></div>}
      {query && !query.invalid && <><div className="mb-6 flex items-end justify-between"><div><p className="text-xs font-semibold uppercase tracking-[.14em] text-primary">Stays in</p><h1 className="mt-1 font-serif text-3xl font-medium text-on-surface md:text-4xl">{query.destination}</h1><p className="mt-2 text-sm text-text-secondary">{meta ? `${meta.total} ${meta.total === 1 ? "stay" : "stays"} found` : "Checking live availability"}</p></div></div>
        {loading && <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[0,1,2,3,4,5].map((x) => <Skeleton key={x}/>)}</div>}
        {!loading && error && <div role="alert" className="rounded-2xl border border-red-200 bg-white p-8 text-center"><span className="material-symbols-outlined text-3xl text-red-700">wifi_off</span><h2 className="mt-3 font-serif text-2xl text-on-surface">We couldn’t load stays</h2><p className="mt-2 text-sm text-text-secondary">{error}</p><button type="button" onClick={runSearch} className="mt-5 min-h-11 rounded-full bg-primary px-5 text-sm font-semibold text-white">Try again</button></div>}
        {!loading && !error && hotels.length === 0 && <div className="rounded-2xl border border-border-muted bg-white p-10 text-center"><span className="material-symbols-outlined text-4xl text-primary">search_off</span><h2 className="mt-3 font-serif text-2xl text-on-surface">No available stays found</h2><p className="mt-2 text-sm text-text-secondary">Try different dates or another destination.</p><Link href="/" className="mt-5 inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-white">Change search</Link></div>}
        {!loading && !error && hotels.length > 0 && <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{hotels.map((hotel) => <HotelCard key={hotel.hotelId} hotel={hotel} search={staySearch}/>)}</div>}
        {!loading && meta?.totalPages > 1 && <nav aria-label="Search results pages" className="mt-8 flex items-center justify-center gap-3"><button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="min-h-11 rounded-full border border-border-muted px-4 text-sm disabled:opacity-40">Previous</button><span className="text-sm text-text-secondary">Page {meta.page} of {meta.totalPages}</span><button disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)} className="min-h-11 rounded-full border border-border-muted px-4 text-sm disabled:opacity-40">Next</button></nav>}
      </>}
    </main>
    <Footer />
  </div>;
}
