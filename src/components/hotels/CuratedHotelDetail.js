"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Footer from "@/components/layout/Footer";
import { findDestinations, searchHotels } from "@/lib/api/hotels";

const after = (days) => { const date = new Date(); date.setDate(date.getDate() + days); return date.toISOString().slice(0, 10); };
const cleanName = (value) => String(value || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "").replace(/(hotel|resort|spa|and|the)$/g, "");

export default function CuratedHotelDetail({ hotel }) {
  const router = useRouter();
  const [checkIn, setCheckIn] = useState(after(14));
  const [checkOut, setCheckOut] = useState(after(17));
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [matchedHotelId, setMatchedHotelId] = useState("");

  const findLiveInventory = async () => {
    setLoading(true); setMessage(""); setMatchedHotelId("");
    try {
      if (checkOut <= checkIn) throw new Error("Choose a check-out date after check-in.");
      const places = await findDestinations(`${hotel.destination}, India`);
      const candidates = places?.destinations || [];
      const place = candidates.find((item) => item.name?.toLowerCase() === hotel.destination.toLowerCase()) || candidates[0];
      if (!place?.placeId) throw new Error("Live destination search is not available right now.");
      const results = await searchHotels({
        placeId: place.placeId,
        destination: place.name,
        checkIn,
        checkOut,
        adults: 2,
        roomCount: 1,
        childAges: [],
        rooms: [{ adults: 2, children: [] }],
        nationality: "IN",
        page: 1,
        limit: 50,
        filters: {},
        sort: "price_asc",
      });
      const wanted = cleanName(hotel.name);
      const match = (results?.hotels || []).find((item) => cleanName(item.name) === wanted);
      if (!match?.hotelId) {
        setMessage("No exact LiteAPI property match with live room rates was returned for these dates. This catalogue entry is not bookable through the live supplier at this time.");
        return;
      }
      setMatchedHotelId(match.hotelId);
      setMessage("A matching LiteAPI property with live rates was found for these dates.");
    } catch (error) {
      setMessage(error.message || "Live availability could not be checked. Try again later.");
    } finally { setLoading(false); }
  };

  const openLiveHotel = () => {
    const params = new URLSearchParams({ checkIn, checkOut, adults: "2", rooms: "1", childAges: "[]" });
    router.push(`/hotels/${encodeURIComponent(matchedHotelId)}?${params.toString()}`);
  };

  return <div className="flex min-h-screen flex-col"><main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 md:px-8">
    <Link href={`/hotels?destination=${encodeURIComponent(hotel.destination)}`} className="text-sm font-semibold text-primary">← Back to {hotel.destination}</Link>
    <div className="mt-5 overflow-hidden rounded-2xl border border-border-muted bg-surface-card shadow-sm">
      <div className="grid md:grid-cols-[1fr_1.1fr]">
        <div className="min-h-64 bg-surface-sand md:min-h-96"><img src={hotel.imageUrl || "/hotel-fallback.svg"} alt={hotel.name} onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = "/hotel-fallback.svg"; }} className="h-full min-h-64 w-full object-cover md:min-h-96" /></div>
        <div className="p-6 md:p-8"><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">{hotel.destination} · {hotel.category}</p><h1 className="mt-3 font-serif text-3xl font-semibold">{hotel.name}</h1>
          <p className="mt-4 text-sm text-text-secondary">{hotel.description || "A real property included in Staylane’s curated catalogue. A detailed description has not yet been verified from an approved property source."}</p>
          <dl className="mt-6 space-y-3 border-t border-border-muted pt-5 text-sm"><div className="flex justify-between gap-4"><dt className="text-text-secondary">Address</dt><dd className="text-right">{hotel.address || "Not verified"}</dd></div><div className="flex justify-between gap-4"><dt className="text-text-secondary">Rating</dt><dd className="text-right">{hotel.rating ?? "Not verified"}</dd></div><div className="flex justify-between gap-4"><dt className="text-text-secondary">Amenities</dt><dd className="text-right">{hotel.amenities?.length ? hotel.amenities.join(", ") : "Not verified"}</dd></div><div className="flex justify-between gap-4"><dt className="text-text-secondary">Live price</dt><dd className="text-right">Checked for dates below</dd></div></dl>
          <a href={hotel.source.url} target="_blank" rel="noreferrer" className="mt-5 inline-block text-sm font-semibold text-primary underline">View property/operator source ↗</a>
        </div>
      </div>
      <section className="border-t border-border-muted bg-surface-sand/50 p-6 md:p-8" aria-labelledby="availability-heading"><div className="max-w-2xl"><h2 id="availability-heading" className="font-serif text-xl font-semibold">Check live availability</h2><p className="mt-2 text-sm text-text-secondary">The catalogue entry alone does not confirm a LiteAPI match. We’ll search the supplier and only continue if an exact property listing returns live rates.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]"><label className="text-xs font-semibold">Check-in<input type="date" min={after(1)} value={checkIn} onChange={(event) => setCheckIn(event.target.value)} className="mt-1 block w-full rounded-lg bg-white p-2.5 text-sm font-normal" /></label><label className="text-xs font-semibold">Check-out<input type="date" min={checkIn} value={checkOut} onChange={(event) => setCheckOut(event.target.value)} className="mt-1 block w-full rounded-lg bg-white p-2.5 text-sm font-normal" /></label><button type="button" onClick={findLiveInventory} disabled={loading} className="self-end rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{loading ? "Searching…" : "Check availability"}</button></div>
        {message && <p role="status" className="mt-4 rounded-xl border border-border-muted bg-white p-3 text-sm">{message}</p>}{matchedHotelId && <button type="button" onClick={openLiveHotel} className="mt-3 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white">View live room offers</button>}
      </div></section>
    </div>
  </main><Footer /></div>;
}
