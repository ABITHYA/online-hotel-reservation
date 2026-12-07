"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import HotelCard from "@/components/hotels/HotelCard";
import Footer from "@/components/layout/Footer";

function localDateAfter(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function Skeleton() {
  return <div aria-hidden="true" className="overflow-hidden rounded-2xl border border-border-muted bg-white"><div className="aspect-[16/10] animate-pulse bg-surface-sand"/><div className="space-y-3 p-5"><div className="h-3 w-1/3 animate-pulse rounded bg-surface-sand"/><div className="h-6 w-2/3 animate-pulse rounded bg-surface-sand"/><div className="h-12 animate-pulse rounded bg-surface-sand"/></div></div>;
}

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
  const [retry, setRetry] = useState(0);

  // Destination cards resolve their exact city name against LiteAPI; no guessed
  // place IDs or static hotel results are used.
  useEffect(() => {
    const controller = new AbortController();
    async function initialize() {
      const params = new URLSearchParams(window.location.search);
      const providedId = params.get("placeId");
      const requestedHotelId = params.get("hotelId");
      const requestedHotelName = (params.get("hotelName") || "").trim();
      const requestedName = (params.get("destination") || "").trim();
      const destination = requestedHotelName || requestedName || "Selected destination";
      const checkIn = params.get("checkIn") || localDateAfter(1);
      const checkOut = params.get("checkOut") || localDateAfter(2);
      const adults = Math.max(1, Math.min(24, Number(params.get("adults")) || 2));
      const roomCount = Math.min(4, Math.max(1, Number(params.get("roomCount") || params.get("rooms")) || 1));
      const rooms = Array.from({ length: roomCount }, (_, i) => ({
        adults: Math.floor(adults / roomCount) + (i < adults % roomCount ? 1 : 0),
        children: [],
      }));

      const allStays = !providedId && !requestedName && !requestedHotelId;
      if (checkIn < localDateAfter(0) || checkOut <= checkIn || rooms.some((room) => room.adults < 1 || room.adults > 6)) {
        setQuery({ destination, error: "Choose valid travel dates and at least one adult for every room." });
        return;
      }

      // No destination chosen ("Search all stays"): list stays across India
      if (allStays) {
        setQuery({ countryCode: "IN", destination: "India", allStays: true, checkIn, checkOut, rooms, nationality: params.get("nationality") || "IN" });
        return;
      }

      let placeId = providedId;
      if (!placeId && !requestedHotelId) {
        setQuery({ destination, resolving: true });
        try {
          const response = await fetch(`/api/hotels/destinations?q=${encodeURIComponent(requestedName)}`, { signal: controller.signal });
          const json = await response.json();
          if (!response.ok || !json.success) throw new Error(json.error?.message || "Destination lookup failed.");
          const normalized = requestedName.toLocaleLowerCase().replace(/,\s*india$/i, "").trim();
          const exact = (json.data?.destinations || []).find((item) => item.name?.toLocaleLowerCase() === normalized);
          if (!exact?.placeId) throw new Error(`We couldn’t find an exact match for ${requestedName}. Search for the city and choose a suggestion.`);
          placeId = exact.placeId;
        } catch (lookupError) {
          if (!controller.signal.aborted) setQuery({ destination, error: lookupError.message || "Could not resolve this destination." });
          return;
        }
      }

      if (!controller.signal.aborted) {
        setQuery({
          ...(requestedHotelId ? { hotelId: requestedHotelId, hotelName: requestedHotelName || requestedHotelId } : { placeId }),
          destination,
          checkIn,
          checkOut,
          rooms,
          nationality: params.get("nationality") || "IN",
        });
      }
    }
    initialize();
    return () => controller.abort();
  }, []);

  const body = useMemo(() => query?.placeId || query?.hotelId || query?.countryCode ? {
    ...query,
    allStays: undefined,
    destination: undefined,
    ...(query.hotelId ? { hotelIds: [query.hotelId] } : {}),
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

  useEffect(() => {
    if (!body) return undefined;
    const controller = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    setError("");
    fetch("/api/hotels/search", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    }).then(async (response) => {
      const json = await response.json();
      if (!response.ok || !json.success) throw new Error(json.error?.message || "We couldn’t load live hotel availability.");
      if (controller.signal.aborted) return;
      setHotels(Array.isArray(json.data?.hotels) ? json.data.hotels : []);
      setMeta(json.data?.meta || null);
    }).catch((requestError) => {
      if (requestError.name === "AbortError") return;
      setError(requestError.message || "A network issue interrupted your search.");
      setHotels([]);
      setMeta(null);
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [body, retry]);

  const staySearch = query?.placeId || query?.hotelId || query?.countryCode ? {
    ...(query.hotelId ? { hotelId: query.hotelId, hotelName: query.hotelName } : query.placeId ? { placeId: query.placeId } : {}),
    ...(query.allStays ? {} : { destination: query.destination }),
    checkIn: query.checkIn,
    checkOut: query.checkOut,
    adults: String(query.rooms.reduce((n, room) => n + room.adults, 0)),
    roomCount: String(query.rooms.length),
    rooms: String(query.rooms.length),
  } : {};

  return <div className="flex min-h-[70vh] flex-col">
    <div className="sticky top-16 z-30 border-b border-border-muted bg-surface-base/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between md:px-8">
        <div><p className="text-xs text-text-secondary">Your search</p><p className="mt-1 text-sm font-semibold text-on-surface">{query?.allStays ? "All stays in India" : query?.destination || "Choose your destination"}{query?.checkIn && ` · ${query.checkIn} – ${query.checkOut}`}{query?.rooms && ` · ${query.rooms.reduce((n, room) => n + room.adults, 0)} guests · ${query.rooms.length} room${query.rooms.length === 1 ? "" : "s"}`}</p></div>
        {body && <div className="flex items-center gap-2"><button type="button" onClick={() => setFilterOpen((value) => !value)} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border-muted bg-white px-4 text-sm font-semibold text-on-surface"><span className="material-symbols-outlined text-[18px]">tune</span>Filters</button><label className="flex min-h-11 items-center gap-2 rounded-full border border-border-muted bg-white px-4 text-sm"><span className="sr-only">Sort stays</span><span className="text-text-secondary">Sort</span><select value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }} className="max-w-36 bg-transparent font-semibold text-on-surface"><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option><option value="rating_desc">Guest rating</option><option value="stars_desc">Star category</option></select></label></div>}
      </div>
    </div>

    <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-8 md:px-8">
      {filterOpen && body && <section aria-label="Search filters" className="mb-6 grid gap-4 rounded-2xl border border-border-muted bg-white p-5 sm:grid-cols-2 lg:grid-cols-5">
        <label className="text-xs font-semibold text-text-secondary">Minimum total price<input type="number" min="0" value={minPrice} onChange={(event) => { setMinPrice(event.target.value); setPage(1); }} className="mt-2 h-11 w-full rounded-lg border border-border-muted px-3 text-sm text-on-surface" placeholder="No minimum"/></label>
        <label className="text-xs font-semibold text-text-secondary">Maximum total price<input type="number" min="0" value={maxPrice} onChange={(event) => { setMaxPrice(event.target.value); setPage(1); }} className="mt-2 h-11 w-full rounded-lg border border-border-muted px-3 text-sm text-on-surface" placeholder="No maximum"/></label>
        <label className="text-xs font-semibold text-text-secondary">Minimum guest rating<select value={minRating} onChange={(event) => { setMinRating(event.target.value); setPage(1); }} className="mt-2 h-11 w-full rounded-lg border border-border-muted bg-white px-3 text-sm text-on-surface"><option value="">Any rating</option><option value="7">7+</option><option value="8">8+</option><option value="9">9+</option></select></label>
        <label className="text-xs font-semibold text-text-secondary">Minimum star category<select value={minStars} onChange={(event) => { setMinStars(event.target.value); setPage(1); }} className="mt-2 h-11 w-full rounded-lg border border-border-muted bg-white px-3 text-sm text-on-surface"><option value="">Any category</option>{[2,3,4,5].map((n) => <option key={n} value={n}>{n} stars and above</option>)}</select></label>
        <label className="flex min-h-11 items-center gap-3 self-end text-sm text-on-surface"><input type="checkbox" checked={refundableOnly} onChange={(event) => { setRefundableOnly(event.target.checked); setPage(1); }} className="h-5 w-5 accent-primary"/>Refundable rates only</label>
      </section>}

      {!query && <div role="status" className="mx-auto max-w-xl rounded-2xl border border-border-muted bg-white p-8 text-center text-sm text-text-secondary">Preparing your search…</div>}
      {query?.resolving && <div role="status" className="mx-auto flex max-w-xl items-center gap-3 rounded-2xl border border-border-muted bg-white p-8 text-sm text-text-secondary"><span className="material-symbols-outlined animate-spin text-primary">progress_activity</span>Finding the exact LiteAPI destination for {query.destination}…</div>}
      {query?.error && <div role="alert" className="mx-auto max-w-xl rounded-2xl border border-amber-200 bg-white p-8 text-center"><h1 className="font-serif text-2xl text-on-surface">We couldn’t start that search</h1><p className="mt-2 text-sm text-text-secondary">{query.error}</p><Link href="/" className="mt-5 inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-white">Choose another destination</Link></div>}
      {body && <><div className="mb-6 flex items-end justify-between"><div><p className="text-xs font-semibold uppercase tracking-[.14em] text-primary">{query.hotelId ? "Hotel search" : query.allStays ? "All stays" : "Stays in"}</p><h1 className="mt-1 font-serif text-3xl font-medium text-on-surface md:text-4xl">{query.allStays ? "Stays across India" : query.destination}</h1><p className="mt-2 text-sm text-text-secondary">{meta ? `${meta.total} ${meta.total === 1 ? "stay" : "stays"} available ${query.checkIn} – ${query.checkOut}` : "Checking live availability"}</p></div>{query.allStays && <Link href="/#destinations" className="hidden text-sm font-semibold text-primary hover:underline sm:inline">Choose a destination →</Link>}</div>
        {loading && <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[0,1,2,3,4,5].map((x) => <Skeleton key={x}/>)}</div>}
        {!loading && error && <div role="alert" className="rounded-2xl border border-red-200 bg-white p-8 text-center"><span className="material-symbols-outlined text-3xl text-red-700">wifi_off</span><h2 className="mt-3 font-serif text-2xl text-on-surface">We couldn’t load stays</h2><p className="mt-2 text-sm text-text-secondary">{error}</p><button type="button" onClick={() => setRetry((value) => value + 1)} className="mt-5 min-h-11 rounded-full bg-primary px-5 text-sm font-semibold text-white">Try again</button></div>}
        {!loading && !error && hotels.length === 0 && <div className="rounded-2xl border border-border-muted bg-white p-10 text-center"><span className="material-symbols-outlined text-4xl text-primary">search_off</span><h2 className="mt-3 font-serif text-2xl text-on-surface">No available stays found</h2><p className="mt-2 text-sm text-text-secondary">Try different dates or another destination.</p><Link href="/" className="mt-5 inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-white">Change search</Link></div>}
        {!loading && !error && hotels.length > 0 && <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{hotels.map((hotel) => <HotelCard key={hotel.hotelId} hotel={hotel} search={staySearch}/>)}</div>}
        {!loading && !error && meta?.totalPages > 1 && <nav aria-label="Search results pages" className="mt-8 flex items-center justify-center gap-3"><button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)} className="min-h-11 rounded-full border border-border-muted px-4 text-sm disabled:opacity-40">Previous</button><span className="text-sm text-text-secondary">Page {meta.page} of {meta.totalPages}</span><button type="button" disabled={page >= meta.totalPages} onClick={() => setPage((value) => value + 1)} className="min-h-11 rounded-full border border-border-muted px-4 text-sm disabled:opacity-40">Next</button></nav>}
      </>}
    </main>
    <Footer />
  </div>;
}
