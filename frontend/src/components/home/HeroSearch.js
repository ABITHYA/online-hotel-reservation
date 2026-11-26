"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function HeroSearch() {
  const router = useRouter();
  const [destination, setDestination] = useState("Oaxaca, Mexico");
  const [dates, setDates] = useState("Oct 14 – 19");
  const [guests, setGuests] = useState("2 guests · 1 room");
  const [isSearching, setIsSearching] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();
    setIsSearching(true);
    setTimeout(() => {
      router.push(`/hotels?city=${encodeURIComponent(destination)}`);
    }, 600);
  };

  return (
    <div className="bg-surface-card rounded-2xl p-4 md:p-6 shadow-md border border-border-muted/50 flex flex-col gap-4">
      <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-3">
        {/* Destination Input */}
        <div className="flex-1 bg-surface-sand rounded-xl p-3 flex items-center gap-3 transition-colors focus-within:bg-surface-container">
          <div className="w-9 h-9 rounded-full bg-surface-card flex items-center justify-center text-primary shadow-sm shrink-0">
            <span className="material-symbols-outlined text-[20px]">explore</span>
          </div>
          <div className="flex flex-col flex-1 min-w-0">
            <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
              Where to next?
            </label>
            <input
              type="text"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="Search city, coast, or sanctuary"
              className="bg-transparent font-medium text-sm text-on-surface outline-none w-full placeholder:text-outline"
            />
          </div>
          {destination && (
            <button
              type="button"
              onClick={() => setDestination("")}
              aria-label="Clear destination"
              className="text-text-secondary hover:text-on-surface p-1"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          )}
        </div>

        {/* Dates Selector */}
        <div className="w-full md:w-56 bg-surface-sand rounded-xl p-3 flex flex-col justify-between hover:bg-surface-container transition-colors cursor-pointer">
          <div className="flex items-center justify-between text-text-secondary mb-0.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Dates</span>
            <span className="material-symbols-outlined text-[16px]">calendar_today</span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-medium text-sm text-on-surface truncate">{dates}</span>
            <span className="text-xs text-primary font-semibold">5 nights</span>
          </div>
        </div>

        {/* Occupancy Selector */}
        <div className="w-full md:w-52 bg-surface-sand rounded-xl p-3 flex flex-col justify-between hover:bg-surface-container transition-colors cursor-pointer">
          <div className="flex items-center justify-between text-text-secondary mb-0.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Occupancy</span>
            <span className="material-symbols-outlined text-[16px]">group</span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-medium text-sm text-on-surface truncate">{guests}</span>
            <span className="text-xs text-text-secondary">King</span>
          </div>
        </div>

        {/* Terracotta Search Button */}
        <button
          type="submit"
          disabled={isSearching}
          className="h-12 md:h-auto md:px-8 bg-primary hover:bg-primary-hover active:scale-[0.98] text-white font-semibold text-sm rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all shrink-0 cursor-pointer"
        >
          {isSearching ? (
            <>
              <span className="material-symbols-outlined animate-spin text-[20px]">refresh</span>
              <span>Curating availability...</span>
            </>
          ) : (
            <>
              <span className="material-symbols-outlined text-[20px]">search</span>
              <span>Search stays</span>
            </>
          )}
        </button>
      </form>

      {/* Upfront Transparency Note */}
      <div className="flex items-center justify-center gap-1.5 pt-1 text-center">
        <span className="material-symbols-outlined text-[16px] text-secondary">verified_user</span>
        <span className="text-xs text-text-secondary font-medium">
          Inclusive of all local taxes, municipal fees & cleaning upfront
        </span>
      </div>
    </div>
  );
}

