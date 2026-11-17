import "server-only";
import { AppError } from "@/lib/utils/errors";
import { liteapiRequest } from "./client";
import { SEARCH_CURRENCY } from "./search";
import { str, num, money, firstMoney, sumMoney, stringList } from "./normalize";

// LiteAPI error code for "no availability found", seen in sandbox testing
const NO_AVAILABILITY_CODE = 2001;

function supplierErrorCode(error) {
  const body = error?.supplier?.body;
  return Number(body?.error?.code ?? body?.code);
}

// Cancellation data is passed through as the supplier sent it; wording for customers comes later
function normalizeCancellation(rate) {
  const policies = rate?.cancellationPolicies;
  const infos = Array.isArray(policies?.cancelPolicyInfos) ? policies.cancelPolicyInfos : [];
  return {
    refundableTag: str(policies?.refundableTag),
    policies: infos.map((info) => ({
      cancelTime: str(info?.cancelTime),
      amount: num(info?.amount),
      currency: str(info?.currency),
      type: str(info?.type),
      timezone: str(info?.timezone),
    })),
  };
}

// One rate = one requested room
function normalizeRoom(rate) {
  return {
    rateId: str(rate?.rateId),
    occupancyNumber: num(rate?.occupancyNumber),
    name: str(rate?.name),
    adults: num(rate?.adultCount),
    childCount: num(rate?.childCount),
    childrenAges: Array.isArray(rate?.childrenAges) ? rate.childrenAges.filter(Number.isInteger) : [],
    boardType: str(rate?.boardType),
    boardName: str(rate?.boardName),
    cancellation: normalizeCancellation(rate),
  };
}

// Returns null if the offer has no id, no rooms or no readable price (never shown as available)
function normalizeOffer(offer) {
  const offerId = str(offer?.offerId);
  const rates = Array.isArray(offer?.rates) ? offer.rates : [];
  if (!offerId || !rates.length) return null;

  const offerLevel = money(offer.offerRetailRate);
  const supplierTotal = offerLevel ?? sumMoney(rates.map((r) => firstMoney(r?.retailRate?.total)));
  if (!supplierTotal) return null;

  const suggestedSellingPrice =
    firstMoney(offer.suggestedSellingPrice) ??
    sumMoney(rates.map((r) => firstMoney(r?.retailRate?.suggestedSellingPrice)));

  const taxesAndFees = rates
    .flatMap((r) => (Array.isArray(r?.retailRate?.taxesAndFees) ? r.retailRate.taxesAndFees : []))
    .map((t) => ({
      description: str(t?.description) ?? str(t?.name),
      amount: num(t?.amount),
      currency: str(t?.currency),
      included: typeof t?.included === "boolean" ? t.included : null,
    }));
  const notIncluded = taxesAndFees.filter((t) => t.included === false);

  const rooms = rates.map(normalizeRoom);
  const tags = rooms.map((r) => r.cancellation.refundableTag);
  let refundable = null;
  if (tags.every((t) => t === "RFN")) refundable = true;
  else if (tags.some((t) => t === "NRFN")) refundable = false;

  return {
    offerId,
    name: rooms[0].name,
    rooms,
    refundable,
    price: {
      supplierTotal, // raw supplier amount; NOT yet confirmed as the customer price
      suggestedSellingPrice, // raw supplier suggestion; NOT yet confirmed as the customer price
      taxesAndFees,
      // included:false means paid at the property on arrival (LiteAPI docs)
      hasTaxesPayableAtHotel: notIncluded.length > 0,
      taxesPayableAtHotel: notIncluded.length ? sumMoney(notIncluded.map((t) => money(t))) : null,
    },
    // Informational only; the payment flow is decided before prebooking
    payment: {
      types: stringList(offer.paymentTypes ?? rates[0]?.paymentTypes),
      schedule: str(offer.paymentSchedule ?? rates[0]?.paymentSchedule),
    },
    ...(process.env.NODE_ENV !== "production"
      ? { priceSource: offerLevel ? "offer" : "rates_sum" }
      : {}),
  };
}

export async function getHotelRates(hotelId, stay) {
  const body = {
    hotelIds: [hotelId],
    checkin: stay.checkIn,
    checkout: stay.checkOut,
    currency: SEARCH_CURRENCY,
    guestNationality: stay.nationality,
    occupancies: stay.rooms.map((room) => ({
      adults: room.adults,
      ...(room.children.length ? { children: room.children } : {}),
    })),
  };

  let response;
  try {
    response = await liteapiRequest({ method: "POST", path: "/hotels/rates", body, timeoutMs: 30000 });
  } catch (e) {
    if (supplierErrorCode(e) === NO_AVAILABILITY_CODE) {
      response = { data: [] }; // the supplier's own "no availability" answer
    } else if (e?.code === "SUPPLIER_REJECTED") {
      throw new AppError(
        "INVALID_SEARCH",
        "The request could not be processed. Check the dates and guests",
        400
      );
    } else {
      throw e;
    }
  }

  // LiteAPI can report "no availability" as HTTP 200 with { error: { code: 2001 } }
if (Number(response?.error?.code) === NO_AVAILABILITY_CODE) {
  response = { data: [] };
}

if (!Array.isArray(response?.data)) {
  // Server-side only: log safe diagnostic information
  console.error(
    "[liteapi] unexpected rates response",
    Object.keys(response ?? {}),
    response?.error?.code ?? null
  );

  throw new AppError(
    "SUPPLIER_INVALID_RESPONSE",
    "Hotel supplier returned an unexpected response",
    502
  );
}

  const entry = response.data.find((h) => String(h?.hotelId) === hotelId);
  const roomTypes = Array.isArray(entry?.roomTypes) ? entry.roomTypes : [];

  const offers = roomTypes.map(normalizeOffer).filter(Boolean);
  offers.sort((a, b) => a.price.supplierTotal.amount - b.price.supplierTotal.amount);

  return {
    available: offers.length > 0,
    offers,
    meta: {
      offersCount: offers.length,
      skippedWithoutPrice: roomTypes.length - offers.length,
      fetchedAt: new Date().toISOString(),
    },
  };
}