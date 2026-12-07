"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const dateAfter = (days) => { const d = new Date(); d.setDate(d.getDate() + days); const y=d.getFullYear(); const m=String(d.getMonth()+1).padStart(2,"0"); const day=String(d.getDate()).padStart(2,"0"); return `${y}-${m}-${day}`; };

export default function HeroSearch() {
  const router = useRouter();
  const rootRef = useRef(null);
  const [query, setQuery] = useState("");
  const [place, setPlace] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [searchingPlaces, setSearchingPlaces] = useState(false);
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [adults, setAdults] = useState(2);
  const [rooms, setRooms] = useState(1);
  const [picker, setPicker] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      if (query.trim().length < 2 || place?.name === query) { setSuggestions([]); setSearchingPlaces(false); return; }
      setSearchingPlaces(true);
      try {
        const encodedQuery = encodeURIComponent(query.trim());
        const [placesResult, hotelsResult] = await Promise.allSettled([
          fetch(`/api/hotels/destinations?q=${encodedQuery}`, { signal: controller.signal }).then((res) => res.json()),
          fetch(`/api/hotels/names?q=${encodedQuery}`, { signal: controller.signal }).then((res) => res.json()),
        ]);
        if (controller.signal.aborted) return;
        const destinations = placesResult.status === "fulfilled" && placesResult.value?.success
          ? (placesResult.value.data?.destinations || []).map((item) => ({ ...item, type: "destination" }))
          : [];
        const hotels = hotelsResult.status === "fulfilled" && hotelsResult.value?.success
          ? (hotelsResult.value.data?.hotels || []).map((item) => ({ ...item, type: "hotel" }))
          : [];
        setSuggestions([...hotels, ...destinations]);
      } catch (e) { if (e.name !== "AbortError") setSuggestions([]); }
      finally { if (!controller.signal.aborted) setSearchingPlaces(false); }
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, place]);

  useEffect(() => {
    const close = (e) => { if (!rootRef.current?.contains(e.target)) setPicker(""); };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);

  const submit = (e) => {
    e.preventDefault();
    if (!place?.placeId && !place?.hotelId) { setError("Choose a hotel or destination from the suggestions."); return; }
    if (!checkIn || !checkOut || checkOut <= checkIn) { setError("Choose a check-out date after check-in."); return; }
    setError(""); setBusy(true);
    const params = new URLSearchParams({ ...(place.type === "hotel" ? { hotelId: place.hotelId, hotelName: place.name } : { placeId: place.placeId, destination: place.name }), checkIn, checkOut, adults: String(adults), roomCount: String(rooms) });
    router.push(`/hotels?${params.toString()}`);
  };

  return <form ref={rootRef} onSubmit={submit} className="relative rounded-2xl border border-white/70 bg-white p-3 shadow-[0_16px_50px_rgba(20,35,28,.16)] md:p-4">
    <div className="grid gap-2 md:grid-cols-[1.55fr_1fr_1fr_1.15fr_auto] md:items-stretch">
      <div className="relative">
        <label htmlFor="destination" className="mb-1 block px-3 text-[11px] font-semibold uppercase tracking-[.1em] text-text-secondary">Destination or hotel</label>
        <input id="destination" role="combobox" aria-controls="destination-suggestions" autoComplete="off" value={query} onFocus={() => setPicker("destination")} onChange={(e) => { setQuery(e.target.value); setPlace(null); }} placeholder="City, region, or property" aria-autocomplete="list" aria-expanded={picker === "destination" && suggestions.length > 0} className="h-12 w-full rounded-xl bg-surface-sand px-3 text-sm text-on-surface placeholder:text-text-secondary/80" />
        {picker === "destination" && (suggestions.length > 0 || searchingPlaces || query.trim().length >= 2) && <ul id="destination-suggestions" role="listbox" className="absolute left-0 right-0 top-[74px] z-40 max-h-64 overflow-auto rounded-xl border border-border-muted bg-white p-1 shadow-xl">
          {searchingPlaces && <li className="px-3 py-3 text-sm text-text-secondary">Finding destinations…</li>}
          {!searchingPlaces && suggestions.length === 0 && <li className="px-3 py-3 text-sm text-text-secondary">No matching hotels or destinations found. Try another spelling.</li>}
          {suggestions.map((option) => <li key={`${option.type}-${option.hotelId || option.placeId}`} role="option" aria-selected={place?.type === option.type && (option.type === "hotel" ? place?.hotelId === option.hotelId : place?.placeId === option.placeId)}><button type="button" onClick={() => { setPlace(option); setQuery(option.name); setSuggestions([]); setPicker(""); setError(""); }} className="flex min-h-12 w-full flex-col justify-center rounded-lg px-3 text-left hover:bg-surface-sand"><span className="flex items-center gap-2 text-sm font-medium text-on-surface"><span className="material-symbols-outlined text-base text-primary">{option.type === "hotel" ? "hotel" : "location_on"}</span>{option.name}<span className="ml-auto text-[10px] font-semibold uppercase tracking-wider text-text-secondary">{option.type === "hotel" ? "Hotel" : "Area"}</span></span>{[option.address, option.city].filter(Boolean).join(" · ") && <span className="line-clamp-1 pl-6 text-xs text-text-secondary">{[option.address, option.city].filter(Boolean).join(" · ")}</span>}</button></li>)}
        </ul>}
      </div>
      <div><label htmlFor="checkin" className="mb-1 block px-3 text-[11px] font-semibold uppercase tracking-[.1em] text-text-secondary">Check-in</label><input id="checkin" type="date" min={dateAfter(0)} value={checkIn} onChange={(e) => { setCheckIn(e.target.value); if (checkOut && e.target.value >= checkOut) setCheckOut(""); setError(""); }} className="h-12 w-full rounded-xl bg-surface-sand px-3 text-sm text-on-surface" /></div>
      <div><label htmlFor="checkout" className="mb-1 block px-3 text-[11px] font-semibold uppercase tracking-[.1em] text-text-secondary">Check-out</label><input id="checkout" type="date" min={checkIn || dateAfter(1)} value={checkOut} onChange={(e) => { setCheckOut(e.target.value); setError(""); }} className="h-12 w-full rounded-xl bg-surface-sand px-3 text-sm text-on-surface" /></div>
      <div className="relative"><span className="mb-1 block px-3 text-[11px] font-semibold uppercase tracking-[.1em] text-text-secondary">Travelers & rooms</span><button type="button" aria-expanded={picker === "guests"} onClick={() => setPicker(picker === "guests" ? "" : "guests")} className="flex h-12 w-full items-center justify-between rounded-xl bg-surface-sand px-3 text-left text-sm text-on-surface"><span>{adults} adults · {rooms} {rooms === 1 ? "room" : "rooms"}</span><span className="material-symbols-outlined text-[18px]">expand_more</span></button>
        {picker === "guests" && <div className="absolute right-0 top-[74px] z-40 w-full min-w-64 rounded-xl border border-border-muted bg-white p-4 shadow-xl"><Counter label="Adults" value={adults} min={1} max={6} onChange={(v)=>{setAdults(v);setRooms((r)=>Math.min(r,v));}} /><Counter label="Rooms" value={rooms} min={1} max={Math.min(4,adults)} onChange={setRooms} /><button type="button" onClick={() => setPicker("")} className="mt-4 min-h-11 w-full rounded-lg bg-primary text-sm font-semibold text-white">Done</button></div>}
      </div>
      <button type="submit" disabled={busy} className="mt-1 flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-primary-hover disabled:opacity-70 md:mt-5"><span className="material-symbols-outlined text-[20px]">search</span>{busy ? "Searching" : "Search stays"}</button>
    </div>
    {error && <p role="alert" className="mt-3 px-2 text-sm font-medium text-error-700">{error}</p>}
  </form>;
}

function Counter({ label, value, min, max, onChange }) { return <div className="flex min-h-12 items-center justify-between border-b border-border-muted last:border-0"><span className="text-sm text-on-surface">{label}</span><div className="flex items-center gap-3"><button type="button" aria-label={`Decrease ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)} className="h-9 w-9 rounded-full border border-border-muted text-lg disabled:opacity-40">−</button><span className="w-4 text-center text-sm tabular-nums">{value}</span><button type="button" aria-label={`Increase ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)} className="h-9 w-9 rounded-full border border-border-muted text-lg disabled:opacity-40">+</button></div></div>; }
