"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { resolvePostAuthDestination } from "@/app/auth/recovery-flow.mjs";
import {
  getSavedSupplierHotelIds,
  invalidateSavedSupplierHotelIds,
} from "@/components/hotels/wishlist-client";

export default function HotelCard({ hotel }) {
  const [isSaved, setIsSaved] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(true);
  const [wishlistPending, setWishlistPending] = useState(false);
  const [wishlistError, setWishlistError] = useState("");
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const searchParams = useSearchParams();
  const returnTo = resolvePostAuthDestination(`/hotels?${searchParams.toString()}`);
  const signInHref = returnTo === "/" ? "/auth/login" : `/auth/login?next=${encodeURIComponent(returnTo)}`;
  const supplierHotelId = typeof hotel?.id === "string" ? hotel.id : "";

  useEffect(() => {
    let isCurrent = true;
    if (!supplierHotelId) {
      return () => { isCurrent = false; };
    }

    getSavedSupplierHotelIds()
      .then((savedIds) => {
        if (!isCurrent) return;
        setIsSaved(savedIds.has(supplierHotelId));
        setWishlistError("");
        setWishlistLoading(false);
      })
      .catch((error) => {
        if (!isCurrent) return;
        setWishlistError(
          error.status === 401 ? "Sign in to save hotels." : error.message
        );
        setWishlistLoading(false);
      });

    return () => { isCurrent = false; };
  }, [supplierHotelId]);

const hotelHref = `/hotels/${hotel.slug || hotel.id}?${searchParams.toString()}`;
  if (!hotel) return null;

  async function handleWishlistClick(event) {
    event.preventDefault();
    event.stopPropagation();
    if (!supplierHotelId || wishlistPending || wishlistLoading) return;

    setWishlistPending(true);
    setWishlistError("");
    try {
      const response = await fetch("/api/wishlists", {
        method: isSaved ? "DELETE" : "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ supplierHotelId }),
      });
      let payload;
      try {
        payload = await response.json();
      } catch {
        throw new Error("Could not update your saved hotels. Please try again.");
      }
      if (!response.ok || payload?.success !== true) {
        const error = new Error(
          response.status === 401
            ? "Sign in to save hotels."
            : payload?.error?.message || "Could not update your saved hotels."
        );
        error.status = response.status;
        throw error;
      }

      setIsSaved(!isSaved);
      invalidateSavedSupplierHotelIds();
    } catch (error) {
      setWishlistError(error.message);
    } finally {
      setWishlistPending(false);
    }
  }

  const formatPrice = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: hotel.currency || "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));

  const images = hotel.images?.length
    ? hotel.images.filter(Boolean)
    : [hotel.image || hotel.imageUrl].filter(Boolean);
  const hasNightlyPrice = Number.isFinite(hotel.pricePerNight);
  const hasStayTotal = Number.isFinite(hotel.totalPrice);

  return (
    <article className="bg-surface-card rounded-2xl overflow-hidden shadow-sm border border-border-muted/50 flex flex-col group hover:shadow-md transition-all duration-300">
      {/* Photo with badges and wishlist button */}
      <div className="relative w-full aspect-[4/3] bg-surface-oyster overflow-hidden">
        <Link href={hotelHref} className="block w-full h-full">
          {images.length > 0 ? (
            <img
              src={images[activeImageIndex] || images[0]}
              alt={hotel.name}
              className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-text-secondary">No photo available</div>
          )}
        </Link>
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/40 via-transparent to-transparent"></div>

        {/* Top Badges */}
        {hotel.badge && (
          <div className="absolute top-3 left-3">
            <span className="px-3 py-1 rounded-full bg-surface-card/90 backdrop-blur-md text-on-surface font-semibold text-[11px] shadow-sm tracking-wider uppercase">
              {hotel.badge}
            </span>
          </div>
        )}

        {/* Wishlist Button */}
        <button
          aria-label={isSaved ? `Remove ${hotel.name} from saved hotels` : `Save ${hotel.name} to saved hotels`}
          aria-pressed={isSaved}
          onClick={handleWishlistClick}
          disabled={!supplierHotelId || wishlistLoading || wishlistPending}
          type="button"
          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-surface-card/90 backdrop-blur-md text-on-surface flex items-center justify-center shadow-sm hover:text-primary active:scale-90 transition-all cursor-pointer disabled:cursor-wait disabled:opacity-60"
        >
          <span
            className={`material-symbols-outlined text-[20px] transition-colors ${
              isSaved ? "text-primary" : "text-on-surface"
            }`}
            style={{ fontVariationSettings: isSaved ? "'FILL' 1" : "'FILL' 0" }}
          >
            favorite
          </span>
        </button>
        {wishlistError && (
          <div role="alert" className="absolute top-14 right-3 z-10 max-w-[calc(100%-1.5rem)] rounded-lg bg-surface-card px-3 py-2 text-[11px] text-red-700 shadow-md">
            <span>{wishlistError}</span>
            {wishlistError.startsWith("Sign in") && (
              <Link href={signInHref} className="ml-1 font-semibold text-primary underline">Sign in</Link>
            )}
          </div>
        )}

        {/* Carousel Dots */}
        {images.length > 1 && (
          <div className="absolute bottom-3 left-3 flex items-center gap-1.5">
            {images.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImageIndex(idx);
                }}
                className={`w-1.5 h-1.5 rounded-full transition-all ${
                  idx === activeImageIndex ? "bg-white w-3" : "bg-white/50"
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Hotel Content */}
      <div className="p-4 md:p-5 flex flex-col gap-2 flex-1 justify-between">
        <div>
          {/* Location & Rating */}
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider truncate">
              {hotel.location}
            </span>
            {Number.isFinite(hotel.rating) && (
              <div className="flex items-center gap-1 bg-badge-green-subtle px-2 py-0.5 rounded text-secondary shrink-0">
              <span className="text-xs font-bold">{hotel.rating}</span>
              <span className="text-[10px]">★</span>
              </div>
            )}
          </div>

          {/* Title */}
          <Link href={hotelHref} className="group-hover:text-primary transition-colors">
            <h2 className="font-serif text-lg md:text-xl font-semibold text-on-surface leading-tight">
              {hotel.name}
            </h2>
          </Link>
          {hotel.reviewCount > 0 && <p className="text-xs text-text-secondary mt-0.5">{hotel.reviewCount} reviews</p>}

          {/* Features */}
          <div className="space-y-1 pt-3">
            {hotel.features &&
              hotel.features.slice(0, 2).map((feat, idx) => (
                <div key={idx} className="flex items-center gap-1.5 text-xs text-text-secondary">
                  <span className="material-symbols-outlined text-[15px] text-secondary">check_circle</span>
                  <span>{feat}</span>
                </div>
              ))}
          </div>

          {/* Urgency Badge if any */}
          {hotel.roomsLeft && (
            <div className="pt-2">
              <span className="inline-flex items-center gap-1 bg-badge-amber-subtle text-tertiary px-2 py-0.5 rounded text-[11px] font-semibold">
                <span className="material-symbols-outlined text-[13px]">bolt</span>
                Only {hotel.roomsLeft} rooms left for your dates
              </span>
            </div>
          )}
        </div>

        {/* Pricing & CTA */}
        {/* Pricing & CTA */}
        <div className="pt-4 border-t border-border-muted/50 flex items-end justify-between gap-3">
          <div className="min-w-0">
            {hasStayTotal && <span className="text-xs text-text-secondary block">Stay total · {hotel.totalNights} night{hotel.totalNights === 1 ? "" : "s"}</span>}
            {hasStayTotal && <span className="text-sm font-semibold text-on-surface">{formatPrice(hotel.totalPrice)}</span>}
          </div>
          <div className="shrink-0 text-right">
            {hasNightlyPrice ? <><span className="font-serif text-xl font-bold text-primary">{formatPrice(hotel.pricePerNight)}</span><span className="text-xs text-text-secondary"> / night</span></> : <span className="text-xs text-text-secondary">Rate unavailable</span>}
          </div>
        </div>
      </div>
    </article>
  );
}
