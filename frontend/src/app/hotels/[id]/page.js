"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { HOTELS } from "@/lib/data/hotels";
import Footer from "@/components/layout/Footer";
import { displayINR } from "@/lib/utils/currency";

export default function HotelDetailPage() {
  const params = useParams();
  const router = useRouter();

  // Find hotel or fallback to Casa Santo Domingo
  const hotel =
    HOTELS.find((h) => h.id === params.id || h.slug === params.id) || HOTELS[0];
  const formatPrice = (amount) => displayINR(amount, hotel.currencyCode);

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isSaved, setIsSaved] = useState(true);
  const [selectedSuite, setSelectedSuite] = useState(
    hotel.suites && hotel.suites.length > 1 ? hotel.suites[1] : hotel.suites?.[0]
  );
  const [showShareToast, setShowShareToast] = useState(false);

  const handleShare = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: hotel.name,
          text: `Check out ${hotel.name} on Staylane`,
          url: window.location.href,
        });
      } catch (err) {}
    } else {
      navigator.clipboard?.writeText(window.location.href);
      setShowShareToast(true);
      setTimeout(() => setShowShareToast(false), 2000);
    }
  };

  const handleProceedToCheckout = () => {
    router.push(
      `/checkout?hotel=${hotel.slug}&suite=${encodeURIComponent(
        selectedSuite?.name || "Deluxe King Room"
        )}&price=${selectedSuite?.price ?? ""}`
    );
  };

  return (
    <div className="flex flex-col w-full min-h-screen">
      {/* Top Breadcrumb & Share Section */}
      <section className="max-w-7xl mx-auto w-full px-4 md:px-8 pt-4 pb-3 flex items-center justify-between">
        <Link
          href="/hotels"
          className="inline-flex items-center gap-1.5 text-primary hover:text-primary-hover text-xs font-semibold transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">west</span>
          <span>{hotel.city || "Oaxaca Centro"} stays</span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleShare}
            aria-label="Share this stay"
            className="w-9 h-9 rounded-full bg-surface-sand flex items-center justify-center text-on-surface hover:bg-surface-oyster transition-all active:scale-95 cursor-pointer relative"
          >
            <span className="material-symbols-outlined text-[18px]">share</span>
            {showShareToast && (
              <span className="absolute -bottom-8 right-0 bg-on-surface text-white text-[10px] px-2 py-0.5 rounded shadow whitespace-nowrap">
                Link copied!
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsSaved(!isSaved)}
            aria-label="Save to wishlist"
            className="w-9 h-9 rounded-full bg-surface-sand flex items-center justify-center text-primary hover:bg-surface-oyster transition-all active:scale-95 cursor-pointer"
          >
            <span
              className="material-symbols-outlined text-[18px]"
              style={{ fontVariationSettings: isSaved ? "'FILL' 1" : "'FILL' 0" }}
            >
              favorite
            </span>
          </button>
        </div>
      </section>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto w-full px-4 md:px-8 pb-32 flex flex-col lg:flex-row gap-10">
        {/* Left Column: Photos & Details */}
        <div className="flex-1 flex flex-col gap-8">
          {/* Gallery Section */}
          <section className="flex flex-col gap-3">
            <div className="relative w-full aspect-[4/3] md:aspect-[16/10] rounded-2xl overflow-hidden shadow-sm bg-surface-container">
              <img
                src={hotel.images[activeImageIndex] || hotel.images[0]}
                alt={hotel.name}
                className="w-full h-full object-cover select-none transition-all duration-300"
              />

              {/* Verified Badge */}
              <div className="absolute top-3 left-3 flex items-center gap-1.5 px-3 py-1.5 bg-surface-card/95 backdrop-blur-md rounded-full text-secondary shadow-sm">
                <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                  verified
                </span>
                <span className="text-[11px] font-bold uppercase tracking-wider text-secondary">
                  Verified Staylane Craft
                </span>
              </div>

              {/* Photo Counter Pill */}
              <div className="absolute bottom-3 right-3 flex items-center gap-1 px-3 py-1 bg-black/75 backdrop-blur-sm rounded-full text-white shadow-sm text-xs font-medium">
                <span className="material-symbols-outlined text-[15px]">photo_library</span>
                <span>
                  {activeImageIndex + 1} of {hotel.images.length} photos
                </span>
              </div>
            </div>

            {/* Thumbnail Strip */}
            <div className="flex items-center gap-3 overflow-x-auto pb-1 no-scrollbar">
              {hotel.images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImageIndex(idx)}
                  className={`relative flex-shrink-0 w-20 h-16 rounded-xl overflow-hidden transition-all cursor-pointer ${
                    activeImageIndex === idx ? "ring-2 ring-primary ring-offset-2" : "opacity-80 hover:opacity-100"
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </section>

          {/* Hotel Header & Attributes */}
          <section className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded bg-badge-green-subtle text-secondary text-xs font-bold">
                ★ {hotel.rating} {hotel.ratingLabel}
              </span>
              <span className="text-text-secondary text-xs">{hotel.reviewCount} verified stays</span>
            </div>

            <h1 className="font-serif text-3xl md:text-4xl font-semibold text-on-surface tracking-tight leading-snug">
              {hotel.name}
            </h1>

            <div className="flex items-start gap-2 text-text-secondary">
              <span className="material-symbols-outlined text-[18px] text-primary shrink-0 mt-0.5">location_on</span>
              <p className="text-xs sm:text-sm leading-relaxed">
                {hotel.address}
              </p>
            </div>

            {/* Editorial Key Attributes Badges */}
            <div className="flex flex-wrap gap-2 pt-2">
              {hotel.badges?.map((b, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-sand text-on-surface text-xs font-medium"
                >
                  <span className={`material-symbols-outlined text-[16px] ${b.color}`}>{b.icon}</span>
                  <span>{b.label}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Staylane Honest Review Highlight Quote Card */}
          {hotel.reviewQuote && (
            <section className="bg-surface-card rounded-2xl p-5 md:p-6 shadow-sm border border-border-muted/50 flex flex-col gap-3">
              <div className="flex items-center gap-2 text-primary">
                <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                  format_quote
                </span>
                <span className="text-[11px] uppercase tracking-wider font-bold text-text-secondary">
                  The Staylane Honest Lens
                </span>
              </div>

              <blockquote className="font-serif text-base md:text-lg italic text-on-surface leading-snug">
                “{hotel.reviewQuote.text}”
              </blockquote>

              <div className="mt-2 flex items-center justify-between text-xs text-text-secondary">
                <span className="flex items-center gap-2 font-medium">
                  <span className="w-6 h-6 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center font-bold text-xs">
                    {hotel.reviewQuote.author[0]}
                  </span>
                  <span>{hotel.reviewQuote.author} · {hotel.reviewQuote.detail}</span>
                </span>
                <span className="text-secondary font-semibold">Verified Resident</span>
              </div>
            </section>
          )}

          {/* Available Room Selection */}
          <section className="flex flex-col gap-4">
            <div className="flex items-baseline justify-between">
              <h2 className="font-serif text-2xl font-semibold text-on-surface">Available Suites</h2>
              <span className="text-xs text-text-secondary">Oct 14 – 19 (5 nights)</span>
            </div>

            <div className="space-y-4">
              {hotel.suites?.map((suite) => {
                const isSelected = selectedSuite?.id === suite.id;
                return (
                  <div
                    key={suite.id}
                    className={`bg-surface-card rounded-2xl overflow-hidden shadow-sm border transition-all ${
                      isSelected
                        ? "border-primary ring-2 ring-primary/20 shadow-md"
                        : "border-border-muted/60 hover:border-border-muted"
                    }`}
                  >
                    <div className="relative w-full aspect-[16/9] md:aspect-[21/9]">
                      <img src={suite.image} alt={suite.name} className="w-full h-full object-cover" />
                      {isSelected && (
                        <div className="absolute top-3 left-3 px-3 py-1 bg-primary text-white rounded text-[11px] uppercase tracking-wider font-bold">
                          Selected Room
                        </div>
                      )}
                      <div className="absolute top-3 right-3 px-3 py-1 bg-surface-card/90 backdrop-blur-sm rounded text-on-surface text-[11px] font-medium">
                        {suite.size}
                      </div>
                    </div>

                    <div className="p-4 md:p-6 flex flex-col gap-3">
                      <div>
                        <h3 className="font-serif text-lg md:text-xl font-semibold text-on-surface">
                          {suite.name}
                        </h3>
                        <p className="text-xs text-text-secondary mt-0.5">{suite.desc}</p>
                      </div>

                      {/* Amenities Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 my-2 text-text-secondary text-xs">
                        {suite.amenities?.map((am, i) => (
                          <div key={i} className="flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-[17px] text-on-surface">{am.icon}</span>
                            <span>{am.label}</span>
                          </div>
                        ))}
                      </div>

                      <div className="bg-badge-green-subtle rounded-xl p-2.5 text-secondary text-xs font-medium flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[16px]">check_circle</span>
                        <span>{suite.cancellation}</span>
                      </div>

                      <div className="pt-3 border-t border-border-muted/40 flex items-end justify-between">
                        <div>
                          <div className="flex items-baseline gap-1">
                            <span className="font-serif text-2xl font-bold text-on-surface">{formatPrice(suite.price)}</span>
                            <span className="text-xs text-text-secondary">/ night</span>
                          </div>
                          <p className="text-[11px] text-text-secondary">
                            Total {formatPrice(suite.total)} ({suite.nights} nights, all taxes incl.)
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedSuite(suite)}
                          className={`px-5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                            isSelected
                              ? "bg-badge-green-subtle text-secondary font-bold flex items-center gap-1"
                              : "bg-surface-sand text-primary hover:bg-primary-subtle"
                          }`}
                        >
                          {isSelected ? (
                            <>
                              <span className="material-symbols-outlined text-[16px]">done</span>
                              <span>Selected</span>
                            </>
                          ) : (
                            "Select Suite"
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Property Policies & Honest Transparency */}
          <section className="bg-surface-sand rounded-2xl p-5 md:p-6 text-on-surface border border-border-muted/50">
            <h3 className="font-serif text-lg font-semibold mb-4">Staylane Integrity & Policies</h3>
            <div className="space-y-4 text-xs">
              <div className="flex items-start gap-3">
                <span className="material-symbols-outlined text-[20px] text-primary shrink-0">schedule</span>
                <div>
                  <p className="font-semibold text-on-surface">Check-in: 15:00 · Check-out: 11:00</p>
                  <p className="text-text-secondary">
                    Complimentary luggage holding and flexible late check-out upon suite availability.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="material-symbols-outlined text-[20px] text-secondary shrink-0">volume_off</span>
                <div>
                  <p className="font-semibold text-on-surface">Our Sound Guarantee</p>
                  <p className="text-text-secondary">
                    Verified double-glazed courtyard windows and interior-facing layouts for uncompromised sleep quality.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="material-symbols-outlined text-[20px] text-tertiary shrink-0">local_bar</span>
                <div>
                  <p className="font-semibold text-on-surface">Resident Mezcal Tastings</p>
                  <p className="text-text-secondary">
                    Daily complimentary courtyard pour at 18:00 showcasing artisanal Oaxacan palenques.
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Desktop Booking Sidebar */}
        <div className="hidden lg:block w-88 shrink-0">
          <div className="sticky top-24 bg-surface-card rounded-2xl p-6 shadow-md border border-border-muted/60 flex flex-col gap-5">
            <div className="flex justify-between items-baseline border-b border-border-muted/50 pb-4">
              <div>
                <span className="font-serif text-3xl font-bold text-primary">{formatPrice(selectedSuite?.price)}</span>
                <span className="text-xs text-text-secondary"> / night</span>
              </div>
              <span className="text-xs text-secondary font-semibold bg-badge-green-subtle px-2 py-0.5 rounded">
                Taxes included
              </span>
            </div>

            <div className="bg-surface-sand rounded-xl p-3 flex flex-col gap-2 text-xs">
              <div className="flex justify-between text-text-secondary">
                <span>Selected:</span>
                <span className="font-semibold text-on-surface truncate">{selectedSuite?.name}</span>
              </div>
              <div className="flex justify-between text-text-secondary">
                <span>Dates:</span>
                <span className="font-medium text-on-surface">Oct 14 – 19 (5 nights)</span>
              </div>
              <div className="flex justify-between text-text-secondary">
                <span>Guests:</span>
                <span className="font-medium text-on-surface">2 adults</span>
              </div>
            </div>

            <div className="space-y-2 text-xs text-text-secondary border-b border-border-muted/50 pb-4">
              <div className="flex justify-between">
                <span>{formatPrice(selectedSuite?.price)} × {selectedSuite?.nights || 0} nights</span>
                <span className="font-semibold text-on-surface">{formatPrice(selectedSuite?.total)}</span>
              </div>
              <div className="flex justify-between text-secondary">
                <span>Direct booking guarantee</span>
                <span className="font-semibold">Included</span>
              </div>
            </div>

            <button
              onClick={handleProceedToCheckout}
              type="button"
              className="w-full py-3.5 bg-primary hover:bg-primary-hover active:scale-[0.99] text-white rounded-xl font-semibold text-sm shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <span>Reserve {selectedSuite?.name.split(" ")[0]}</span>
              <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </button>

            <p className="text-[11px] text-center text-text-secondary">
              Zero upfront risk. Free cancellation until Oct 12.
            </p>
          </div>
        </div>
      </div>

      {/* Sticky Mobile Bottom Booking Bar matching Screen 2 */}
      <div className="lg:hidden fixed bottom-16 sm:bottom-0 left-0 right-0 z-40 bg-surface-card/95 backdrop-blur-md border-t border-border-muted/50 shadow-[0_-4px_20px_rgba(28,26,24,0.08)]">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex flex-col min-w-0">
            <div className="flex items-baseline gap-1">
              <span className="font-serif text-xl font-bold text-on-surface">
                {formatPrice(selectedSuite?.price)}
              </span>
              <span className="text-xs text-text-secondary">/ night</span>
            </div>
            <p className="text-[11px] text-text-secondary truncate">
              Total {formatPrice(selectedSuite?.total)} · {selectedSuite?.nights || 0} nights (all taxes incl.)
            </p>
          </div>

          <button
            onClick={handleProceedToCheckout}
            type="button"
            className="h-11 px-5 rounded-xl bg-primary hover:bg-primary-hover active:scale-95 text-white font-semibold text-xs flex items-center justify-center gap-1.5 shrink-0 shadow-sm transition-all cursor-pointer"
          >
            <span>Reserve {selectedSuite?.name.split(" ")[0] || "Room"}</span>
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </button>
        </div>
      </div>

      <Footer />
    </div>
  );
}

