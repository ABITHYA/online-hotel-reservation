"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

export default function HotelCard({ hotel }) {
  const [isSaved, setIsSaved] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const searchParams = useSearchParams();

const hotelHref = `/hotels/${hotel.slug || hotel.id}?${searchParams.toString()}`;
  if (!hotel) return null;
  const formatPrice = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: hotel.currency || "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));

  const images = hotel.images && hotel.images.length > 0 ? hotel.images : [hotel.image || hotel.imageUrl];

  return (
    <article className="bg-surface-card rounded-2xl overflow-hidden shadow-sm border border-border-muted/50 flex flex-col group hover:shadow-md transition-all duration-300">
      {/* Photo with badges and wishlist button */}
      <div className="relative w-full aspect-[4/3] bg-surface-oyster overflow-hidden">
        <Link href={hotelHref} className="block w-full h-full">
          <img
            src={images[activeImageIndex] || images[0]}
            alt={hotel.name}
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

        {/* Wishlist Button */}
        <button
          aria-label={`Save ${hotel.name} to wishlist`}
          onClick={(e) => {
            e.stopPropagation();
            setIsSaved(!isSaved);
          }}
          type="button"
          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-surface-card/90 backdrop-blur-md text-on-surface flex items-center justify-center shadow-sm hover:text-primary active:scale-90 transition-all cursor-pointer"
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
            <div className="flex items-center gap-1 bg-badge-green-subtle px-2 py-0.5 rounded text-secondary shrink-0">
              <span className="text-xs font-bold">{hotel.rating}</span>
              <span className="text-[10px]">★</span>
            </div>
          </div>

          {/* Title */}
          <Link href={`/hotels/${hotel.slug || hotel.id}`} className="group-hover:text-primary transition-colors">
            <h2 className="font-serif text-lg md:text-xl font-semibold text-on-surface leading-tight">
              {hotel.name}
            </h2>
          </Link>
          <p className="text-xs text-text-secondary mt-0.5">
            {hotel.ratingLabel || "Exceptional"} ({hotel.reviewCount || 120} reviews)
          </p>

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
<div className="pt-4 border-t border-border-muted/50 flex items-end justify-between">
  <div>
    <span className="text-xs text-text-secondary block">
      Total {formatPrice(
        hotel.totalPrice ||
        hotel.pricePerNight * (hotel.totalNights || 5)
      )} ({hotel.totalNights || 5} nights · taxes incl.)
    </span>
  </div>

  <div className="text-right">
    <div className="flex items-baseline justify-end gap-1">
      {hotel.originalPrice && (
        <span className="line-through text-xs text-text-secondary">
          {formatPrice(hotel.originalPrice)}
        </span>
      )}

      <span className="font-serif text-xl font-bold text-primary">
        {formatPrice(hotel.pricePerNight)}
      </span>

      <span className="text-xs text-text-secondary">/ night</span>
    </div>
  </div>
</div>
      </div>
    </article>
  );
}
