
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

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

  const [hotel, setHotel] = useState(null);
  const [offers, setOffers] = useState([]);
  const [selectedOffer, setSelectedOffer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [ratesLoading, setRatesLoading] = useState(true);
  const [error, setError] = useState("");
  const [ratesError, setRatesError] = useState("");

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
    if (!hotelId || !checkIn || !checkOut) {
      setRatesLoading(false);
      setRatesError("Search dates are missing. Please search for hotels again.");
      return;
    }

    const controller = new AbortController();

    async function loadRates() {
      try {
        setRatesLoading(true);
        setRatesError("");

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
        const availableOffers = data.offers || [];

        setOffers(availableOffers);
        setSelectedOffer(availableOffers[0] || null);

        if (!availableOffers.length) {
          setRatesError("No available rooms were found for these dates.");
        }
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

    const query = new URLSearchParams({
      hotelId,
      offerToken: selectedOffer.offerToken,
      checkIn,
      checkOut,
      adults: String(adults),
      rooms: String(roomCount),
      nationality,
      room: selectedOffer.name || selectedOffer.rooms?.[0]?.name || "Selected Room",
      price: String(selectedOffer.price?.supplierTotal?.amount || ""),
      currency: selectedOffer.price?.supplierTotal?.currency || "INR",
    });

    router.push(`/checkout?${query.toString()}`);
  }

  if (loading) {
    return <main className="min-h-screen p-8 text-center">Loading hotel details...</main>;
  }

  if (error || !hotel) {
    return (
      <main className="min-h-screen p-8 text-center">
        <p className="text-red-600">{error || "Hotel not found."}</p>
        <Link href="/hotels" className="mt-4 inline-block underline">
          Back to hotels
        </Link>
      </main>
    );
  }

  const photos = hotel.images?.length
    ? hotel.images.map((image) => image.urlHd || image.url).filter(Boolean)
    : [hotel.mainPhoto || hotel.thumbnail].filter(Boolean);

  const currency =
    selectedOffer?.price?.supplierTotal?.currency || "INR";

  return (
    <main className="min-h-screen bg-white text-gray-900">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <Link href="/hotels" className="text-sm text-gray-600 hover:underline">
          ← Back to hotels
        </Link>

        <h1 className="mt-5 text-3xl font-bold">{hotel.name}</h1>

        <p className="mt-2 text-gray-600">
          {hotel.address}
          {hotel.city ? `, ${hotel.city}` : ""}
          {hotel.country ? `, ${hotel.country}` : ""}
        </p>

        <div className="mt-3 flex flex-wrap gap-4 text-sm text-gray-600">
          {hotel.stars ? <span>{hotel.stars} Star Hotel</span> : null}
          {hotel.rating ? <span>Rating: {hotel.rating}</span> : null}
          {hotel.reviewCount ? <span>{hotel.reviewCount} reviews</span> : null}
        </div>

        {photos.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2">
            <img
              src={photos[0]}
              alt={hotel.name}
              className="h-80 w-full rounded-xl object-cover"
            />
            <div className="grid grid-cols-2 gap-3">
              {photos.slice(1, 5).map((photo, index) => (
                <img
                  key={index}
                  src={photo}
                  alt={`${hotel.name} ${index + 2}`}
                  className="h-[154px] w-full rounded-xl object-cover"
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-6 flex h-64 items-center justify-center rounded-xl bg-gray-100 text-gray-500">
            No hotel photos available
          </div>
        )}

        <section className="mt-8">
          <h2 className="text-xl font-semibold">About this hotel</h2>
          <p className="mt-3 whitespace-pre-line leading-7 text-gray-600">
            {hotel.description || "No description is available for this hotel."}
          </p>
        </section>

        {hotel.facilities?.length > 0 && (
          <section className="mt-8">
            <h2 className="text-xl font-semibold">Facilities</h2>
            <div className="mt-4 flex flex-wrap gap-3">
              {hotel.facilities.map((facility) => (
                <span
                  key={facility.id || facility.name}
                  className="rounded-full border px-4 py-2 text-sm"
                >
                  {facility.name}
                </span>
              ))}
            </div>
          </section>
        )}

        <section className="mt-8 rounded-xl border p-5">
          <h2 className="text-xl font-semibold">Stay details</h2>
          <div className="mt-3 grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-gray-500">Check-in</p>
              <p className="font-medium">{hotel.checkIn?.start || "See hotel policy"}</p>
            </div>
            <div>
              <p className="text-gray-500">Check-out</p>
              <p className="font-medium">{hotel.checkOut?.time || "See hotel policy"}</p>
            </div>
          </div>
          {hotel.importantInformation && (
            <p className="mt-4 text-sm text-gray-600">
              {hotel.importantInformation}
            </p>
          )}
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-bold">Available rooms</h2>
          <p className="mt-2 text-sm text-gray-500">
            {checkIn} to {checkOut} · {adults} guests · {roomCount} room(s)
          </p>

          {ratesLoading && (
            <p className="mt-5 text-gray-600">Checking available rooms and prices...</p>
          )}

          {ratesError && (
            <p className="mt-5 rounded-lg bg-red-50 p-4 text-sm text-red-700">
              {ratesError}
            </p>
          )}

          {!ratesLoading && offers.length > 0 && (
            <div className="mt-5 space-y-4">
              {offers.map((offer, index) => {
                const amount = offer.price?.supplierTotal?.amount;
                const roomName =
                  offer.name || offer.rooms?.[0]?.name || "Available room";

                return (
                  <button
                    type="button"
                    key={offer.offerToken || offer.offerId || index}
                    onClick={() => setSelectedOffer(offer)}
                    className={`w-full rounded-xl border p-5 text-left transition ${
                      selectedOffer === offer
                        ? "border-blue-600 bg-blue-50"
                        : "border-gray-200 hover:border-gray-400"
                    }`}
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row">
                      <div>
                        <h3 className="font-semibold">{roomName}</h3>
                        <p className="mt-2 text-sm text-gray-600">
                          {offer.rooms?.[0]?.boardName ||
                            offer.rooms?.[0]?.boardType ||
                            "Meal details not specified"}
                        </p>
                        <p className="mt-1 text-sm text-gray-600">
                          {offer.refundable === true
                            ? "Refundable"
                            : offer.refundable === false
                            ? "Non-refundable"
                            : "Refund policy not specified"}
                        </p>
                      </div>

                      <div className="sm:text-right">
                        <p className="text-xl font-bold">
                          {formatPrice(amount, offer.price?.supplierTotal?.currency)}
                        </p>
                        <p className="text-xs text-gray-500">
                          Supplier rate; final booking price requires confirmation
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {selectedOffer && (
            <button
              type="button"
              onClick={handleContinue}
              className="mt-6 w-full rounded-xl bg-blue-700 px-6 py-4 font-semibold text-white hover:bg-blue-800"
            >
              Continue with selected room
            </button>
          )}
        </section>
      </div>
    </main>
  );
}
