import "server-only";
import { AppError } from "@/lib/utils/errors";
import { liteapiRequest } from "./client";

// Fixed on the server: Razorpay charges in INR, and the client must never choose prices
export const SEARCH_CURRENCY = "INR";

const TTL_MS = 5 * 60 * 1000;
const MAX_ENTRIES = 30;
const cache = new Map();

const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const str = (v) => (typeof v === "string" && v.trim() !== "" ? v : null);

function money(entry) {
  const amount = num(entry?.amount);
  const currency = str(entry?.currency);
  return amount === null || currency === null ? null : { amount, currency };
}

// Accepts either [{amount, currency}] or {amount, currency}
function firstMoney(value) {
  return money(Array.isArray(value) ? value[0] : value);
}

function sumMoney(list) {
  if (!list.length || list.some((m) => m === null)) return null;
  const currency = list[0].currency;
  if (list.some((m) => m.currency !== currency)) return null;
  const amount = Math.round(list.reduce((sum, m) => sum + m.amount, 0) * 100) / 100;
  return { amount, currency };
}

// One offer = one room type choice covering every requested room (one rate per room).
// Returns null if no readable price exists, so such an offer is never shown as available.
function summarizeOffer(offer) {
  const rates = Array.isArray(offer?.rates) ? offer.rates : [];
  if (!rates.length) return null;

  const offerLevel = money(offer.offerRetailRate);
  const supplierTotal =
    offerLevel ?? sumMoney(rates.map((r) => firstMoney(r?.retailRate?.total)));
  if (!supplierTotal) return null;

  const suggestedSellingPrice =
    firstMoney(offer.suggestedSellingPrice) ??
    sumMoney(rates.map((r) => firstMoney(r?.retailRate?.suggestedSellingPrice)));

  const taxesAndFees = rates
    .flatMap((r) => (Array.isArray(r?.retailRate?.taxesAndFees) ? r.retailRate.taxesAndFees : []))
    .map((t) => ({
      description: str(t?.description),
      amount: num(t?.amount),
      currency: str(t?.currency),
      included: typeof t?.included === "boolean" ? t.included : null,
    }));

  return {
    rooms: rates.length,
    supplierTotal, // raw supplier amount; NOT yet confirmed as the customer price
    suggestedSellingPrice, // raw supplier suggestion; NOT yet confirmed as the customer price
    taxesAndFees,
    taxesExcluded: taxesAndFees.some((t) => t.included === false),
    boardName: str(rates[0]?.boardName),
    refundableTag: str(rates[0]?.cancellationPolicies?.refundableTag),
    ...(process.env.NODE_ENV !== "production"
      ? { priceSource: offerLevel ? "offer" : "rates_sum" }
      : {}),
  };
}

function buildHotels(response) {
  const content = new Map(
    (Array.isArray(response.hotels) ? response.hotels : []).map((h) => [String(h?.id), h])
  );

  let skippedWithoutContent = 0;
  let skippedWithoutPrice = 0;
  const hotels = [];

  for (const entry of response.data) {
    const hotelId = str(entry?.hotelId);
    if (!hotelId) continue;

    const info = content.get(hotelId);
    if (!info || !str(info.name)) {
      skippedWithoutContent += 1;
      continue;
    }

    const offers = (Array.isArray(entry.roomTypes) ? entry.roomTypes : [])
      .map(summarizeOffer)
      .filter(Boolean);
    if (!offers.length) {
      skippedWithoutPrice += 1;
      continue;
    }

    const cheapestOffer = offers.reduce((best, o) =>
      o.supplierTotal.amount < best.supplierTotal.amount ? o : best
    );

    hotels.push({
      hotelId,
      name: info.name,
      mainPhoto: str(info.main_photo),
      thumbnail: str(info.thumbnail),
      address: str(info.address),
      city: str(info.city_name),
      countryCode: str(info.country_code),
      latitude: num(info.latitude),
      longitude: num(info.longitude),
      rating: num(info.rating),
      stars: num(info.stars),
      reviewCount: num(info.review_count),
      offersCount: offers.length,
      cheapestOffer,
      offers, // kept for filtering; removed before the response is sent
    });
  }

  hotels.sort((a, b) => a.cheapestOffer.supplierTotal.amount - b.cheapestOffer.supplierTotal.amount);
  return { hotels, skippedWithoutContent, skippedWithoutPrice };
}

export async function searchHotels(search) {
  const key = JSON.stringify(search);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;

  const body = {
    placeId: search.placeId,
    checkin: search.checkIn,
    checkout: search.checkOut,
    currency: SEARCH_CURRENCY,
    guestNationality: search.nationality,
    occupancies: search.rooms.map((room) => ({
      adults: room.adults,
      ...(room.children.length ? { children: room.children } : {}),
    })),
  };

  let response;
  try {
    response = await liteapiRequest({ method: "POST", path: "/hotels/rates", body, timeoutMs: 30000 });
  } catch (e) {
   if (e?.code === "SUPPLIER_NOT_FOUND") {
  // Logged so a wrong URL or path can't silently look like "no hotels"
  console.warn(
    "[liteapi] search returned 404, treating as no availability:",
    JSON.stringify(e.supplier?.body ?? null)?.slice(0, 300)
  );
  response = { data: [], hotels: [] }; // supplier found nothing: report no availabilityelse if (e?.code === "SUPPLIER_REJECTED") {
      throw new AppError(
        "INVALID_SEARCH",
        "The search could not be processed. Check the destination and dates",
        400
      );
    } else {
      throw e;
    }
  }

  if (!Array.isArray(response?.data)) {
    throw new AppError("SUPPLIER_INVALID_RESPONSE", "Hotel supplier returned an unexpected response", 502);
  }

  const value = { fetchedAt: new Date().toISOString(), ...buildHotels(response) };

  cache.set(key, { at: Date.now(), value });
  if (cache.size > MAX_ENTRIES) cache.delete(cache.keys().next().value);
  return value;
}