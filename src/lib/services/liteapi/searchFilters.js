// Pure functions: they never modify the cached search results.

import { priceWithServiceFee } from "../../pricing/service-fee.mjs";

const REFUNDABLE_TAG = "RFN"; // assumed: RFN = refundable, NRFN = non-refundable (checked by test)

const byPrice = (a, b) => a.cheapestOffer.supplierTotal.amount - b.cheapestOffer.supplierTotal.amount;

// Highest first; hotels with no value go last, ties broken by price
function descendingNullsLast(key) {
  return (a, b) => {
    const x = a[key];
    const y = b[key];
    if (x === null && y === null) return byPrice(a, b);
    if (x === null) return 1;
    if (y === null) return -1;
    return y - x || byPrice(a, b);
  };
}

const COMPARATORS = {
  price_asc: byPrice,
  price_desc: (a, b) => byPrice(b, a),
  rating_desc: descendingNullsLast("rating"),
  stars_desc: descendingNullsLast("stars"),
};

export function applyFilters(hotels, filters, sort) {
  const result = [];

  for (const hotel of hotels) {
    if (filters.minStars !== undefined && !(hotel.stars !== null && hotel.stars >= filters.minStars)) {
      continue;
    }
    if (filters.minRating !== undefined && !(hotel.rating !== null && hotel.rating >= filters.minRating)) {
      continue;
    }

    // Offer-level filters: keep the hotel if at least one offer matches
    const matching = hotel.offers.filter((offer) => {
      // Budget filters compare what the guest pays, service fee included
      const price = priceWithServiceFee(offer.supplierTotal.amount)?.total ?? offer.supplierTotal.amount;
      if (filters.minPrice !== undefined && price < filters.minPrice) return false;
      if (filters.maxPrice !== undefined && price > filters.maxPrice) return false;
      if (filters.refundableOnly && offer.refundableTag !== REFUNDABLE_TAG) return false;
      return true;
    });
    if (!matching.length) continue;

    const cheapestOffer = matching.reduce((best, o) =>
      o.supplierTotal.amount < best.supplierTotal.amount ? o : best
    );

    // `offers` is internal; only the chosen offer goes into the response
    const { offers, ...listing } = hotel;
    result.push({ ...listing, offersCount: matching.length, cheapestOffer });
  }

  result.sort(COMPARATORS[sort] ?? byPrice);
  return result;
}