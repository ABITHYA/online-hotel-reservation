
import "server-only";
import { AppError } from "@/lib/utils/errors";
import { htmlToText } from "@/lib/utils/text";
import { liteapiRequest } from "./client";

const TTL_MS = 60 * 60 * 1000; // hotel content rarely changes
const MAX_ENTRIES = 200;
const cache = new Map();
const nameSearchCache = new Map();

const str = (v) => (typeof v === "string" && v.trim() !== "" ? v.trim() : null);

// Accepts a number or a numeric string
function num(v) {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return Number(v);
  return null;
}

const flag = (v) => (typeof v === "boolean" ? v : null);
const safeUrl = (v) => (str(v) && /^https?:\/\//i.test(v.trim()) ? v.trim() : null);

// Supplier text may be a string or a list of strings; always returns a list of plain-text strings
function textList(value) {
  const items = Array.isArray(value) ? value : [value];
  return items.map(htmlToText).filter(Boolean);
}

function normalizeImages(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((img) => ({
      url: safeUrl(img?.url),
      urlHd: safeUrl(img?.urlHd),
      caption: str(img?.caption),
      order: num(img?.order),
      isDefault: img?.defaultImage === true,
    }))
    .filter((img) => img.url)
    .sort((a, b) => (a.order ?? 1e9) - (b.order ?? 1e9));
}

function normalizeFacilities(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((f) => ({
      id: typeof f?.facilityId === "number" || typeof f?.facilityId === "string" ? f.facilityId : null,
      name: str(f?.name),
    }))
    .filter((f) => f.name);
}

function normalizeRooms(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((room) => {
      const id =
        typeof room?.id === "string" || typeof room?.id === "number" ? String(room.id) : null;
      const name = str(room?.roomName);
      if (!id || !name) return null;

      const sizeValue = num(room.roomSizeSquare);
      return {
        id,
        name,
        title: str(room.roomTitle),
        description: htmlToText(room.description),
        size: sizeValue === null ? null : { value: sizeValue, unit: str(room.roomSizeUnit) },
        maxAdults: num(room.maxAdults),
        maxChildren: num(room.maxChildren),
        maxOccupancy: num(room.maxOccupancy),
      };
    })
    .filter(Boolean);
}

export function normalizeHotel(hotelId, data) {
  const times =
    data.checkinCheckoutTimes && typeof data.checkinCheckoutTimes === "object"
      ? data.checkinCheckoutTimes
      : {};

  const latitude = num(data.location?.latitude);
  const longitude = num(data.location?.longitude);

  return {
    hotelId,
    name: str(data.name),
    description: htmlToText(data.hotelDescription),
    importantInformation: htmlToText(data.hotelImportantInformation),
    stars: num(data.starRating),
    rating: num(data.rating),
    reviewCount: num(data.reviewCount),
    address: str(data.address),
    city: str(data.city),
    country: str(data.country),
    location: latitude !== null && longitude !== null ? { latitude, longitude } : null,
    mainPhoto: safeUrl(data.main_photo),
    thumbnail: safeUrl(data.thumbnail),
    images: normalizeImages(data.hotelImages),
    checkIn: {
      start: str(times.checkin_start),
      end: str(times.checkin_end),
      instructions: textList(times.instructions),
      specialInstructions: textList(times.special_instructions),
    },
    checkOut: { time: str(times.checkout) },
    facilities: normalizeFacilities(data.facilities),
    rooms: normalizeRooms(data.rooms),
    flags: {
      childAllowed: flag(data.childAllowed),
      petsAllowed: flag(data.petsAllowed),
      parking: flag(data.parking),
    },
  };
}

export async function getHotelDetails(hotelId) {
  const hit = cache.get(hotelId);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;

  let response;
  try {
    response = await liteapiRequest({ path: "/data/hotel", query: { hotelId } });
  } catch (e) {
    // The id already passed validation, so a supplier rejection means an unknown hotel
    if (e?.code === "SUPPLIER_REJECTED" || e?.code === "SUPPLIER_NOT_FOUND") {
      throw new AppError("HOTEL_NOT_FOUND", "Hotel not found", 404);
    }
    throw e;
  }

  const data = response?.data;
  if (!data || typeof data !== "object" || Array.isArray(data) || !str(data.name)) {
    throw new AppError(
      "SUPPLIER_INVALID_RESPONSE",
      "Hotel supplier returned an unexpected response",
      502
    );
  }

  const value = normalizeHotel(hotelId, data);

  cache.set(hotelId, { at: Date.now(), value });
  if (cache.size > MAX_ENTRIES) cache.delete(cache.keys().next().value);

  return value;
}

export async function searchHotelsByName(query) {
  const key = query.toLocaleLowerCase();
  const hit = nameSearchCache.get(key);
  if (hit && Date.now() - hit.at < 10 * 60 * 1000) return hit.value;

  const response = await liteapiRequest({
    path: "/data/hotels",
    query: { hotelName: query, countryCode: "IN", limit: 20 },
  });
  if (!Array.isArray(response?.data)) {
    throw new AppError("SUPPLIER_INVALID_RESPONSE", "Hotel supplier returned an unexpected response", 502);
  }

  const value = response.data.map((hotel) => {
    const hotelId = str(hotel?.id) || str(hotel?.hotelId);
    const name = str(hotel?.name);
    if (!hotelId || !name) return null;
    return {
      hotelId,
      name,
      address: str(hotel.address),
      city: str(hotel.city_name) || str(hotel.city),
      countryCode: str(hotel.country_code) || str(hotel.countryCode),
    };
  }).filter(Boolean);

  nameSearchCache.set(key, { at: Date.now(), value });
  if (nameSearchCache.size > MAX_ENTRIES) nameSearchCache.delete(nameSearchCache.keys().next().value);
  return value;
}
