"use client";

import { useEffect, useState } from "react";

async function requestRooms(page) {
  const response = await fetch(`/api/admin/rooms?page=${page}`, {
    credentials: "same-origin",
    cache: "no-store",
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success !== true) {
    throw new Error(payload?.error?.message || "Could not load rooms.");
  }
  return payload.data;
}

function relatedHotel(value) {
  return Array.isArray(value) ? value[0] ?? null : value ?? null;
}

export default function AdminRoomsPage() {
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [state, setState] = useState("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    requestRooms(page)
      .then((result) => {
        if (active) {
          setData(result);
          setState("ready");
          setError("");
        }
      })
      .catch((cause) => {
        if (active) {
          setError(cause.message || "Could not load rooms.");
          setState("error");
        }
      });
    return () => { active = false; };
  }, [page]);

  const pageCount = Math.max(1, Math.ceil((data?.pagination.total ?? 0) / (data?.pagination.limit ?? 25)));

  function retry() {
    setState("loading");
    setError("");
    requestRooms(page)
      .then((result) => { setData(result); setState("ready"); })
      .catch((cause) => { setError(cause.message || "Could not load rooms."); setState("error"); });
  }

  return <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 md:py-12">
    <header><p className="text-xs font-semibold uppercase tracking-widest text-primary">Administration</p><h1 className="mt-2 font-serif text-3xl font-semibold">Rooms</h1><p className="mt-2 text-sm text-text-secondary">Recorded supplier room snapshots. Live inventory and availability remain with the supplier.</p></header>
    {state === "loading" && <p role="status" className="mt-5 rounded-xl border border-border-muted bg-surface-card p-4 text-sm text-text-secondary">Loading rooms…</p>}
    {state === "error" && <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"><p role="alert">{error}</p><button type="button" onClick={retry} className="mt-3 font-semibold underline">Try again</button></div>}
    {state === "ready" && data && <>
      {data.rooms.length === 0 ? <p className="mt-5 rounded-xl border border-dashed border-border-muted bg-surface-card p-8 text-center text-sm text-text-secondary">No room snapshots have been recorded.</p> : <div className="mt-5 divide-y divide-[#f0ede8] overflow-hidden rounded-2xl border border-border-muted/60 bg-surface-card">{data.rooms.map((room) => { const hotel = relatedHotel(room.hotel); return <article key={room.id} className="p-5"><h2 className="font-semibold text-on-surface">{room.name}</h2><p className="mt-1 text-sm text-text-secondary">{hotel?.name || "Hotel unavailable"}</p><p className="mt-2 text-xs text-text-secondary">Supplier room ID: {room.supplier_room_id}</p></article>; })}</div>}
      {data.pagination.total > 0 && <footer className="mt-5 flex items-center justify-between text-sm text-text-secondary"><span>{data.pagination.total} rooms · Page {page} of {pageCount}</span><div className="flex gap-2"><button type="button" disabled={page <= 1 || state === "loading"} onClick={() => { setState("loading"); setPage((value) => value - 1); }} className="rounded-lg border border-border-muted bg-surface-card px-3 py-1.5 disabled:opacity-50">Previous</button><button type="button" disabled={page >= pageCount || state === "loading"} onClick={() => { setState("loading"); setPage((value) => value + 1); }} className="rounded-lg border border-border-muted bg-surface-card px-3 py-1.5 disabled:opacity-50">Next</button></div></footer>}
    </>}
  </main>;
}
