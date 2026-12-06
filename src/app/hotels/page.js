
"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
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
  const router = useRouter();

  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filters, setFilters] = useState({});
  const [sort, setSort] = useState("price_asc");
  const [activeQuickFilter, setActiveQuickFilter] = useState(null);
  const [meta, setMeta] = useState(null);
  const activeFilterCount = Object.values(filters).filter(
    (value) => value !== false && value !== null && value !== undefined
  ).length;

  const placeId = searchParams.get("placeId");
  const city = searchParams.get("city") || "Selected destination";
  const checkIn = searchParams.get("checkIn");
  const checkOut = searchParams.get("checkOut");
  const adults = Number(searchParams.get("adults") || 2);
  const roomCount = Number(searchParams.get("rooms") || 1);
  const nationality = searchParams.get("nationality") || "IN";
  const requestedPage = Number(searchParams.get("page") || 1);
  const requestedLimit = Number(searchParams.get("limit") || 20);
  const page = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const limit = Number.isInteger(requestedLimit) && requestedLimit >= 1 && requestedLimit <= 50 ? requestedLimit : 20;
  const nights = checkIn && checkOut ? getNightCount(checkIn, checkOut) : 1;
  const hasSearch = Boolean(placeId && checkIn && checkOut);
  const searchError = hasSearch &&
    (!Number.isInteger(adults) || !Number.isInteger(roomCount) || adults < roomCount || adults > roomCount * 6 || roomCount < 1 || roomCount > 4)
    ? "Please select valid adult and room numbers."
    : "";
  const displayedError = hasSearch ? searchError || error : "";
  const displayedLoading = hasSearch && !searchError && loading;

  useEffect(() => {
    if (!hasSearch || searchError) return;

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
            page,
            limit,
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
        setMeta(data.meta ?? null);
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
            rating: hotel.rating ?? null,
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
    page,
    limit,
    hasSearch,
    searchError,
  ]);

  function navigateToPage(nextPage) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(nextPage));
    params.set("limit", String(limit));
    router.push(`/hotels?${params.toString()}`);
  }

  function updateFilters(nextFilters) {
    const { maxPrice: maxPricePerNight, ...otherFilters } = nextFilters || {};
    setActiveQuickFilter(null);
    setFilters({
      ...otherFilters,
      ...(Number.isFinite(maxPricePerNight) ? { maxPrice: maxPricePerNight * nights } : {}),
    });
    if (page !== 1) navigateToPage(1);
  }

  function updateSort(nextSort) {
    setSort(nextSort);
    if (page !== 1) navigateToPage(1);
  }

  const quickFilters = [
  "Under ₹10,000",
  "Top Rated 9+",
  "4+ Star Hotels",
  "Refundable",
];

  function applyQuickFilter(pill) {
  const next = activeQuickFilter === pill ? null : pill;

  setActiveQuickFilter(next);
  if (page !== 1) navigateToPage(1);

  if (!next) {
    setFilters({});
    return;
  }

  switch (next) {
    case "Top Rated 9+":
      setFilters({ minRating: 9 });
      break;

    case "Under ₹10,000":
      setFilters({ maxPrice: 10000 * nights });
      break;

    case "4+ Star Hotels":
      setFilters({ minStars: 4 });
      break;

    case "Refundable":
      setFilters({ refundableOnly: true });
      break;

    default:
      setFilters({});
  }
}


  return (
    <div className="flex flex-col w-full min-h-screen">

      {/* Search Summary */}
      <div className="sticky top-16 z-30 bg-surface-base/95 backdrop-blur-md border-b border-border-muted/50 px-4 md:px-8 py-3">
        <div className="max-w-7xl mx-auto flex flex-col gap-3">

          {hasSearch ? <>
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
                aria-label={activeFilterCount ? `Filter results, ${activeFilterCount} active` : "Filter results"}
                aria-expanded={isFilterOpen}
                aria-controls="hotel-search-filters"
                className="flex items-center gap-1.5 rounded-xl border border-border-muted/60 bg-surface-card px-3.5 py-2 shadow-sm transition-colors hover:bg-surface-sand"
              >
                <span className="material-symbols-outlined text-primary">
                  tune
                </span>
                <span className="text-xs font-semibold">Filter</span>
                {activeFilterCount > 0 && (
                  <span aria-hidden="true" className="flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-none text-white">
                    {activeFilterCount}
                  </span>
                )}
              </button>

            </div>
          </div>

          {/* Quick Filters */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
            {quickFilters.map((pill) => (
              <button
                key={pill}
                type="button"
                aria-pressed={activeQuickFilter === pill}
                onClick={() => applyQuickFilter(pill)}
                className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  activeQuickFilter === pill
                    ? "bg-on-surface text-white shadow-sm"
                    : "border border-border-muted/50 bg-surface-card text-on-surface hover:bg-surface-sand"
                }`}
              >
                {pill}
                {activeQuickFilter === pill && <span aria-hidden="true" className="material-symbols-outlined text-[14px]">check</span>}
              </button>
            ))}
          </div>
          </> : (
            <div className="flex flex-col gap-2 rounded-2xl border border-border-muted/60 bg-surface-card p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-text-secondary">Choose a destination and travel dates to see live hotel availability.</p>
              <Link href="/" className="shrink-0 text-sm font-semibold text-primary hover:underline">Start a search</Link>
            </div>
          )}
        </div>
      </div>

      {/* Results */}
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-6 w-full flex flex-col gap-6">

        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-3">
          <h1 className="font-serif text-2xl md:text-3xl font-semibold">
            {!hasSearch
              ? "Start your hotel search"
              : displayedLoading
                ? "Finding available stays..."
                : `${meta?.total ?? hotels.length} available stays`}
          </h1>

          {hasSearch && <span className="text-xs text-primary tracking-widest uppercase font-bold">{city}</span>}
          {hasSearch && <label className="flex items-center gap-2 text-xs text-text-secondary">
            Sort by
            <select
              value={sort}
              onChange={(event) => updateSort(event.target.value)}
              className="rounded-lg border border-border-muted bg-surface-card px-2 py-1.5 text-on-surface"
            >
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
              <option value="rating_desc">Guest rating</option>
            </select>
          </label>}
        </div>

        {hasSearch && <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-surface-sand/80 border border-border-muted/50">
          <span className="material-symbols-outlined text-primary">
            verified
          </span>
          <p className="text-xs">
            Prices shown are supplier rates. Final customer pricing and taxes
            must be confirmed before checkout.
          </p>
        </div>}

        {displayedLoading && (
          <div className="py-20 text-center">
            <span className="material-symbols-outlined animate-spin text-4xl text-primary">
              refresh
            </span>
            <p className="mt-3 text-sm text-text-secondary">
              Searching real hotel availability through LiteAPI...
            </p>
          </div>
        )}

        {!displayedLoading && displayedError && (
          <div className="p-6 rounded-2xl bg-red-50 border border-red-200 text-red-700">
            <p className="font-semibold">Unable to load hotels</p>
            <p className="text-sm mt-2">{displayedError}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 px-4 py-2 rounded-xl bg-primary text-white text-sm"
            >
              Try again
            </button>
          </div>
        )}

        {!hasSearch && (
          <div className="py-16 text-center bg-surface-sand rounded-2xl">
            <h2 className="font-serif text-xl">No search is active</h2>
            <p className="text-sm text-text-secondary mt-2">Your destination and dates haven&apos;t been selected yet.</p>
            <Link href="/" className="mt-4 inline-flex rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white">Search hotels</Link>
          </div>
        )}

        {hasSearch && !displayedLoading && !displayedError && hotels.length === 0 && (
          <div className="py-16 text-center bg-surface-sand rounded-2xl">
            <h2 className="font-serif text-xl">
              No available hotels found
            </h2>
            <p className="text-sm text-text-secondary mt-2">
              Try another destination or different dates.
            </p>
          </div>
        )}

        {hasSearch && !displayedLoading && !displayedError && hotels.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {hotels.map((hotel) => (
              <HotelCard key={hotel.id} hotel={hotel} />
            ))}
          </div>
        )}

        {hasSearch && !displayedLoading && !displayedError && (meta?.totalPages ?? 1) > 1 && (
          <nav className="flex items-center justify-center gap-4" aria-label="Hotel search pages">
            <button
              type="button"
              onClick={() => navigateToPage(page - 1)}
              disabled={page <= 1}
              className="rounded-xl border border-border-muted px-4 py-2 text-sm disabled:opacity-50"
            >
              Previous
            </button>
            <span className="text-sm text-text-secondary">Page {page} of {meta.totalPages}</span>
            <button
              type="button"
              onClick={() => navigateToPage(page + 1)}
              disabled={page >= meta.totalPages}
              className="rounded-xl border border-border-muted px-4 py-2 text-sm disabled:opacity-50"
            >
              Next
            </button>
          </nav>
        )}
      </div>

      {hasSearch && <FilterDrawer
        key={isFilterOpen ? "open" : "closed"}
        id="hotel-search-filters"
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        initialFilters={{
          ...filters,
          ...(filters.minRating !== undefined ? { minRating: String(filters.minRating) } : {}),
          ...(filters.minStars !== undefined ? { minStars: String(filters.minStars) } : {}),
          ...(Number.isFinite(filters.maxPrice) ? { maxPrice: filters.maxPrice / nights } : {}),
        }}
        onApply={(newFilters) => {
          updateFilters(newFilters);
          setIsFilterOpen(false);
        }}
      />}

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
