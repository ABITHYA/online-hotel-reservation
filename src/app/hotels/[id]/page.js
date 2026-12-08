"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import Footer from "@/components/layout/Footer";
import WishlistButton from "@/components/hotels/WishlistButton";
import HotelPublicReviews from "@/components/hotels/HotelPublicReviews";
import { getHotel, getHotelRates } from "@/lib/api/hotels";
import { displayINR } from "@/lib/utils/currency";
import { customerPrice, SERVICE_FEE_PERCENT } from "@/lib/pricing/service-fee.mjs";

const FALLBACK_IMAGE = "/hotel-fallback.svg";
const dateAfter = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

const moneyText = (money) => money?.amount == null
  ? "Price unavailable"
  : displayINR(money.amount, money.currency);

function HotelDetailContent() {
  const { id } = useParams();
  const params = useSearchParams();
  const router = useRouter();
  const hotelId = Array.isArray(id) ? id[0] : id;
  const stay = useMemo(() => {
    let children = [];
    try {
      children = JSON.parse(params.get("childAges") || "[]")
        .filter((age) => Number.isInteger(age) && age >= 0 && age <= 17)
        .slice(0, 4);
    } catch {}

    // `adults` is the total for the stay, split across rooms the same way the
    // results page splits it, so both pages quote the same occupancy.
    const roomCount = Math.min(4, Math.max(1, Number(params.get("roomCount") || params.get("rooms")) || 1));
    const adults = Math.min(roomCount * 6, Math.max(roomCount, Number(params.get("adults")) || 2));
    return {
      checkIn: params.get("checkIn") || dateAfter(14),
      checkOut: params.get("checkOut") || dateAfter(17),
      rooms: Array.from({ length: roomCount }, (_, i) => ({
        adults: Math.floor(adults / roomCount) + (i < adults % roomCount ? 1 : 0),
        children: i === 0 ? children : [],
      })),
      nationality: "IN",
    };
  }, [params]);

  const [hotel, setHotel] = useState(null);
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeImage, setActiveImage] = useState(0);
  const [selected, setSelected] = useState("");

  useEffect(() => {
    if (!hotelId) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      setError("");
      Promise.all([
        getHotel(hotelId, controller.signal),
        getHotelRates(hotelId, stay, controller.signal),
      ])
        .then(([content, rates]) => {
          setHotel(content?.hotel || null);
          setOffers(Array.isArray(rates?.offers) ? rates.offers : []);
          setSelected("");
          setActiveImage(0);
        })
        .catch((err) => {
          if (err.name !== "AbortError") {
            setHotel(null);
            setOffers([]);
            setError(err.message || "Unable to load hotel details.");
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 0);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [hotelId, stay]);

  const photos = useMemo(() => {
    const fromGallery = Array.isArray(hotel?.images)
      ? hotel.images.map((photo) => photo?.urlHd || photo?.url).filter(Boolean)
      : [];
    const available = fromGallery.length
      ? fromGallery
      : [hotel?.mainPhoto, hotel?.thumbnail].filter(Boolean);
    return [...new Set(available.length ? available : [FALLBACK_IMAGE])];
  }, [hotel]);

  const nights = Math.max(
    1,
    (Date.parse(`${stay.checkOut}T00:00:00Z`) - Date.parse(`${stay.checkIn}T00:00:00Z`)) / 86400000
  );
  const chosen = offers.find((offer) => offer.offerToken === selected && offer.offerId) || null;
  // Customer total: supplier price (taxes included) plus the service fee
  const chosenPrice = customerPrice(chosen?.price?.supplierTotal);
  const query = params.toString();
  const guestCount = stay.rooms.reduce(
    (sum, room) => sum + room.adults + room.children.length,
    0
  );

  const bookNow = () => {
    if (!hotelId || !chosen?.offerId || !chosen?.offerToken || !chosenPrice?.amount) return;

    const checkout = new URLSearchParams({
      hotelId,
      hotelName: hotel?.name || hotelId,
      roomName: chosen.rooms?.[0]?.name || "",
      offerToken: chosen.offerToken,
      checkIn: stay.checkIn,
      checkOut: stay.checkOut,
      rooms: JSON.stringify(stay.rooms),
      stayQuery: query,
      estimate: String(chosenPrice.amount),
      roomPrice: String(chosenPrice.roomPrice),
      currency: chosenPrice.currency || "INR",
    });
    router.push(`/checkout?${checkout.toString()}`);
  };

  if (loading) {
    return <div className="mx-auto w-full max-w-7xl p-8" aria-label="Loading hotel details">
      <div className="aspect-[4/3] animate-pulse rounded-2xl bg-surface-sand sm:aspect-[16/9]" />
      <p className="mt-4 text-text-secondary">Loading hotel and live room availability…</p>
    </div>;
  }

  if (error || !hotel) {
    return <main className="mx-auto max-w-3xl p-8 text-center">
      <h1 className="font-serif text-2xl">Hotel details unavailable</h1>
      <p role="alert" className="mt-3 text-text-secondary">{error || "This hotel could not be found."}</p>
      <Link href={`/hotels?${query}`} className="mt-5 inline-block font-semibold text-primary">Back to stays</Link>
    </main>;
  }

  const detailHref = `/hotels?${query}`;
  const selectedGuidance = offers.length
    ? "Choose an available room and rate plan to continue."
    : "There are no available room rates for these dates. Try changing your dates.";

  return <div className="flex min-h-screen w-full min-w-0 flex-col">
    <section className="mx-auto w-full min-w-0 max-w-7xl px-4 pb-3 pt-5 md:px-8">
      <Link href={detailHref} className="text-sm font-semibold text-primary">← Back to {hotel.city || "stays"}</Link>
      <h1 className="mt-4 break-words font-serif text-3xl font-semibold md:text-4xl">{hotel.name}</h1>
      <p className="mt-2 break-words text-sm text-text-secondary">{[hotel.address, hotel.city, hotel.country].filter(Boolean).join(", ")}</p>
      <p className="mt-2 text-sm">
        {hotel.stars ? `${hotel.stars} stars · ` : ""}
        {hotel.rating != null ? `Guest rating ${hotel.rating}/10` : "Guest rating unavailable"}
        {hotel.reviewCount != null ? ` · ${hotel.reviewCount} reviews` : ""}
      </p>
    </section>

    <main className="mx-auto grid w-full min-w-0 max-w-7xl flex-1 grid-cols-1 gap-8 px-4 pb-32 md:px-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)] lg:pb-10">
      <div className="min-w-0 space-y-8">
        <section aria-label="Hotel photo gallery" className="min-w-0">
          <div className="relative mx-auto flex aspect-[4/3] max-h-[440px] w-full max-w-full items-center justify-center overflow-hidden rounded-2xl bg-surface-sand sm:aspect-[16/9] sm:max-h-[520px] lg:aspect-[16/10]">
            <div className="absolute right-3 top-3 z-10"><WishlistButton hotelId={hotelId} /></div>
            <img
              src={photos[activeImage] || FALLBACK_IMAGE}
              alt={hotel.name}
              onError={(event) => {
                if (!event.currentTarget.src.endsWith(FALLBACK_IMAGE)) {
                  event.currentTarget.onerror = null;
                  event.currentTarget.src = FALLBACK_IMAGE;
                }
              }}
              className="block h-auto max-h-full max-w-full w-auto object-contain"
            />
            <span className="absolute bottom-3 right-3 rounded-full bg-black/70 px-3 py-1 text-xs text-white">
              {activeImage + 1} / {photos.length}
            </span>
          </div>
          {photos.length > 1 && <div className="no-scrollbar mt-3 flex min-w-0 max-w-full gap-2 overflow-x-auto pb-1">
            {photos.map((photo, index) => <button
              key={`${photo}-${index}`}
              type="button"
              onClick={() => setActiveImage(index)}
              aria-label={`View photo ${index + 1}`}
              aria-pressed={activeImage === index}
              className={`aspect-[4/3] w-24 shrink-0 overflow-hidden rounded-lg border-2 transition-colors sm:w-28 ${activeImage === index ? "border-primary" : "border-transparent hover:border-border-muted"}`}
            >
              <img
                src={photo}
                alt=""
                onError={(event) => {
                  if (!event.currentTarget.src.endsWith(FALLBACK_IMAGE)) {
                    event.currentTarget.onerror = null;
                    event.currentTarget.src = FALLBACK_IMAGE;
                  }
                }}
                className="h-full w-full object-cover"
              />
            </button>)}
          </div>}
        </section>

        <section>
          <h2 className="font-serif text-2xl font-semibold">About this stay</h2>
          <p className="mt-3 break-words text-sm leading-6 text-text-secondary">{hotel.description || "Hotel description is not available."}</p>
          {hotel.importantInformation && <p className="mt-3 break-words text-sm leading-6">{hotel.importantInformation}</p>}
        </section>

        <section>
          <h2 className="font-serif text-2xl font-semibold">Amenities & facilities</h2>
          {hotel.facilities?.length
            ? <ul className="mt-4 grid gap-3 sm:grid-cols-2">{hotel.facilities.map((facility) => <li key={facility.id || facility.name} className="rounded-xl bg-surface-sand p-3 text-sm">✓ {facility.name}</li>)}</ul>
            : <p className="mt-3 text-sm text-text-secondary">Facility details are not available.</p>}
        </section>

        <section id="available-rooms" className="scroll-mt-24">
          <h2 className="font-serif text-2xl font-semibold">Available rooms</h2>
          <p className="mt-1 text-sm text-text-secondary">{stay.checkIn} → {stay.checkOut} · {nights} nights · {stay.rooms.length} room(s)</p>
          {offers.length
            ? <div className="mt-4 space-y-3">{offers.map((offer, index) => {
              const isSelected = selected === offer.offerToken;
              const offerPrice = customerPrice(offer.price?.supplierTotal);
              const boardNames = [...new Set((offer.rooms || []).map((room) => room.boardName || room.boardType).filter(Boolean))];
              const roomTags = [...new Set((offer.rooms || []).map((room) => room.cancellation?.refundableTag).filter(Boolean))];
              const cancellationTimes = [...new Set((offer.rooms || []).flatMap((room) => (room.cancellation?.policies || []).map((policy) => policy.cancelTime).filter(Boolean)))];

              return <label
                key={offer.offerToken || offer.offerId || index}
                className={`block cursor-pointer rounded-2xl border p-4 transition-colors ${isSelected ? "border-primary bg-primary-subtle ring-1 ring-primary/20" : "border-border-muted bg-surface-card hover:border-primary/50"}`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="offer"
                    checked={isSelected}
                    disabled={!offer.offerToken || !offer.offerId || !offerPrice?.amount}
                    onChange={() => setSelected(offer.offerToken)}
                    className="mt-1 accent-primary"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row">
                      <div>
                        <h3 className="break-words font-semibold">{offer.rooms?.[0]?.name || "Room name not provided"}</h3>
                        <p className="mt-1 text-sm text-text-secondary">
                          {offer.rooms?.length || stay.rooms.length} room(s) · {offer.rooms?.reduce((sum, room) => sum + (room.adults || 0), 0) || guestCount} adults
                          {offer.rooms?.some((room) => (room.childCount || room.childrenAges?.length || 0) > 0) ? ` · ${offer.rooms.reduce((sum, room) => sum + (room.childCount || room.childrenAges?.length || 0), 0)} children` : ""}
                        </p>
                      </div>
                      <strong className="min-w-0 text-left text-primary sm:text-right">
                        {moneyText(offerPrice)}
                        <small className="block text-xs font-normal text-text-secondary">total stay · incl. taxes &amp; fees</small>
                      </strong>
                    </div>
                    {(boardNames.length > 0 || roomTags.length > 0 || cancellationTimes.length > 0 || offer.price?.hasTaxesPayableAtHotel) && <div className="mt-3 flex flex-wrap gap-2 text-xs">
                      {boardNames.map((board) => <span key={board} className="rounded-full bg-white px-2.5 py-1">{board}</span>)}
                      {roomTags.map((tag) => <span key={tag} className="rounded-full bg-white px-2.5 py-1">{tag === "RFN" ? "Refundable" : tag === "NRFN" ? "Non-refundable" : "Cancellation terms apply"}</span>)}
                      {cancellationTimes.map((time) => <span key={time} className="rounded-full bg-white px-2.5 py-1">Cancel by {time}</span>)}
                      {offer.price?.hasTaxesPayableAtHotel && <span className="rounded-full bg-amber-100 px-2.5 py-1">Some taxes payable at hotel</span>}
                    </div>}
                  </div>
                </div>
              </label>;
            })}</div>
            : <div className="mt-4 rounded-xl bg-surface-sand p-5 text-sm">No rooms are available for these dates. Change your travel dates and check again.</div>}
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-surface-sand p-4"><h3 className="font-semibold">Check-in</h3><p className="mt-1 text-sm">{hotel.checkIn?.start || "Time not provided"}{hotel.checkIn?.end ? ` – ${hotel.checkIn.end}` : ""}</p></div>
          <div className="rounded-xl bg-surface-sand p-4"><h3 className="font-semibold">Check-out</h3><p className="mt-1 text-sm">{hotel.checkOut?.time || "Time not provided"}</p></div>
        </section>
      </div>

      <aside className="h-fit min-w-0 rounded-2xl border border-border-muted bg-surface-card p-5 shadow-sm lg:sticky lg:top-24">
        <h2 className="font-serif text-xl font-semibold">Your stay</h2>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between gap-3"><dt>Dates</dt><dd className="text-right">{stay.checkIn} → {stay.checkOut}</dd></div>
          <div className="flex justify-between gap-3"><dt>Guests / rooms</dt><dd className="text-right">{guestCount} guests · {stay.rooms.length} rooms</dd></div>
          {chosen && <>
            <div className="flex justify-between gap-3 border-t border-border-muted pt-3"><dt className="min-w-0 break-words">{chosen.rooms?.[0]?.name || "Selected rate"} <span className="block text-xs text-text-secondary">incl. taxes</span></dt><dd className="text-right">{chosenPrice ? displayINR(chosenPrice.roomPrice, chosenPrice.currency) : "Price unavailable"}</dd></div>
            {chosenPrice && <div className="flex justify-between gap-3"><dt>Service fee ({SERVICE_FEE_PERCENT}%)</dt><dd className="text-right">{displayINR(chosenPrice.serviceFee, chosenPrice.currency)}</dd></div>}
            <div className="flex justify-between gap-3 border-t border-border-muted pt-3 text-base"><dt className="font-semibold">Total</dt><dd className="text-right font-semibold text-primary">{moneyText(chosenPrice)}</dd></div>
            {chosen.price?.hasTaxesPayableAtHotel && <div className="flex justify-between gap-3 text-xs"><dt>Some taxes payable at property</dt><dd>See room terms</dd></div>}
          </>}
        </dl>
        {!chosen && <p className="mt-4 rounded-xl bg-surface-sand p-3 text-sm text-text-secondary" role="status">{selectedGuidance}</p>}
        <button
          type="button"
          disabled={!chosen?.offerToken || !chosen?.offerId || !chosenPrice?.amount}
          onClick={bookNow}
          className="mt-5 hidden w-full rounded-xl bg-primary p-3 font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 lg:block"
        >Book Now</button>
        <p className="mt-3 hidden text-xs text-text-secondary lg:block">Your selected rate is revalidated before the reservation hold is created.</p>
      </aside>
    </main>

    <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
      <HotelPublicReviews supplierHotelId={hotelId} />
    </div>

    {offers.length > 0 && <div className="fixed inset-x-0 bottom-16 z-40 border-t border-border-muted bg-surface-card/95 px-4 py-3 shadow-[0_-8px_24px_rgba(28,26,24,0.08)] backdrop-blur-lg lg:hidden">
      <div className="mx-auto flex max-w-7xl items-center gap-3">
        <div className="min-w-0 flex-1">
          {chosen
            ? <><p className="truncate text-xs text-text-secondary">{chosen.rooms?.[0]?.name || "Selected rate"} · total incl. taxes &amp; fees</p><p className="font-serif text-lg font-bold text-primary">{moneyText(chosenPrice)}</p></>
            : <p className="text-sm font-medium text-text-secondary">Choose a room to see its price</p>}
        </div>
        <button type="button" disabled={!chosen?.offerToken || !chosen?.offerId || !chosenPrice?.amount} onClick={bookNow} className="min-h-11 shrink-0 rounded-xl bg-primary px-5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">Book Now</button>
      </div>
    </div>}

    <Footer />
  </div>;
}

export default function HotelDetailPage() {
  return <Suspense fallback={<div className="p-8">Loading stay details…</div>}><HotelDetailContent /></Suspense>;
}
