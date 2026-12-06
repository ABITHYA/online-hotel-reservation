"use client";

import { useState } from "react";

export default function AdminHotelsTable({ rows }) {
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("all");
  const cities = [...new Set(rows.map((hotel) => hotel.city).filter(Boolean))].sort();
  const filtered = rows.filter((hotel) => {
    const text = [hotel.name, hotel.city, hotel.country, hotel.address, hotel.supplier_hotel_id].join(" ").toLowerCase();
    return (!query || text.includes(query.toLowerCase())) && (city === "all" || hotel.city === city);
  });

  return <section className="overflow-hidden rounded-2xl border border-[#e5e0d8] bg-white shadow-sm">
    <div className="grid gap-3 border-b border-[#eeeae4] p-4 sm:grid-cols-[1fr_220px]"><label className="sr-only" htmlFor="hotel-search">Search hotels</label><input id="hotel-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search hotel, city, address, ID…" className="rounded-xl border border-[#ded8cf] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#c88770]"/><label className="sr-only" htmlFor="hotel-city">Filter hotels by city</label><select id="hotel-city" value={city} onChange={(event) => setCity(event.target.value)} className="rounded-xl border border-[#ded8cf] px-3 py-2.5 text-sm"><option value="all">All cities</option>{cities.map((name) => <option key={name} value={name}>{name}</option>)}</select></div>
    {filtered.length ? <div className="divide-y divide-[#f0ede8]">{filtered.map((hotel) => <article key={hotel.id} className="grid gap-4 p-4 sm:grid-cols-[100px_minmax(0,1fr)_auto] sm:items-center"><div className="aspect-[4/3] overflow-hidden rounded-xl bg-[#f1ede7]">{hotel.main_image ? <img src={hotel.main_image} alt="" className="h-full w-full object-cover" onError={(event) => { event.currentTarget.hidden = true; }} /> : <div className="flex h-full items-center justify-center text-xs text-[#898278]">No image</div>}</div><div className="min-w-0"><h2 className="truncate font-semibold">{hotel.name}</h2><p className="mt-1 text-sm text-[#706a63]">{[hotel.city, hotel.country].filter(Boolean).join(", ") || "Location not recorded"}</p><p className="mt-1 text-xs text-[#847d74]">{hotel.address || "Address unavailable"}</p><p className="mt-2 text-xs text-[#847d74]">{hotel.star_rating == null ? "Rating unavailable" : `${hotel.star_rating} stars`} · {hotel.supplier || "Supplier unavailable"} · ID {hotel.supplier_hotel_id}</p></div><details className="text-sm"><summary className="cursor-pointer whitespace-nowrap font-semibold text-[#9f3c16]">Details</summary><div className="mt-2 rounded-xl bg-[#f7f4f0] p-3 text-xs text-[#5f5952]"><p>Snapshot last synced: {hotel.last_synced_at ? new Date(hotel.last_synced_at).toLocaleString("en-IN") : "Not recorded"}</p>{hotel.details?.hotelDescription && <p className="mt-2 line-clamp-4">{hotel.details.hotelDescription}</p>}{Array.isArray(hotel.details?.facilities) && <p className="mt-2">{hotel.details.facilities.length} facility records</p>}</div></details></article>)}</div> : <p className="p-10 text-center text-sm text-[#777168]">No cached hotels match your search.</p>}
  </section>;
}
