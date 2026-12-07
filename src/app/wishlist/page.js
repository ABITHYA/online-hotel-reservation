"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function WishlistPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [signedOut, setSignedOut] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/wishlists", { credentials: "same-origin", cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const payload = await response.json().catch(() => null);
        if (response.status === 401) { setSignedOut(true); return; }
        if (!response.ok || payload?.success !== true) throw new Error(payload?.error?.message || "Could not load your saved stays.");
        setItems(Array.isArray(payload.data?.wishlists) ? payload.data.wishlists : []);
      })
      .catch((cause) => { if (cause.name !== "AbortError") setError(cause.message || "Could not load saved stays."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  async function remove(supplierHotelId) {
    setError("");
    try {
      const response = await fetch("/api/wishlists", { method: "DELETE", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ supplierHotelId }) });
      const payload = await response.json().catch(() => null);
      if (!response.ok || payload?.success !== true) throw new Error(payload?.error?.message || "Could not remove this stay.");
      setItems((current) => current.filter((item) => item.supplierHotelId !== supplierHotelId));
    } catch (cause) { setError(cause.message || "Could not remove this stay."); }
  }

  return <main className="mx-auto min-h-[70vh] w-full max-w-7xl px-5 py-10 md:px-8">
    <p className="text-xs font-semibold uppercase tracking-[.16em] text-primary">Your collection</p>
    <h1 className="mt-2 font-serif text-3xl font-medium text-on-surface md:text-4xl">Saved stays</h1>
    <p className="mt-2 text-sm text-text-secondary">Properties you saved to revisit.</p>
    {loading && <p role="status" className="mt-8 rounded-2xl border border-border-muted bg-white p-6 text-sm text-text-secondary">Loading your saved stays…</p>}
    {error && <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-white p-4 text-sm text-red-800">{error}</p>}
    {signedOut && <section className="mt-8 rounded-2xl border border-border-muted bg-white p-8"><h2 className="font-serif text-2xl">Sign in to view saved stays</h2><Link href="/login?next=%2Fwishlist" className="mt-5 inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-white">Sign in</Link></section>}
    {!loading && !signedOut && !error && items.length === 0 && <section className="mt-8 rounded-2xl border border-border-muted bg-white p-8"><h2 className="font-serif text-2xl">Nothing saved yet</h2><p className="mt-2 text-sm text-text-secondary">Use the heart on a hotel to save it here.</p><Link href="/hotels" className="mt-5 inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-white">Explore stays</Link></section>}
    <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{items.map((item) => <article key={item.wishlistId} className="overflow-hidden rounded-2xl border border-border-muted bg-white">
      <Link href={`/hotels/${encodeURIComponent(item.supplierHotelId)}`} className="block"><div className="aspect-[16/10] bg-surface-sand">{item.mainImage ? <img src={item.mainImage} alt={item.name} loading="lazy" className="h-full w-full object-cover"/> : <div className="flex h-full items-center justify-center text-text-secondary"><span className="material-symbols-outlined text-4xl">hotel</span></div>}</div><div className="p-5"><p className="text-xs text-text-secondary">{[item.city,item.country].filter(Boolean).join(", ")}</p><h2 className="mt-1 font-serif text-xl text-on-surface">{item.name}</h2><p className="mt-2 line-clamp-2 text-sm text-text-secondary">{item.address}</p><span className="mt-4 inline-block text-sm font-semibold text-primary">View details →</span></div></Link>
      <div className="px-5 pb-5"><button type="button" onClick={() => remove(item.supplierHotelId)} className="min-h-10 rounded-full border border-border-muted px-4 text-sm font-semibold text-on-surface hover:bg-surface-sand">Remove saved stay</button></div>
    </article>)}</div>
  </main>;
}
