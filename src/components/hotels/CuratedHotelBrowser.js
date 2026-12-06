"use client";

import { useState } from "react";
import Link from "next/link";
import Footer from "@/components/layout/Footer";
import HotelCard from "@/components/hotels/HotelCard";
import { getCuratedHotels } from "@/lib/data/curatedHotels";

const PAGE_SIZE = 9;

export default function CuratedHotelBrowser({ destination }) {
  const hotels = getCuratedHotels(destination);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [ratedOnly, setRatedOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState("");
  const [amenity, setAmenity] = useState("");
  const [sort, setSort] = useState("recommended");
  const [visible, setVisible] = useState(PAGE_SIZE);

  const categories = [...new Set(hotels.map((hotel) => hotel.category))].sort();
  const amenities = [...new Set(hotels.flatMap((hotel) => hotel.amenities || []))].sort();
  const hasPrices = hotels.some((hotel) => Number.isFinite(hotel.price?.amount));
  const hasRatings = hotels.some((hotel) => Number.isFinite(hotel.rating));

  const words = query.trim().toLowerCase();
  const filtered = hotels.filter((hotel) => {
    const matchesQuery = !words || `${hotel.name} ${hotel.address || ""} ${hotel.category}`.toLowerCase().includes(words);
    const matchesCategory = category === "all" || hotel.category === category;
    const matchesRating = !ratedOnly || (Number.isFinite(hotel.rating) && hotel.rating >= 4);
    const matchesPrice = !maxPrice || (Number.isFinite(hotel.price?.amount) && hotel.price.amount <= Number(maxPrice));
    const matchesAmenity = !amenity || (hotel.amenities || []).includes(amenity);
    return matchesQuery && matchesCategory && matchesRating && matchesPrice && matchesAmenity;
  });
  if (sort === "name") filtered.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "category") filtered.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
  if (sort === "rating") filtered.sort((a, b) => (b.rating || -1) - (a.rating || -1));
  if (sort === "price") filtered.sort((a, b) => (a.price?.amount ?? Infinity) - (b.price?.amount ?? Infinity));

  return <div className="flex min-h-screen flex-col">
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 md:px-8">
      <nav aria-label="Breadcrumb" className="mb-5 text-sm text-text-secondary"><Link href="/" className="hover:text-primary">Explore stays</Link><span className="mx-2">/</span><span>{destination}</span></nav>
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Curated Indian hotel catalogue</p><h1 className="mt-2 font-serif text-3xl font-semibold">Stays in {destination}</h1><p className="mt-2 text-sm text-text-secondary">{filtered.length} of {hotels.length} listed properties. Supplier availability and prices are checked separately.</p></div>
        <Link href="/" className="text-sm font-semibold text-primary">Search dates and live inventory →</Link>
      </div>

      <section aria-label="Filter catalogue hotels" className="mt-6 grid gap-3 rounded-2xl border border-border-muted bg-surface-card p-4 sm:grid-cols-2 lg:grid-cols-6">
        <label className="text-xs font-semibold text-text-secondary lg:col-span-2">Search this destination<input value={query} onChange={(event) => { setQuery(event.target.value); setVisible(PAGE_SIZE); }} placeholder="Hotel or area" className="mt-1 block w-full rounded-lg bg-surface-sand p-2.5 text-sm font-normal text-on-surface" /></label>
        <label className="text-xs font-semibold text-text-secondary">Property type<select value={category} onChange={(event) => { setCategory(event.target.value); setVisible(PAGE_SIZE); }} className="mt-1 block w-full rounded-lg bg-surface-sand p-2.5 text-sm font-normal text-on-surface"><option value="all">All types</option>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="text-xs font-semibold text-text-secondary">Sort<select value={sort} onChange={(event) => setSort(event.target.value)} className="mt-1 block w-full rounded-lg bg-surface-sand p-2.5 text-sm font-normal text-on-surface"><option value="recommended">Featured order</option><option value="name">Name</option><option value="category">Property type</option><option value="rating" disabled={!hasRatings}>Rating (verified)</option><option value="price" disabled={!hasPrices}>Price (live)</option></select></label>
        <label className={`flex items-center gap-2 self-end rounded-lg bg-surface-sand p-2.5 text-xs font-semibold ${hasRatings ? "" : "text-text-secondary"}`}><input type="checkbox" checked={ratedOnly} disabled={!hasRatings} onChange={(event) => setRatedOnly(event.target.checked)} />Rated 4+{!hasRatings && " (not supplied)"}</label>
        <label className={`text-xs font-semibold text-text-secondary ${hasPrices ? "" : "opacity-60"}`}>Max price / night<input type="number" min="0" value={maxPrice} disabled={!hasPrices} onChange={(event) => setMaxPrice(event.target.value)} placeholder={hasPrices ? "Any" : "Live rate needed"} className="mt-1 block w-full rounded-lg bg-surface-sand p-2.5 text-sm font-normal text-on-surface disabled:cursor-not-allowed" /></label>
        <label className={`text-xs font-semibold text-text-secondary ${amenities.length ? "" : "opacity-60"}`}>Amenity<select value={amenity} disabled={!amenities.length} onChange={(event) => setAmenity(event.target.value)} className="mt-1 block w-full rounded-lg bg-surface-sand p-2.5 text-sm font-normal text-on-surface disabled:cursor-not-allowed"><option value="">Any amenity{!amenities.length ? " (not supplied)" : ""}</option>{amenities.map((item) => <option key={item}>{item}</option>)}</select></label>
      </section>

      {!hotels.length ? <p className="mt-8 rounded-2xl bg-surface-sand p-8 text-center">No curated properties are listed for {destination} yet.</p> : filtered.length ? <>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{filtered.slice(0, visible).map((hotel) => <HotelCard key={hotel.id} hotel={{ ...hotel, curated: true, city: hotel.destination, location: hotel.destination }} />)}</div>
        {visible < filtered.length && <div className="mt-7 text-center"><button type="button" onClick={() => setVisible((count) => count + PAGE_SIZE)} className="rounded-xl border border-border-muted bg-surface-card px-5 py-3 text-sm font-semibold hover:border-primary">Load more stays</button></div>}
      </> : <p className="mt-8 rounded-2xl bg-surface-sand p-8 text-center">No properties match these filters. Clear filters or search another term.</p>}
      <p className="mt-8 text-xs leading-5 text-text-secondary">Catalogue entries are for discovery. No live rate, room availability, rating, address, amenity, or supplier match is shown unless a provider supplies and verifies it for your search.</p>
    </main>
    <Footer />
  </div>;
}
