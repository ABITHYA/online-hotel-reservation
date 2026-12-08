"use client";

import Link from "next/link";
import WishlistButton from "@/components/hotels/WishlistButton";
import { customerPrice } from "@/lib/pricing/service-fee.mjs";

// Shown when a hotel has no photo, or its photo fails to load
const FALLBACK_IMAGE = "/hotel-fallback.svg";
const showFallback = (event) => {
  if (!event.currentTarget.src.endsWith(FALLBACK_IMAGE)) event.currentTarget.src = FALLBACK_IMAGE;
};

const money = (value) => {
  const amount = value?.amount;
  const currency = value?.currency;
  if (!Number.isFinite(amount) || !currency) return null;
  try { return new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 0 }).format(amount); }
  catch { return `${currency} ${amount}`; }
};

export default function HotelCard({ hotel, search }) {
  const offer = hotel?.cheapestOffer;
  // What the guest pays: supplier total (taxes included) plus the service fee
  const price = money(customerPrice(offer?.supplierTotal));
  const location = [hotel?.city, hotel?.countryCode].filter(Boolean).join(", ");
  const detailHref = `/hotels/${encodeURIComponent(hotel.hotelId)}?${new URLSearchParams(search).toString()}`;

  return <article className="relative overflow-hidden rounded-2xl border border-border-muted bg-white transition-shadow hover:shadow-[0_12px_36px_rgba(37,40,36,.09)]">
    <div className="absolute right-3 top-3 z-10"><WishlistButton hotelId={hotel.hotelId}/></div>
    <Link href={detailHref} className="group block">
      <div className="relative aspect-[4/3] overflow-hidden bg-surface-sand sm:aspect-[16/10]">
        <img src={hotel.mainPhoto || hotel.thumbnail || FALLBACK_IMAGE} alt={hotel.name} loading="lazy" onError={showFallback} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.025]" />
        {Number.isFinite(hotel.stars) && <span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-on-surface">{hotel.stars} star{hotel.stars === 1 ? "" : "s"}</span>}
      </div>
      <div className="p-5">
        <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="line-clamp-1 text-xs font-medium uppercase tracking-[.09em] text-text-secondary">{location || hotel.address || ""}</p><h2 className="mt-1 font-serif text-xl font-medium leading-snug text-on-surface group-hover:text-primary">{hotel.name}</h2></div>
          {Number.isFinite(hotel.rating) && <span className="shrink-0 rounded-lg bg-primary px-2.5 py-2 text-sm font-semibold text-white" aria-label={`Guest rating ${hotel.rating}`}>{hotel.rating}</span>}
        </div>
        <div className="mt-5 flex items-end justify-between gap-3 border-t border-border-muted pt-4">
          <div className="text-xs leading-5 text-text-secondary">{offer?.rooms ? `${offer.rooms} room${offer.rooms === 1 ? "" : "s"} · ` : ""}{offer?.boardName || "Rate details available"}{offer?.taxesExcluded && <span className="block">Some fees payable at property</span>}</div>
          <div className="text-right">{price && <><p className="text-[11px] text-text-secondary">Total incl. taxes &amp; fees</p><p className="font-sans text-xl font-semibold tabular-nums text-on-surface">{price}</p></>}<span className="text-xs font-semibold text-primary">View stay <span aria-hidden="true">→</span></span></div>
        </div>
      </div>
    </Link>
  </article>;
}
