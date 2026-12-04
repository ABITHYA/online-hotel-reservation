"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { invalidateSavedSupplierHotelIds } from "@/components/hotels/wishlist-client";

async function fetchSavedHotels() {
  const response = await fetch("/api/wishlists", {
    credentials: "same-origin",
    cache: "no-store",
  });
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("Could not read your saved hotels. Please try again.");
  }
  if (!response.ok || payload?.success !== true) {
    throw new Error(payload?.error?.message || "Could not load your saved hotels.");
  }
  return Array.isArray(payload.data?.wishlists) ? payload.data.wishlists : [];
}

export default function SavedHotelsPage() {
  const [status, setStatus] = useState("loading");
  const [hotels, setHotels] = useState([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [removingId, setRemovingId] = useState(null);
  const load = useCallback(() => fetchSavedHotels(), []);

  useEffect(() => {
    let isCurrent = true;
    load()
      .then((items) => {
        if (!isCurrent) return;
        setHotels(items);
        setStatus(items.length ? "ready" : "empty");
      })
      .catch((error) => {
        if (!isCurrent) return;
        setErrorMessage(error.message);
        setStatus("error");
      });
    return () => { isCurrent = false; };
  }, [load]);

  async function retry() {
    setStatus("loading");
    setErrorMessage("");
    try {
      const items = await load();
      setHotels(items);
      setStatus(items.length ? "ready" : "empty");
    } catch (error) {
      setErrorMessage(error.message);
      setStatus("error");
    }
  }

  async function removeHotel(hotel) {
    setRemovingId(hotel.wishlistId);
    setErrorMessage("");
    try {
      const response = await fetch("/api/wishlists", {
        method: "DELETE",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ supplierHotelId: hotel.supplierHotelId }),
      });
      let payload;
      try {
        payload = await response.json();
      } catch {
        throw new Error("Could not remove this hotel. Please try again.");
      }
      if (!response.ok || payload?.success !== true) {
        throw new Error(payload?.error?.message || "Could not remove this hotel.");
      }
      const remaining = hotels.filter((item) => item.wishlistId !== hotel.wishlistId);
      setHotels(remaining);
      setStatus(remaining.length ? "ready" : "empty");
      invalidateSavedSupplierHotelIds();
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 md:py-12">
      <div className="mb-7">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Your collection</p>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-on-surface sm:text-4xl">Saved hotels</h1>
        <p className="mt-2 text-sm leading-6 text-text-secondary">Hotels you have saved for a future stay.</p>
      </div>

      {errorMessage && (
        <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {errorMessage}
        </p>
      )}

      {status === "loading" && (
        <div className="rounded-3xl border border-border-muted/60 bg-surface-card p-8 text-center text-sm text-text-secondary" aria-live="polite">
          Loading your saved hotels…
        </div>
      )}

      {status === "error" && (
        <div className="rounded-3xl border border-border-muted/60 bg-surface-card p-8 text-center" aria-live="polite">
          <p className="text-sm text-text-secondary">Your saved hotels could not be loaded.</p>
          <button type="button" onClick={retry} className="mt-3 text-sm font-semibold text-primary hover:underline">
            Try again
          </button>
          <Link href="/auth/login" className="ml-4 text-sm font-semibold text-primary hover:underline">Sign in</Link>
        </div>
      )}

      {status === "empty" && (
        <div className="rounded-3xl border border-dashed border-border-muted bg-surface-card p-10 text-center">
          <span className="material-symbols-outlined text-4xl text-primary" aria-hidden="true">favorite</span>
          <h2 className="mt-3 font-serif text-xl font-semibold text-on-surface">No saved hotels yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-text-secondary">
            Save a hotel from search results and it will appear here.
          </p>
          <Link href="/hotels" className="mt-5 inline-flex rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover">
            Explore hotels
          </Link>
        </div>
      )}

      {status === "ready" && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {hotels.map((hotel) => (
            <article key={hotel.wishlistId} className="overflow-hidden rounded-2xl border border-border-muted/50 bg-surface-card shadow-sm">
              {hotel.mainImage ? (
                <img src={hotel.mainImage} alt={hotel.name} className="h-48 w-full bg-surface-sand object-cover" />
              ) : (
                <div className="flex h-48 w-full items-center justify-center bg-surface-sand text-primary">
                  <span className="material-symbols-outlined text-5xl" aria-hidden="true">hotel</span>
                </div>
              )}
              <div className="flex flex-col gap-3 p-4 sm:p-5">
                <div>
                  {hotel.starRating !== null && (
                    <p className="text-xs font-semibold text-secondary">{hotel.starRating} stars</p>
                  )}
                  <h2 className="mt-1 font-serif text-lg font-semibold text-on-surface">{hotel.name}</h2>
                  <p className="mt-1 text-sm text-text-secondary">
                    {[hotel.address, hotel.city, hotel.country].filter(Boolean).join(", ") || "Location unavailable"}
                  </p>
                </div>
                <div className="mt-auto flex items-center justify-between gap-3 border-t border-border-muted/50 pt-3">
                  <Link
                    href={`/hotels/${encodeURIComponent(hotel.supplierHotelId)}`}
                    className="text-sm font-semibold text-primary hover:underline"
                  >
                    View hotel
                  </Link>
                  <button
                    type="button"
                    onClick={() => removeHotel(hotel)}
                    disabled={removingId === hotel.wishlistId}
                    className="rounded-xl border border-border-muted/60 px-3 py-2 text-xs font-semibold text-on-surface hover:bg-surface-sand disabled:cursor-wait disabled:opacity-60"
                  >
                    {removingId === hotel.wishlistId ? "Removing…" : "Remove"}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
