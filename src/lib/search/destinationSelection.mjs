export const PLACE_ID_RE = /^[\w-]{5,300}$/;

export function normalizeDestinationName(value) {
  return String(value || "").trim().toLocaleLowerCase().replace(/,\s*india$/i, "");
}

export function findMatchingDestination(suggestions, query) {
  if (!Array.isArray(suggestions) || !query) return null;
  return suggestions.find((item) =>
    normalizeDestinationName(item?.name) === normalizeDestinationName(query) &&
    typeof item?.placeId === "string" &&
    PLACE_ID_RE.test(item.placeId)
  ) || null;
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
