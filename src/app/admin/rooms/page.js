"use client";

import { useEffect, useState } from "react";

export default function AdminRoomsPage() {
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    fetch(`/api/admin/rooms?page=${page}`, { cache: "no-store", credentials: "same-origin" }).then(async (response) => {
      const result = await response.json();
      if (!response.ok || result.success !== true) throw new Error(result?.error?.message || "Could not load rooms.");
      if (active) setData(result.data);
    }).catch((cause) => { if (active) setError(cause.message); });
    return () => { active = false; };
  }, [page]);
  const pages = Math.max(1, Math.ceil((data?.pagination.total ?? 0) / (data?.pagination.limit ?? 25)));
  return <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 md:py-12"><header><p className="text-xs font-semibold uppercase tracking-widest text-primary">Administration</p><h1 className="mt-2 font-serif text-3xl font-semibold">Rooms</h1><p className="mt-2 text-sm text-text-secondary">Supplier room catalog. Live inventory and availability remain with the supplier and are not editable here.</p></header>
    {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-red-800">{error}</p>}{!data && !error && <p role="status" className="mt-5">Loading rooms…</p>}
    {data && <><div className="mt-6 space-y-3">{data.rooms.map((room) => <article key={room.id} className="rounded-2xl border border-border-muted/60 bg-surface-card p-5"><h2 className="font-semibold">{room.name}</h2><p className="mt-1 text-sm text-text-secondary">{room.hotel?.name || "Hotel unavailable"}</p><p className="mt-2 text-xs text-text-secondary">Supplier room ID: {room.supplier_room_id}</p></article>)}</div><footer className="mt-5 flex items-center justify-between text-sm"><span>{data.pagination.total} rooms · Page {page} of {pages}</span><div className="flex gap-2"><button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-lg border px-3 py-1.5 disabled:opacity-50">Previous</button><button disabled={page >= pages} onClick={() => setPage(page + 1)} className="rounded-lg border px-3 py-1.5 disabled:opacity-50">Next</button></div></footer></>}
  </main>;
}
