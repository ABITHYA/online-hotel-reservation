import "server-only";
import { AppError } from "@/lib/utils/errors";
import { liteapiRequest } from "./client";
import { DESTINATION_PLACE_TYPE_QUERY, normalizeDestinationPlace } from "@/lib/search/destinationSelection.mjs";

const TTL_MS = 10 * 60 * 1000;
const MAX_ENTRIES = 500;
const cache = new Map();

export const normalizePlace = normalizeDestinationPlace;

export async function searchDestinations(query) {
  const key = query.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;

  const response = await liteapiRequest({
    path: "/data/places",
    query: { textQuery: query, type: DESTINATION_PLACE_TYPE_QUERY },
    diagnostics: process.env.LITEAPI_PLACES_DIAGNOSTICS === "true" ? "places" : false,
  });
  if (!Array.isArray(response?.data)) {
    throw new AppError("SUPPLIER_INVALID_RESPONSE", "Hotel supplier returned an unexpected response", 502);
  }

  const value = response.data.map(normalizePlace).filter(Boolean);

  cache.set(key, { at: Date.now(), value });
  if (cache.size > MAX_ENTRIES) cache.delete(cache.keys().next().value); // drop the oldest
  return value;
}
