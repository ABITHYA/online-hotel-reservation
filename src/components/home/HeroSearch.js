
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

function getDateOffset(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function HeroSearch() {
  const router = useRouter();

  const [destination, setDestination] = useState("");
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [checkIn, setCheckIn] = useState(getDateOffset(7));
  const [checkOut, setCheckOut] = useState(getDateOffset(12));
  const [adults, setAdults] = useState(2);
  const [rooms, setRooms] = useState(1);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState("");

  // Fetch destination suggestions
  useEffect(() => {
    if (destination.trim().length < 2 || selectedPlace?.name === destination) {
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/hotels/destinations?q=${encodeURIComponent(destination.trim())}`,
          { signal: controller.signal }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Destination search failed");
        }

        const places = result.data?.destinations ?? result.destinations ?? [];
        setSuggestions(places);
      } catch (err) {
        if (err.name !== "AbortError") {
          setSuggestions([]);
          setError(err.message || "Could not load destinations");
        }
      }
    }, 400);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [destination, selectedPlace]);

  const handleSearch = (e) => {
    e.preventDefault();
    setError("");

    if (!selectedPlace?.placeId) {
      setError("Please select a destination from the suggestions.");
      return;
    }

    if (checkIn < getDateOffset(0)) {
      setError("Check-in cannot be in the past.");
      return;
    }

    if (checkOut <= checkIn) {
      setError("Check-out must be after check-in.");
      return;
    }

    const params = new URLSearchParams({
      placeId: selectedPlace.placeId,
      city: selectedPlace.name,
      checkIn,
      checkOut,
      adults: String(adults),
      rooms: String(rooms),
      nationality: "IN",
      page: "1",
      limit: "20",
    });

    setIsSearching(true);
    router.push(`/hotels?${params.toString()}`);
  };

  return (
    <div id="stay-search" className="scroll-mt-20 bg-surface-card rounded-2xl p-4 md:p-6 shadow-md border border-border-muted/50 flex flex-col gap-4">
      <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-3">

        {/* Destination */}
        <div className="relative flex-1 bg-surface-sand rounded-xl p-3 flex items-center gap-3">
          <span className="material-symbols-outlined text-primary">explore</span>

          <div className="flex flex-col flex-1 min-w-0">
            <label className="text-[11px] font-semibold text-text-secondary uppercase">
              Where to next?
            </label>

            <input
              type="text"
              value={destination}
              onChange={(e) => {
                setDestination(e.target.value);
                setSelectedPlace(null);
                setError("");
              }}
              placeholder="Search city or destination"
              className="bg-transparent font-medium text-sm outline-none w-full"
            />
          </div>

          {destination.trim().length >= 2 && selectedPlace?.name !== destination && suggestions.length > 0 && (
            <div className="absolute top-full left-0 right-0 z-50 mt-2 bg-white rounded-xl shadow-xl border border-border-muted max-h-60 overflow-y-auto">
              {suggestions.map((place) => (
                <button
                  key={place.placeId}
                  type="button"
                  onClick={() => {
                    setSelectedPlace(place);
                    setDestination(place.name);
                    setSuggestions([]);
                    setError("");
                  }}
                  className="w-full text-left px-4 py-3 hover:bg-surface-sand border-b border-border-muted/40"
                >
                  <span className="block text-sm font-semibold">
                    {place.name}
                  </span>
                  <span className="block text-xs text-text-secondary">
                    {place.address || "Destination"}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Check-in */}
        <div className="bg-surface-sand rounded-xl p-3 flex-1">
          <label className="block text-[11px] font-semibold text-text-secondary uppercase">
            Check-in
          </label>
          <input
            type="date"
            value={checkIn}
            min={getDateOffset(0)}
            onChange={(e) => setCheckIn(e.target.value)}
            className="bg-transparent text-sm font-medium w-full outline-none"
          />
        </div>

        {/* Check-out */}
        <div className="bg-surface-sand rounded-xl p-3 flex-1">
          <label className="block text-[11px] font-semibold text-text-secondary uppercase">
            Check-out
          </label>
          <input
            type="date"
            value={checkOut}
            min={checkIn || getDateOffset(1)}
            onChange={(e) => setCheckOut(e.target.value)}
            className="bg-transparent text-sm font-medium w-full outline-none"
          />
        </div>

        {/* Guests and rooms */}
        <div className="bg-surface-sand rounded-xl p-3 flex-1">
          <label className="block text-[11px] font-semibold text-text-secondary uppercase">
            Adults / Rooms
          </label>

          <div className="flex gap-2">
            <select
              value={adults}
              onChange={(e) => setAdults(Number(e.target.value))}
              className="bg-transparent text-sm outline-none w-1/2"
            >
              {Array.from({ length: rooms * 5 + 1 }, (_, index) => rooms + index).map((n) => (
                <option key={n} value={n}>{n} Adults</option>
              ))}
            </select>

            <select
              value={rooms}
              onChange={(e) => {
                const nextRooms = Number(e.target.value);
                setRooms(nextRooms);
                setAdults((current) => Math.min(Math.max(current, nextRooms), nextRooms * 6));
              }}
              className="bg-transparent text-sm outline-none w-1/2"
            >
              {[1, 2, 3, 4].map((n) => (
                <option key={n} value={n}>{n} Rooms</option>
              ))}
            </select>
          </div>
        </div>

        {/* Search */}
        <button
          type="submit"
          disabled={isSearching}
          className="h-12 md:px-6 bg-primary hover:bg-primary-hover text-white font-semibold text-sm rounded-xl flex items-center justify-center gap-2 shrink-0 disabled:opacity-60"
        >
          <span className="material-symbols-outlined">
            {isSearching ? "refresh" : "search"}
          </span>
          {isSearching ? "Searching..." : "Search stays"}
        </button>
      </form>

      {error && (
        <p className="text-sm text-red-600" role="alert">{error}</p>
      )}

      <div className="flex items-center justify-center gap-1.5 pt-1 text-center">
        <span className="material-symbols-outlined text-secondary">verified_user</span>
        <span className="text-xs text-text-secondary font-medium">
          Search real hotel availability and rates.
        </span>
      </div>
    </div>
  );
}
