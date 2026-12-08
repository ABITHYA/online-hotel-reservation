"use client";

import { useState } from "react";

export default function SearchBar({ onSearch }) {
  const [destination, setDestination] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState(1);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (onSearch) {
      onSearch({ destination, checkIn, checkOut, guests });
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-lg border border-zinc-200 dark:bg-zinc-900 dark:border-zinc-800 md:flex-row md:items-center"
    >
      <div className="flex-1">
        <label className="block text-xs font-semibold text-zinc-500 uppercase">Destination</label>
        <input
          type="text"
          placeholder="Where are you going?"
          value={destination}
          onChange={(e) => setDestination(e.target.value)}
          className="w-full bg-transparent text-sm font-medium outline-none text-zinc-900 dark:text-white placeholder-zinc-400"
          required
        />
      </div>

      <div className="h-8 w-px bg-zinc-200 dark:bg-zinc-800 hidden md:block" />

      <div>
        <label className="block text-xs font-semibold text-zinc-500 uppercase">Check-in</label>
        <input
          type="date"
          value={checkIn}
          onChange={(e) => setCheckIn(e.target.value)}
          className="bg-transparent text-sm font-medium outline-none text-zinc-900 dark:text-white"
        />
      </div>

      <div className="h-8 w-px bg-zinc-200 dark:bg-zinc-800 hidden md:block" />

      <div>
        <label className="block text-xs font-semibold text-zinc-500 uppercase">Check-out</label>
        <input
          type="date"
          value={checkOut}
          onChange={(e) => setCheckOut(e.target.value)}
          className="bg-transparent text-sm font-medium outline-none text-zinc-900 dark:text-white"
        />
      </div>

      <div className="h-8 w-px bg-zinc-200 dark:bg-zinc-800 hidden md:block" />

      <div>
        <label className="block text-xs font-semibold text-zinc-500 uppercase">Guests</label>
        <input
          type="number"
          min="1"
          max="10"
          value={guests}
          onChange={(e) => setGuests(e.target.value)}
          className="w-16 bg-transparent text-sm font-medium outline-none text-zinc-900 dark:text-white"
        />
      </div>

      <button
        type="submit"
        className="rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700"
      >
        Search
      </button>
    </form>
  );
}

