
"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import HotelCard from "@/components/hotels/HotelCard";
import FilterDrawer from "@/components/hotels/FilterDrawer";
import Footer from "@/components/layout/Footer";

function getNightCount(checkIn, checkOut) {
  const start = new Date(`${checkIn}T00:00:00Z`);
  const end = new Date(`${checkOut}T00:00:00Z`);
  return Math.max(
    Math.round((end - start) / 86400000),
    1
  );
}

function HotelsSearchContent() {
  const searchParams = useSearchParams();

  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isMapView, setIsMapView] = useState(false);
  const [filters, setFilters] = useState({});
  const [sort, setSort] = useState("price_asc");
  const [activeQuickFilter, setActiveQuickFilter] = useState(null);

  const placeId = searchParams.get("placeId");
  const city = searchParams.get("city") || "Selected destination";
  const checkIn = searchParams.get("checkIn");
  const checkOut = searchParams.get("checkOut");
  const adults = Number(searchParams.get("adults") || 2);
  const roomCount = Number(searchParams.get("rooms") || 1);
  const nationality = searchParams.get("nationality") || "IN";

  useEffect(() => {
    if (!placeId || !checkIn || !checkOut) {
      setError("Search details are missing. Please search again.");
      setLoading(false);
      return;
    }

    if (
      !Number.isInteger(adults) ||
      !Number.isInteger(roomCount) ||
      adults < roomCount ||
      adults > roomCount * 6 ||
      roomCount < 1 ||
      roomCount > 4
    ) {
      setError("Please select valid adult and room numbers.");
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    async function fetchHotels() {
      setLoading(true);
      setError("");

      const rooms = Array.from(
        { length: roomCount },
        (_, index) => ({
          adults:
            Math.floor(adults / roomCount) +
            (index < adults % roomCount ? 1 : 0),
          children: [],
        })
      );

      try {
        const response = await fetch("/api/hotels/search", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          signal: controller.signal,
          body: JSON.stringify({
            placeId,
            checkIn,
            checkOut,
            rooms,
            nationality,
            page: 1,
            limit: 20,
            filters,
            sort,
          }),
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message ||
            result.error?.message ||
            "Hotel search failed."
          );
        }

        const data = result.data ?? result;
        const results = Array.isArray(data.hotels)
          ? data.hotels
          : [];

        const nights = getNightCount(checkIn, checkOut);

        const mappedHotels = results.map((hotel) => {
          const amount =
            hotel.cheapestOffer?.supplierTotal?.amount;

          const currency =
            hotel.cheapestOffer?.supplierTotal?.currency || "INR";

          const image =
            hotel.mainPhoto || hotel.thumbnail || null;

          return {
            id: hotel.hotelId,
            slug: hotel.hotelId,
            name: hotel.name,
            location: [hotel.city, hotel.address]
              .filter(Boolean)
              .join(", "),
            rating: hotel.rating ?? "N/A",
            reviewCount: hotel.reviewCount ?? 0,
            images: image ? [image] : [],
            image,
            pricePerNight:
              typeof amount === "number"
                ? Math.round(amount / nights)
                : null,
            totalPrice: amount,
            totalNights: nights,
            currency,
            stars: hotel.stars,
          };
        });

        setHotels(mappedHotels);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load hotels.");
          setHotels([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchHotels();

    return () => controller.abort();
  }, [
    placeId,
    checkIn,
    checkOut,
    adults,
    roomCount,
    nationality,
    filters,
    sort,
  ]);

  const quickFilters = [
    "Under ₹10,000",
    "Top Rated 9+",
    "Free breakfast",
    "Pool",
    "Superhost",
  ];

  function applyQuickFilter(pill) {
    const next = activeQuickFilter === pill ? null : pill;

    setActiveQuickFilter(next);

    if (next === "Top Rated 9+") {
      setFilters({ minRating: 9 });
    } else if (next === "Under ₹10,000") {
      setFilters({ maxPrice: 10000 });
    } else {
      setFilters({});
    }
  }

  return (
    <div className="flex flex-col w-full min-h-screen">

      {/* Search Summary */}
      <div className="sticky top-16 z-30 bg-surface-base/95 backdrop-blur-md border-b border-border-muted/50 px-4 md:px-8 py-3">
        <div className="max-w-7xl mx-auto flex flex-col gap-3">

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center justify-between bg-surface-card rounded-2xl p-2.5 sm:px-4 shadow-sm border border-border-muted/60 flex-1 max-w-2xl">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-full bg-primary-subtle text-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[18px]">
                    travel_explore
                  </span>
                </div>

                <div className="min-w-0">
                  <p className="font-semibold text-xs text-on-surface truncate">
                    {city}
                  </p>
                  <p className="text-[11px] text-text-secondary truncate">
                    {checkIn} – {checkOut} · {adults} guests · {roomCount} rooms
                  </p>
                </div>
              </div>

              <Link
                href="/"
                aria-label="Modify search"
                className="w-8 h-8 rounded-full bg-surface-sand flex items-center justify-center shrink-0"
              >
                <span className="material-symbols-outlined text-[16px]">
                  edit
                </span>
              </Link>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setIsFilterOpen(true)}
                type="button"
                className="flex items-center gap-1.5 bg-surface-card px-3.5 py-2 rounded-xl shadow-sm border border-border-muted/60"
              >
                <span className="material-symbols-outlined text-primary">
                  tune
                </span>
                <span className="text-xs font-semibold">Filter</span>
              </button>

              <button
                onClick={() => setIsMapView(!isMapView)}
                type="button"
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl shadow-sm border border-border-muted/60 bg-surface-card"
              >
                <span className="material-symbols-outlined">map</span>
                <span className="text-xs font-semibold">
                  {isMapView ? "List View" : "Map View"}
                </span>
              </button>
            </div>
          </div>

          {/* Quick Filters */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
            {quickFilters.map((pill) => (
              <button
                key={pill}
                type="button"
                onClick={() => applyQuickFilter(pill)}
                className={`whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs font-medium shrink-0 ${
                  activeQuickFilter === pill
                    ? "bg-on-surface text-white"
                    : "bg-surface-card text-on-surface border border-border-muted/50"
                }`}
              >
                {pill}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-6 w-full flex flex-col gap-6">

        <div className="flex items-baseline justify-between">
          <h1 className="font-serif text-2xl md:text-3xl font-semibold">
            {loading
              ? "Finding available stays..."
              : `${hotels.length} available stays`}
          </h1>

          <span className="text-xs text-primary tracking-widest uppercase font-bold">
            {city}
          </span>
        </div>

        <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-surface-sand/80 border border-border-muted/50">
          <span className="material-symbols-outlined text-primary">
            verified
          </span>
          <p className="text-xs">
            Prices shown are supplier rates. Final customer pricing and taxes
            must be confirmed before checkout.
          </p>
        </div>

        {loading && (
          <div className="py-20 text-center">
            <span className="material-symbols-outlined animate-spin text-4xl text-primary">
              refresh
            </span>
            <p className="mt-3 text-sm text-text-secondary">
              Searching real hotel availability through LiteAPI...
            </p>
          </div>
        )}

        {!loading && error && (
          <div className="p-6 rounded-2xl bg-red-50 border border-red-200 text-red-700">
            <p className="font-semibold">Unable to load hotels</p>
            <p className="text-sm mt-2">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 px-4 py-2 rounded-xl bg-primary text-white text-sm"
            >
              Try again
            </button>
          </div>
        )}

        {!loading && !error && hotels.length === 0 && (
          <div className="py-16 text-center bg-surface-sand rounded-2xl">
            <h2 className="font-serif text-xl">
              No available hotels found
            </h2>
            <p className="text-sm text-text-secondary mt-2">
              Try another destination or different dates.
            </p>
          </div>
        )}

        {!loading && !error && hotels.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {hotels.map((hotel) => (
              <HotelCard key={hotel.id} hotel={hotel} />
            ))}
          </div>
        )}

        {isMapView && (
          <div className="p-6 text-center bg-surface-sand rounded-2xl">
            Map view is not connected yet.
          </div>
        )}
      </div>

      <FilterDrawer
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        onApply={(newFilters) => {
          setFilters(newFilters || {});
          setIsFilterOpen(false);
        }}
      />

      <Footer />
    </div>
  );
}
export default function HotelsSearchPage() {
  return (
    <Suspense fallback={<div>Loading hotels...</div>}>
      <HotelsSearchContent />
    </Suspense>
  );
}
