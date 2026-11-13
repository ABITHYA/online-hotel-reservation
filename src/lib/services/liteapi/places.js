import "server-only";
import { AppError } from "@/lib/utils/errors";
import { liteapiRequest } from "./client";

const TTL_MS = 10 * 60 * 1000;
const MAX_ENTRIES = 500;
const cache = new Map();

// displayName may be a string or an object like { text }; handle both
function toText(value) {
  if (typeof value === "string") return value;
  if (value && typeof value.text === "string") return value.text;
  return null;
}

// Returns null if the entry lacks a usable id or name
export function normalizePlace(place) {
  const placeId = typeof place?.placeId === "string" ? place.placeId : null;
  const name = toText(place?.displayName);
  if (!placeId || !name) return null;

  return {
    placeId,
    name,
    address: toText(place?.formattedAddress),
    types: Array.isArray(place?.types) ? place.types.filter((t) => typeof t === "string") : [],
  };
}

export async function searchDestinations(query) {
  const key = query.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;

  const response = await liteapiRequest({ path: "/data/places", query: { textQuery: query } });
  if (!Array.isArray(response?.data)) {
    throw new AppError("SUPPLIER_INVALID_RESPONSE", "Hotel supplier returned an unexpected response", 502);
  }

  const value = response.data.map(normalizePlace).filter(Boolean);

  cache.set(key, { at: Date.now(), value });
  if (cache.size > MAX_ENTRIES) cache.delete(cache.keys().next().value); // drop the oldest
  return value;
}