"use client";

import { useState } from "react";
import Link from "next/link";
import { displayINR } from "@/lib/utils/currency";

export default function HotelCard({ hotel, searchQuery = "" }) {
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  if (!hotel) return null;

  const images = hotel.images?.length ? hotel.images.map((image) => typeof image === "string" ? image : image.urlHd || image.url).filter(Boolean) : [hotel.mainPhoto || hotel.thumbnail || hotel.image || hotel.imageUrl || "/hotel-fallback.svg"];
  const offer = hotel.cheapestOffer;
  const money = offer?.suggestedSellingPrice || offer?.supplierTotal || offer?.price?.suggestedSellingPrice || offer?.price?.supplierTotal;
  const amount = money?.amount;
  const currency = money?.currency;
  const price = displayINR(amount, currency);
  const title = hotel.name || "Hotel";
  const location = [hotel.city, hotel.address].filter(Boolean).join(" · ") || hotel.location || "";
  const detailId = hotel.hotelId || hotel.slug || hotel.id;
  const detailHref = `/hotels/${detailId}${searchQuery ? `?${searchQuery}` : ""}`;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-border-muted/60 bg-surface-card shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg">
      {/* Photo with badges and wishlist button */}
      <div className="relative w-full aspect-[4/3] bg-surface-oyster overflow-hidden">
        <Link href={detailHref} className="block w-full h-full">
          <img
            src={images[activeImageIndex] || images[0]}
            alt={title}
            onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = "/hotel-fallback.svg"; }}
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
          />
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
        {hotel.curated && <div className="absolute top-3 left-3"><span className="rounded-full bg-white/95 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-on-surface shadow-sm">Curated property</span></div>}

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
              {location}
            </span>
            <div className="flex items-center gap-1 bg-badge-green-subtle px-2 py-0.5 rounded text-secondary shrink-0">
              {hotel.rating != null ? <><span className="text-xs font-bold">{hotel.rating}</span><span className="text-[10px]">★</span></> : <span className="text-[10px] font-medium">No verified rating</span>}
            </div>
          </div>

          {/* Title */}
          <Link href={detailHref} className="group-hover:text-primary transition-colors">
            <h2 className="font-serif text-lg md:text-xl font-semibold text-on-surface leading-tight">
              {title}
            </h2>
          </Link>
          <p className="text-xs text-text-secondary mt-0.5">
            {hotel.category ? `${hotel.category} · ` : hotel.stars ? `${hotel.stars}-star hotel · ` : ""}{hotel.reviewCount != null ? `${hotel.reviewCount} reviews` : hotel.curated ? "Verified property name · supplier match not confirmed" : "Guest rating unavailable"}
          </p>

          {/* Features */}
          <div className="space-y-1 pt-3">
            {(hotel.features || offer?.boardName && [offer.boardName] || []).slice(0, 2).map((feat, idx) => (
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
        <div className="pt-4 border-t border-border-muted/50 flex items-end justify-between">
          <div>
              <span className="text-xs text-text-secondary block">{offer ? `For ${offer.rooms || 1} room${offer.rooms === 1 ? "" : "s"} · taxes may vary` : "Price per night"}</span>
          </div>
          <div className="text-right">
            <div className="flex items-baseline justify-end gap-1">
              <span className={`font-serif ${hotel.curated ? "text-sm" : "text-xl"} font-bold text-primary`}>{hotel.curated ? "Price unavailable" : price}</span>
              {!hotel.curated && <span className="text-xs text-text-secondary">{offer ? "total" : "/ night"}</span>}
            </div>
          </div>
        </div>
        {!hotel.curated && <Link href={detailHref} className="mt-3 inline-flex min-h-10 items-center justify-center rounded-xl border border-primary/25 px-4 text-sm font-semibold text-primary transition-colors hover:border-primary hover:bg-primary hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">View details</Link>}
        {hotel.curated && <Link href={detailHref} className="rounded-lg bg-primary px-3 py-2 text-center text-sm font-semibold text-white">View details</Link>}
      </div>
    </article>
  );
}
