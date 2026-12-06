
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { buildCheckoutQuery } from "@/app/checkout/checkout-flow.mjs";
import {
  getSavedSupplierHotelIds,
  invalidateSavedSupplierHotelIds,
} from "@/components/hotels/wishlist-client";

const formatPrice = (amount, currency = "INR") =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));

export default function HotelDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();

  const hotelId = params.id;

  const checkIn = searchParams.get("checkIn");
  const checkOut = searchParams.get("checkOut");
  const adults = Number(searchParams.get("adults") || 2);
  const roomCount = Number(searchParams.get("rooms") || 1);
  const nationality = searchParams.get("nationality") || "IN";
  const searchContext = searchParams.toString();
  const searchResultsHref = searchParams.get("placeId") && checkIn && checkOut && searchContext
    ? `/hotels?${searchContext}`
    : "/";

  const [hotel, setHotel] = useState(null);
  const [offers, setOffers] = useState([]);
  const [selectedOffer, setSelectedOffer] = useState(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isSaved, setIsSaved] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(true);
  const [wishlistPending, setWishlistPending] = useState(false);
  const [wishlistError, setWishlistError] = useState("");
  const [shareMessage, setShareMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [ratesLoading, setRatesLoading] = useState(true);
  const [error, setError] = useState("");
  const [ratesError, setRatesError] = useState("");
  const missingStay = !hotelId || !checkIn || !checkOut;
  const displayedRatesLoading = !missingStay && ratesLoading;
  const displayedRatesError = missingStay
    ? "Search dates are missing. Please search for hotels again."
    : ratesError;

  useEffect(() => {
    let current = true;
    if (!hotelId) return () => { current = false; };
    getSavedSupplierHotelIds()
      .then((ids) => {
        if (!current) return;
        setIsSaved(ids.has(hotelId));
        setWishlistError("");
      })
      .catch((error) => {
        if (current) setWishlistError(error.status === 401 ? "Sign in to save this stay." : error.message);
      })
      .finally(() => { if (current) setWishlistLoading(false); });
    return () => { current = false; };
  }, [hotelId]);

  async function toggleWishlist() {
    if (!hotelId || wishlistLoading || wishlistPending) return;
    setWishlistPending(true);
    setWishlistError("");
    try {
      const response = await fetch("/api/wishlists", {
        method: isSaved ? "DELETE" : "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ supplierHotelId: hotelId }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.success !== true) {
        const error = new Error(result?.error?.message || (response.status === 401 ? "Sign in to save this stay." : "Could not update your saved stays."));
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

  async function shareStay() {
    const shareData = { title: hotel?.name || "Staylane stay", url: window.location.href };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        return;
      }
      if (!navigator.clipboard?.writeText) throw new Error("Sharing is unavailable in this browser.");
      await navigator.clipboard.writeText(shareData.url);
      setShareMessage("Link copied.");
    } catch (error) {
      if (error.name !== "AbortError") setShareMessage(error.message || "Could not share this stay.");
    }
  }

  useEffect(() => {
    if (!hotelId) return;

    const controller = new AbortController();

    async function loadHotel() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `/api/hotels/${encodeURIComponent(hotelId)}`,
          { signal: controller.signal }
        );

        const result = await response.json();

        if (!response.ok || result.success === false) {
          throw new Error(result.message || "Unable to load hotel details.");
        }

        const data = result.data ?? result;
        setHotel(data.hotel);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load hotel details.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadHotel();

    return () => controller.abort();
  }, [hotelId]);

  useEffect(() => {
    if (!hotelId || !checkIn || !checkOut) return;

    const controller = new AbortController();

    async function loadRates() {
      try {
        setRatesLoading(true);
        setRatesError("");
        setOffers([]);
        setSelectedOffer(null);

        const safeRoomCount = Math.min(Math.max(roomCount, 1), 4);
        const safeAdults = Math.min(Math.max(adults, 1), 24);
        const baseAdults = Math.floor(safeAdults / safeRoomCount);
        const extraAdults = safeAdults % safeRoomCount;

        const rooms = Array.from({ length: safeRoomCount }, (_, index) => ({
          adults: Math.max(1, baseAdults + (index < extraAdults ? 1 : 0)),
          children: [],
        }));

        const response = await fetch(
          `/api/hotels/${encodeURIComponent(hotelId)}/rates`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              checkIn,
              checkOut,
              rooms,
              nationality,
            }),
            signal: controller.signal,
          }
        );

        const result = await response.json();

        if (!response.ok || result.success === false) {
          throw new Error(result.message || "Unable to load room rates.");
        }

        const data = result.data ?? result;
        const availableOffers = Array.isArray(data.offers) ? data.offers : [];

        setOffers(availableOffers);
        setSelectedOffer(availableOffers[0] || null);
      } catch (err) {
        if (err.name !== "AbortError") {
          setRatesError(err.message || "Unable to load room rates.");
        }
      } finally {
        if (!controller.signal.aborted) setRatesLoading(false);
      }
    }

    loadRates();

    return () => controller.abort();
  }, [hotelId, checkIn, checkOut, adults, roomCount, nationality]);

  function handleContinue() {
    if (!selectedOffer?.offerToken) {
      setRatesError("This room does not have a valid booking offer. Please select another room.");
      return;
    }

    const query = buildCheckoutQuery(searchContext, {
      hotelId,
      offerToken: selectedOffer.offerToken,
      checkIn,
      checkOut,
      adults,
      rooms: roomCount,
      nationality,
      room: selectedOffer.name || selectedOffer.rooms?.[0]?.name || "Selected Room",
      price: selectedOffer.price?.supplierTotal,
      taxesPayableAtHotel: selectedOffer.price?.taxesPayableAtHotel,
    });

    router.push(`/checkout?${query.toString()}`);
  }

  if (loading) {
    return (
      <main className="mx-auto flex min-h-[60vh] w-full max-w-7xl items-center justify-center px-4 text-sm text-text-secondary">
        Loading hotel details...
      </main>
    );
  }

  if (error || !hotel) {
    return (
      <main className="mx-auto flex min-h-[60vh] w-full max-w-7xl flex-col items-center justify-center px-4 text-center">
        <p role="alert" className="text-sm text-red-600">{error || "Hotel not found."}</p>
        <Link href={searchResultsHref} className="mt-4 inline-block text-sm font-semibold text-primary underline">
          Back to search
        </Link>
      </main>
    );
  }

  const photos = hotel.images?.length
    ? hotel.images.map((image) => image.urlHd || image.url).filter(Boolean)
    : [hotel.mainPhoto || hotel.thumbnail].filter(Boolean);
  const activePhoto = photos[activeImageIndex] || photos[0];
  const gallerySidePhotos = photos
    .map((photo, index) => ({ photo, index }))
    .filter(({ index }) => index !== activeImageIndex)
    .slice(0, 2);
  const selectedAmount = selectedOffer?.price?.supplierTotal?.amount;
  const selectedCurrency = selectedOffer?.price?.supplierTotal?.currency || "INR";
  const address = [hotel.address, hotel.city, hotel.country].filter(Boolean).join(", ");

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-5 md:px-8 md:py-8">
      <div className="flex items-center justify-between gap-3">
        <Link href={searchResultsHref} className="inline-flex items-center gap-2 text-xs font-semibold text-primary hover:text-primary-hover">
          <span className="material-symbols-outlined text-[18px]">west</span>
          {hotel.city ? `${hotel.city} stays` : "Back to hotels"}
        </Link>
        <div className="flex items-center gap-2">
          {hotel.stars ? <span className="rounded-full bg-surface-sand px-3 py-1 text-xs font-semibold text-on-surface">{hotel.stars} star stay</span> : null}
          <button type="button" onClick={shareStay} aria-label="Share this stay" className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-surface-sand text-on-surface transition hover:bg-surface-oyster">
            <span className="material-symbols-outlined text-[19px]" aria-hidden="true">share</span>
          </button>
          <button type="button" onClick={toggleWishlist} disabled={wishlistLoading || wishlistPending} aria-pressed={isSaved} aria-label={isSaved ? "Remove stay from saved hotels" : "Save stay"} className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-surface-sand text-primary transition hover:bg-surface-oyster disabled:opacity-60">
            <span className="material-symbols-outlined text-[19px]" style={{ fontVariationSettings: isSaved ? "'FILL' 1" : "'FILL' 0" }}>favorite</span>
          </button>
        </div>
      </div>
      {shareMessage && <p role="status" className="text-right text-xs text-text-secondary">{shareMessage}</p>}
      {wishlistError && <p role="status" className="text-xs text-text-secondary">{wishlistError}{wishlistError.includes("Sign in") && <> <Link className="font-semibold text-primary underline" href={`/auth/login?next=${encodeURIComponent(`${typeof window !== "undefined" ? window.location.pathname + window.location.search : `/hotels/${hotelId}`}`)}`}>Sign in</Link></>}</p>}

      <header className="flex flex-col gap-2">
        <h1 className="font-serif text-3xl font-semibold text-on-surface md:text-4xl">{hotel.name}</h1>
        {address && <p className="flex items-center gap-1.5 text-sm text-text-secondary"><span className="material-symbols-outlined text-[17px]">location_on</span>{address}</p>}
        {(hotel.rating || hotel.reviewCount) ? (
          <p className="flex items-center gap-2 text-xs text-text-secondary">
            {hotel.rating && <span className="font-semibold text-on-surface">{hotel.rating} rating</span>}
            {hotel.rating && hotel.reviewCount ? <span>·</span> : null}
            {hotel.reviewCount ? <span>{hotel.reviewCount} reviews</span> : null}
          </p>
        ) : null}
      </header>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-label="Hotel photos" className="min-w-0">
          {activePhoto ? (
            <>
              <div className={`relative grid aspect-[4/3] grid-cols-3 overflow-hidden rounded-2xl bg-surface-oyster shadow-sm md:aspect-[16/8] ${photos.length > 1 ? "md:grid-rows-2 md:gap-2" : ""}`}>
                <div className={`relative h-full min-h-0 overflow-hidden ${photos.length > 1 ? "col-span-3 md:col-span-2 md:row-span-2" : "col-span-3"}`}>
                  <img src={activePhoto} alt={hotel.name} draggable="false" className="h-full w-full select-none object-cover" />
                  {photos.length > 1 && <span className="absolute bottom-3 left-3 rounded-full bg-black/70 px-3 py-1 text-xs font-medium text-white">Photo {activeImageIndex + 1} of {photos.length}</span>}
                </div>
                {gallerySidePhotos.map(({ photo, index }) => (
                  <button
                    key={`${photo}-${index}`}
                    type="button"
                    onClick={() => setActiveImageIndex(index)}
                    aria-label={`Show hotel photo ${index + 1} of ${photos.length}`}
                    className={`relative hidden min-h-0 overflow-hidden md:block ${gallerySidePhotos.length === 1 ? "md:row-span-2" : ""}`}
                  >
                    <img src={photo} alt="" draggable="false" className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.03]" />
                  </button>
                ))}
              </div>
              {photos.length > 1 && (
                <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                  {photos.map((photo, index) => (
                    <button key={`${photo}-${index}`} type="button" onClick={() => setActiveImageIndex(index)} aria-label={`Show hotel photo ${index + 1}`} aria-pressed={activeImageIndex === index} className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg ${activeImageIndex === index ? "ring-2 ring-primary ring-offset-2" : "opacity-80 hover:opacity-100"}`}>
                      <img src={photo} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="flex aspect-[4/3] items-center justify-center rounded-2xl bg-surface-oyster text-sm text-text-secondary md:aspect-[16/8]">No hotel photos available</div>
          )}
        </section>

        <aside className="hidden lg:block">
          <div className="sticky top-24 flex flex-col gap-4 rounded-2xl border border-border-muted/60 bg-surface-card p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3 border-b border-border-muted/50 pb-4">
              <div>
                <p className="font-serif text-2xl font-bold text-primary">{selectedAmount != null ? formatPrice(selectedAmount, selectedCurrency) : "—"}</p>
                <p className="text-[11px] text-text-secondary">Supplier rate · final price confirmed during booking</p>
              </div>
              {selectedOffer?.price?.hasTaxesPayableAtHotel && <span className="rounded bg-surface-sand px-2 py-1 text-[10px] font-semibold text-text-secondary">Some taxes payable at hotel</span>}
            </div>
            <div className="rounded-xl bg-surface-sand p-3 text-xs">
              <div className="flex justify-between gap-3"><span className="text-text-secondary">Room</span><span className="truncate font-semibold text-on-surface">{selectedOffer?.name || "Select an available room"}</span></div>
              <div className="mt-2 flex justify-between gap-3"><span className="text-text-secondary">Dates</span><span className="font-medium text-on-surface">{checkIn || "—"} – {checkOut || "—"}</span></div>
              <div className="mt-2 flex justify-between gap-3"><span className="text-text-secondary">Guests</span><span className="font-medium text-on-surface">{adults} adults · {roomCount} room(s)</span></div>
            </div>
            {selectedOffer && <button type="button" onClick={handleContinue} className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-hover"><span>Continue to checkout</span><span className="material-symbols-outlined text-[18px]">arrow_forward</span></button>}
            <p className="text-center text-[11px] text-text-secondary">Your reservation is not confirmed until payment and supplier confirmation complete.</p>
          </div>
        </aside>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-8">
          {hotel.description && <section className="flex flex-col gap-3"><h2 className="font-serif text-xl font-semibold text-on-surface">About this stay</h2><p className="whitespace-pre-line text-sm leading-7 text-text-secondary">{hotel.description}</p></section>}

          {hotel.facilities?.length > 0 && (
            <section aria-labelledby="hotel-amenities-heading" className="rounded-2xl border border-border-muted/60 bg-surface-card p-5 md:p-6">
              <div className="flex items-baseline justify-between gap-3">
                <h2 id="hotel-amenities-heading" className="font-serif text-xl font-semibold text-on-surface">Amenities</h2>
                <span className="text-xs text-text-secondary">{hotel.facilities.length} listed</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {hotel.facilities.map((facility) => (
                  <div key={facility.id || facility.name} className="flex items-start gap-2 rounded-xl bg-surface-sand/60 p-3 text-xs leading-relaxed text-on-surface">
                    <span aria-hidden="true" className="material-symbols-outlined text-[18px] text-secondary">check_circle</span>
                    <span>{facility.name}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="rounded-2xl border border-border-muted/60 bg-surface-card p-5 md:p-6">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div><h2 className="font-serif text-xl font-semibold text-on-surface">Available rooms</h2><p className="mt-1 text-xs text-text-secondary">{checkIn || "Dates missing"} – {checkOut || ""} · {adults} adults · {roomCount} room(s)</p></div>
              <span className="text-[11px] text-text-secondary">Live supplier availability</span>
            </div>

            {displayedRatesLoading && (
              <p role="status" className="mt-5 rounded-xl bg-surface-sand/60 p-4 text-sm text-text-secondary">
                Checking live room availability and supplier prices...
              </p>
            )}
            {displayedRatesError && (
              <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
                {displayedRatesError}
              </p>
            )}

            {!displayedRatesLoading && !displayedRatesError && offers.length > 0 && (
              <div className="mt-5 flex flex-col gap-3">
                {offers.map((offer, index) => {
                  const isSelected = selectedOffer === offer;
                  const amount = offer.price?.supplierTotal?.amount;
                  const currency = offer.price?.supplierTotal?.currency || "INR";
                  const roomName = offer.name || offer.rooms?.[0]?.name || "Available room";
                  const board = offer.rooms?.[0]?.boardName || offer.rooms?.[0]?.boardType;
                  const taxesAtProperty = offer.price?.taxesPayableAtHotel;

                  return (
                    <button
                      key={offer.offerToken || offer.offerId || index}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedOffer(offer)}
                      className={`w-full rounded-2xl border p-4 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:p-5 ${isSelected ? "border-primary bg-surface-sand/60 shadow-sm" : "border-border-muted/60 bg-white hover:border-primary/50 hover:shadow-sm"}`}
                    >
                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-semibold text-on-surface">{roomName}</h3>
                            {isSelected && <span className="rounded-full bg-badge-green-subtle px-2.5 py-1 text-[10px] font-bold text-secondary">Selected</span>}
                          </div>
                          {board && <p className="mt-1 text-xs text-text-secondary">{board}</p>}
                          <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
                            <span className="rounded-full bg-surface-sand px-2.5 py-1 text-text-secondary">
                              {offer.refundable === true ? "Refundable" : offer.refundable === false ? "Non-refundable" : "Refund policy not specified"}
                            </span>
                            {offer.rooms?.length > 1 && <span className="rounded-full bg-surface-sand px-2.5 py-1 text-text-secondary">Rate covers {offer.rooms.length} rooms</span>}
                          </div>
                          {offer.price?.hasTaxesPayableAtHotel && (
                            <p className="mt-2 text-[11px] text-text-secondary">
                              Taxes payable at property{taxesAtProperty?.amount != null ? ` · ${formatPrice(taxesAtProperty.amount, taxesAtProperty.currency || currency)}` : ""}
                            </p>
                          )}
                        </div>
                        <div className="shrink-0 border-t border-border-muted/50 pt-3 sm:border-0 sm:pt-0 sm:text-right">
                          <p className="font-serif text-xl font-bold text-primary">{formatPrice(amount, currency)}</p>
                          <p className="text-[10px] text-text-secondary">Supplier total · subject to prebooking</p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
            {!displayedRatesLoading && !displayedRatesError && offers.length === 0 && (
              <p className="mt-5 rounded-xl bg-surface-sand p-4 text-sm text-text-secondary">
                No available rooms were found for these dates.
              </p>
            )}
          </section>

          {(hotel.checkIn?.start || hotel.checkIn?.end || hotel.checkOut?.time || hotel.importantInformation) && <section className="rounded-2xl border border-border-muted/60 bg-surface-card p-5"><h2 className="font-serif text-lg font-semibold text-on-surface">Before you arrive</h2><div className="mt-3 flex flex-wrap gap-x-8 gap-y-3 text-xs">{hotel.checkIn?.start && <p><span className="block text-text-secondary">Check-in from</span><span className="font-medium text-on-surface">{hotel.checkIn.start}</span></p>}{hotel.checkIn?.end && <p><span className="block text-text-secondary">Check-in until</span><span className="font-medium text-on-surface">{hotel.checkIn.end}</span></p>}{hotel.checkOut?.time && <p><span className="block text-text-secondary">Check-out</span><span className="font-medium text-on-surface">{hotel.checkOut.time}</span></p>}</div>{hotel.importantInformation && <p className="mt-4 whitespace-pre-line text-xs leading-6 text-text-secondary">{hotel.importantInformation}</p>}</section>}
        </div>

        <div className="lg:hidden">
          {selectedOffer && <div className="fixed inset-x-0 bottom-16 z-30 border-t border-border-muted/60 bg-surface-card/95 p-3 shadow-[0_-4px_20px_rgba(28,26,24,0.08)] backdrop-blur md:bottom-0">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-1"><div className="min-w-0"><p className="font-serif text-lg font-bold text-primary">{formatPrice(selectedAmount, selectedCurrency)}</p><p className="truncate text-[10px] text-text-secondary">{selectedOffer.name || "Selected room"} · supplier rate</p></div><button type="button" onClick={handleContinue} className="shrink-0 rounded-xl bg-primary px-5 py-3 text-xs font-semibold text-white">Continue</button></div>
          </div>}
        </div>
      </div>
    </div>
  );
}
