import { validateSearchInput } from "@/lib/validation/search";
import { validateHotelId } from "@/lib/validation/hotel";

// Satisfies the search validator, which requires a destination; a rates request has none.
// Reusing it keeps one set of rules for dates, rooms and nationality.
const UNUSED_PLACE_ID = "unused-place-id";

export function validateRatesInput(rawHotelId, body) {
  const hotelId = validateHotelId(rawHotelId);
  const { search } = validateSearchInput({ ...body, placeId: UNUSED_PLACE_ID, hotelIds: undefined, countryCode: undefined });
  const { placeId, ...stay } = search; // stay = { checkIn, checkOut, rooms, nationality }
  return { hotelId, stay };
}