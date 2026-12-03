"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { findDestinations } from "@/lib/api/hotels";
import { buildHotelSearchParams, findMatchingDestination, hasValidDestinationSelection } from "@/lib/search/destinationSelection.mjs";

const dateAfter = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

function HeroSearchForm({ initialDestination = "" }) {
  const router = useRouter();
  const [destination, setDestination] = useState(initialDestination);
  const [place, setPlace] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [autoSelectQuery, setAutoSelectQuery] = useState(initialDestination);
  const [checkIn, setCheckIn] = useState(dateAfter(14));
  const [checkOut, setCheckOut] = useState(dateAfter(17));
  const [adults, setAdults] = useState(2);
  const [rooms, setRooms] = useState(1);
  const [children, setChildren] = useState([]);
  const [loadingPlaces, setLoadingPlaces] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");

  const navigateToHotels = useCallback((selectedPlace) => {
    if (!hasValidDestinationSelection(selectedPlace, selectedPlace?.name || "")) return;
    const params = buildHotelSearchParams(selectedPlace, { checkIn, checkOut, adults, rooms, children });
    setSearching(true);
    router.push(`/hotels?${params.toString()}`);
  }, [router, checkIn, checkOut, adults, rooms, children]);

  useEffect(() => {
    if (place || destination.trim().length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoadingPlaces(true);
      try {
        const result = await findDestinations(destination.trim(), controller.signal);
        const matches = result?.destinations || [];
        const selected = findMatchingDestination(matches, autoSelectQuery);
        if (selected) {
          setPlace(selected);
          setDestination(selected.name);
          setSuggestions([]);
          setAutoSelectQuery("");
          setError("");
          navigateToHotels(selected);
        } else {
          setSuggestions(matches);
        }
      } catch (err) {
        if (err.name !== "AbortError") setSuggestions([]);
      } finally {
        setLoadingPlaces(false);
      }
    }, 350);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [destination, place, autoSelectQuery, navigateToHotels]);

  const tomorrow = useMemo(() => dateAfter(1), []);
  const submit = (event) => {
    event.preventDefault();
    setError("");
    if (!hasValidDestinationSelection(place, destination)) return setError("Choose a destination from the suggestions.");
    if (!checkIn || checkIn < tomorrow) return setError("Check-in must be a future date.");
    if (!checkOut || checkOut <= checkIn) return setError("Check-out must be after check-in.");
    const nights = (Date.parse(`${checkOut}T00:00:00Z`) - Date.parse(`${checkIn}T00:00:00Z`)) / 86400000;
    if (nights > 30) return setError("Choose a stay of 30 nights or fewer.");
    navigateToHotels(place);
  };

  return (
    <div id="hotel-search" className="scroll-mt-24 rounded-3xl border border-border-muted/60 bg-surface-card p-4 shadow-[0_18px_50px_rgba(28,26,24,0.08)] md:p-6 lg:p-7">
      <form onSubmit={submit} className="grid grid-cols-1 gap-2.5 md:grid-cols-2 md:gap-3 lg:grid-cols-[1.5fr_1fr_1fr_0.8fr_0.8fr_0.8fr_auto]">
        <div className="relative min-w-0 rounded-xl bg-surface-sand p-3 transition-shadow focus-within:ring-2 focus-within:ring-primary/30">
          <label htmlFor="destination" className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">Destination</label>
          <input id="destination" value={destination} onChange={(e) => { setDestination(e.target.value); setPlace(null); setSuggestions([]); setAutoSelectQuery(""); setError(""); }} placeholder="City or destination" autoComplete="off" className="block bg-transparent font-medium text-sm outline-none w-full" />
          {(suggestions.length > 0 || loadingPlaces) && <div className="absolute left-0 right-0 top-full z-40 mt-1 max-h-56 overflow-auto rounded-xl bg-white shadow-xl border border-border-muted">
            {loadingPlaces && <p className="p-3 text-sm text-text-secondary">Finding destinations…</p>}
            {suggestions.map((item) => <button key={item.placeId} type="button" onClick={() => { setPlace(item); setDestination(item.name); setSuggestions([]); setAutoSelectQuery(""); setError(""); navigateToHotels(item); }} className="block w-full text-left p-3 hover:bg-surface-sand text-sm">
              <span className="block font-semibold">{item.name}</span><span className="text-xs text-text-secondary">{item.address}</span>
            </button>)}
          </div>}
        </div>
        <div className="bg-surface-sand rounded-xl p-3"><label htmlFor="checkin" className="text-[11px] font-semibold text-text-secondary uppercase">Check-in</label><input id="checkin" type="date" min={tomorrow} value={checkIn} onChange={(e) => setCheckIn(e.target.value)} className="block bg-transparent w-full text-sm" required /></div>
        <div className="bg-surface-sand rounded-xl p-3"><label htmlFor="checkout" className="text-[11px] font-semibold text-text-secondary uppercase">Check-out</label><input id="checkout" type="date" min={checkIn || tomorrow} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className="block bg-transparent w-full text-sm" required /></div>
        <div className="bg-surface-sand rounded-xl p-3"><label htmlFor="adults" className="text-[11px] font-semibold text-text-secondary uppercase">Adults / room</label><select id="adults" value={adults} onChange={(e) => setAdults(Number(e.target.value))} className="block bg-transparent w-full text-sm">{[1,2,3,4,5,6].map((n)=><option key={n} value={n}>{n} {n===1?"adult":"adults"}</option>)}</select></div>
        <div className="bg-surface-sand rounded-xl p-3"><label htmlFor="rooms" className="text-[11px] font-semibold text-text-secondary uppercase">Rooms</label><select id="rooms" value={rooms} onChange={(e) => setRooms(Number(e.target.value))} className="block bg-transparent w-full text-sm">{[1,2,3,4].map((n)=><option key={n} value={n}>{n} {n===1?"room":"rooms"}</option>)}</select></div>
        <div className="bg-surface-sand rounded-xl p-3"><label htmlFor="child-count" className="text-[11px] font-semibold text-text-secondary uppercase">Children</label><select id="child-count" value={children.length} onChange={(e)=>setChildren(Array.from({length:Number(e.target.value)},(_,index)=>children[index]??5))} className="block bg-transparent w-full text-sm">{[0,1,2,3,4].map((n)=><option key={n} value={n}>{n}</option>)}</select></div>
        {children.map((age,index)=><div key={index} className="bg-surface-sand rounded-xl p-3"><label htmlFor={`child-age-${index}`} className="text-[11px] font-semibold text-text-secondary uppercase">Child {index+1} age</label><select id={`child-age-${index}`} value={age} onChange={(e)=>setChildren((items)=>items.map((item,i)=>i===index?Number(e.target.value):item))} className="block bg-transparent w-full text-sm">{Array.from({length:18},(_,n)=><option key={n} value={n}>{n} years</option>)}</select></div>)}
        <button disabled={searching} type="submit" className="h-full min-h-12 rounded-xl bg-primary px-6 text-sm font-semibold text-white shadow-sm transition-all hover:bg-primary-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60">{searching ? "Searching…" : "Search stays"}</button>
      </form>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <p className="text-xs text-text-secondary text-center">Prices and availability are confirmed with the hotel supplier for your dates.</p>
    </div>
  );
}

export default function HeroSearch(props) {
  const searchParams = useSearchParams();
  const destination = searchParams.get("destination")?.trim() || props.initialDestination || "";
  const destinationRequest = searchParams.get("destinationRequest") || "";
  return <HeroSearchForm key={`${destination}:${destinationRequest}`} initialDestination={destination} />;
}
