export const PLACE_ID_RE = /^[\w-]{5,300}$/;
// States and districts are included so region-level destinations (Goa, Kerala,
// Bali) are suggested; "locality" alone drops them in favour of same-named towns.
export const DESTINATION_PLACE_TYPE_QUERY = "locality,administrative_area_level_1,administrative_area_level_2";

const DESTINATION_TYPES = new Set([
  "locality",
  "sublocality",
  "neighborhood",
  "administrative_area_level_1",
  "administrative_area_level_2",
  "postal_town",
]);
const PROPERTY_TYPES = new Set(["hotel", "lodging"]);

function textValue(value) {
  if (typeof value === "string") return value.trim();
  if (value && typeof value.text === "string") return value.text.trim();
  return "";
}

export function normalizeDestinationPlace(place) {
  const placeId = typeof place?.placeId === "string" ? place.placeId.trim() : "";
  const name = textValue(place?.displayName ?? place?.name);
  const types = Array.isArray(place?.types)
    ? place.types.filter((type) => typeof type === "string").map((type) => type.toLowerCase())
    : [];
  if (!PLACE_ID_RE.test(placeId) || !name || types.some((type) => PROPERTY_TYPES.has(type))) return null;
  if (!types.some((type) => DESTINATION_TYPES.has(type) || /^sublocality_level_\d+$/.test(type))) return null;

  const address = textValue(place?.formattedAddress ?? place?.address);
  return { placeId, name, address: address || null, types };
}

export function mapDestinationSuggestions(places) {
  if (!Array.isArray(places)) return [];
  return places.map(normalizeDestinationPlace).filter(Boolean).map((place) => ({ ...place, type: "destination" }));
}

export function destinationAutocompleteUrl(query) {
  return `/api/hotels/destinations?q=${encodeURIComponent(String(query || "").trim())}`;
}

export function readDestinationResponse(response, payload) {
  if (!response?.ok || payload?.success !== true) {
    const code = payload?.error?.code;
    const message = code === "SUPPLIER_ERROR"
      ? "Destination suggestions are temporarily unavailable. Please try again shortly."
      : payload?.error?.message;
    throw new Error(message || "Could not load destination suggestions. Please try again.");
  }
  if (!Array.isArray(payload.data?.destinations)) {
    throw new Error("Destination service returned an invalid response. Please try again.");
  }
  return mapDestinationSuggestions(payload.data.destinations);
}

export function normalizeDestinationName(value) {
  return String(value || "").trim().toLocaleLowerCase().replace(/,\s*india$/i, "");
}

const isInIndia = (item) => /(^|,\s*)india$/i.test(String(item?.address || item?.name || "").trim());

export function findMatchingDestination(suggestions, query) {
  if (!Array.isArray(suggestions) || !query) return null;
  const matches = suggestions.filter((item) =>
    normalizeDestinationName(item?.name) === normalizeDestinationName(query) &&
    typeof item?.placeId === "string" &&
    PLACE_ID_RE.test(item.placeId)
  );
  // Explore cards name Indian destinations, so prefer the Indian place over
  // same-named towns abroad (e.g. Delhi, NY is often listed first).
  return matches.find(isInIndia) || matches[0] || null;
}

export function hasValidDestinationSelection(place, inputValue) {
  return Boolean(
    place &&
    typeof place.placeId === "string" &&
    PLACE_ID_RE.test(place.placeId) &&
    typeof place.name === "string" &&
    place.name.trim() === String(inputValue || "").trim()
  );
}

export function buildHotelSearchParams(place, stay) {
  if (!hasValidDestinationSelection(place, place?.name || "")) {
    throw new Error("A valid selected destination is required");
  }
  return new URLSearchParams({
    placeId: place.placeId,
    destination: place.name,
    checkIn: stay.checkIn,
    checkOut: stay.checkOut,
    adults: String(stay.adults),
    rooms: String(stay.rooms),
    childAges: JSON.stringify(stay.children),
  });
}
