"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import HotelCard from "@/components/hotels/HotelCard";
import FilterDrawer from "@/components/hotels/FilterDrawer";
import Footer from "@/components/layout/Footer";
import { searchHotels } from "@/lib/api/hotels";

function HotelsSearchContent() {
  const params = useSearchParams();
  const query = params.toString();
  const [results, setResults] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [reload, setReload] = useState(0);
  const search = useMemo(() => {
    const p = new URLSearchParams(query);
    let childAges = [];
    try { childAges = JSON.parse(p.get("childAges") || "[]").filter((age) => Number.isInteger(age) && age >= 0 && age <= 17).slice(0, 4); } catch {}
    const pageValue = Number(p.get("page") || 1);
    return { placeId: p.get("placeId"), destination: p.get("destination") || "Your destination", checkIn: p.get("checkIn"), checkOut: p.get("checkOut"), adults: Number(p.get("adults") || 2), roomCount: Number(p.get("rooms") || 1), childAges, page: Number.isInteger(pageValue) && pageValue > 0 ? pageValue : 1 };
  }, [query]);
  const { filters, sort } = useMemo(() => {
    const p = new URLSearchParams(query);
    const parsed = {};
    for (const key of ["minStars", "minRating", "minPrice", "maxPrice"]) {
      const value = Number(p.get(key));
      if (p.has(key) && Number.isFinite(value)) parsed[key] = value;
    }
    if (p.get("refundableOnly") === "true") parsed.refundableOnly = true;
    const requestedSort = p.get("sort");
    return { filters: parsed, sort: ["price_asc", "price_desc", "rating_desc", "stars_desc"].includes(requestedSort) ? requestedSort : "price_asc" };
  }, [query]);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true); setError("");
      if (!search.placeId || !search.checkIn || !search.checkOut) {
        setResults([]); setMeta(null); setLoading(false); setError("Start by choosing a destination and travel dates."); return;
      }
      try {
        const data = await searchHotels({ placeId: search.placeId, checkIn: search.checkIn, checkOut: search.checkOut, rooms: Array.from({ length: search.roomCount }, () => ({ adults: search.adults, children: search.childAges })), nationality: "IN", page: search.page, limit: 24, filters, sort }, controller.signal);
        setResults(Array.isArray(data?.hotels) ? data.hotels : []); setMeta(data?.meta || null);
      } catch (err) {
        if (err.name !== "AbortError") { setResults([]); setError(err.message || "Could not load stays. Please try again."); }
      } finally { if (!controller.signal.aborted) setLoading(false); }
    }
    load();
    return () => controller.abort();
  }, [search, filters, sort, reload]);

  const updateUrl = (nextFilters, nextSort, page = 1) => {
    const p = new URLSearchParams(query);
    p.set("sort", nextSort);
    p.set("page", String(page));
    Object.entries(nextFilters).forEach(([key, value]) => value === undefined || value === false ? p.delete(key) : p.set(key, String(value)));
    window.history.replaceState(null, "", `/hotels?${p.toString()}`);
  };
  const applyFilters = (value) => updateUrl(value, sort);

  return <div className="flex flex-col w-full min-h-screen">
    <div className="sticky top-16 z-30 bg-surface-base/95 backdrop-blur-md border-b border-border-muted/50 px-4 md:px-8 py-3"><div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div><p className="font-semibold text-sm">{search.destination}</p><p className="text-xs text-text-secondary">{search.checkIn || "Choose dates"} → {search.checkOut || "Choose dates"} · {search.adults} adults{search.childAges.length ? `, ${search.childAges.length} children per room` : ""} · {search.roomCount} {search.roomCount === 1 ? "room" : "rooms"}</p></div>
      <div className="flex gap-2 items-center"><button type="button" onClick={()=>setIsFilterOpen(true)} className="px-4 py-2 rounded-xl bg-surface-card border border-border-muted text-sm font-semibold">Filters{Object.keys(filters).filter(k=>filters[k]).length ? ` (${Object.keys(filters).filter(k=>filters[k]).length})` : ""}</button><label className="text-sm">Sort <select value={sort} onChange={(e)=>updateUrl(filters,e.target.value)} className="ml-1 p-2 rounded-lg bg-surface-card border border-border-muted"><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option><option value="rating_desc">Guest rating</option><option value="stars_desc">Hotel stars</option></select></label></div>
    </div></div>
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-6 w-full flex flex-col gap-6 flex-1">
      <div className="flex items-end justify-between"><div><h1 className="font-serif text-2xl md:text-3xl font-semibold">Stays in {search.destination}</h1><p className="text-sm text-text-secondary mt-1">{loading ? "Checking live availability…" : `${meta?.total ?? results.length} stays available`}</p></div></div>
      {loading && <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" aria-label="Loading stays">{[1,2,3].map((n)=><div key={n} className="animate-pulse h-80 rounded-2xl bg-surface-sand" />)}</div>}
      {!loading && error && <div role="alert" className="rounded-2xl border border-border-muted p-8 text-center"><p className="font-semibold">{error}</p>{search.placeId && <button onClick={()=>setReload((n)=>n+1)} className="mt-4 px-4 py-2 rounded-lg bg-primary text-white">Try again</button>}</div>}
      {!loading && !error && !results.length && <div className="rounded-2xl bg-surface-sand p-10 text-center"><h2 className="font-serif text-xl">No stays match this search</h2><p className="mt-2 text-sm text-text-secondary">Try changing your dates or clearing filters.</p><button onClick={()=>applyFilters({})} className="mt-4 font-semibold text-primary">Clear filters</button></div>}
      {!loading && results.length > 0 && <><div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">{results.map((hotel)=><HotelCard key={hotel.hotelId || hotel.id} hotel={hotel} searchQuery={query} />)}</div>{meta?.totalPages > 1 && <nav aria-label="Hotel results pages" className="flex items-center justify-center gap-4 py-3"><button type="button" disabled={search.page <= 1 || loading} onClick={() => updateUrl(filters, sort, search.page - 1)} className="rounded-xl border border-border-muted bg-surface-card px-4 py-2 text-sm font-semibold disabled:opacity-40">Previous</button><span className="text-sm text-text-secondary">Page {search.page} of {meta.totalPages}</span><button type="button" disabled={search.page >= meta.totalPages || loading} onClick={() => updateUrl(filters, sort, search.page + 1)} className="rounded-xl border border-border-muted bg-surface-card px-4 py-2 text-sm font-semibold disabled:opacity-40">Next</button></nav>}</>}
    </div>
    <FilterDrawer key={isFilterOpen ? JSON.stringify(filters) : "closed"} isOpen={isFilterOpen} onClose={()=>setIsFilterOpen(false)} onApply={applyFilters} initialFilters={filters}/><Footer />
  </div>;
}

export default function HotelsSearchPage() { return <Suspense fallback={<div className="p-8">Loading stays…</div>}><HotelsSearchContent /></Suspense>; }
