
import "server-only";
import {
  signOfferToken,
  LISTED_TTL_SECONDS,
  VALIDATED_TTL_SECONDS,
} from "@/lib/security/offerToken";
import { toSnapshot } from "./offerSnapshot";

// Only the fields needed to repeat the search; everything here came from our own validation
function stayForToken(stay) {
  return {
    checkIn: stay.checkIn,
    checkOut: stay.checkOut,
    nationality: stay.nationality,
    rooms: stay.rooms.map((r) => ({
      adults: r.adults,
      children: r.children,
    })),
  };
}

// Adds a signed token to every offer in a rates response
export function attachOfferTokens(hotelId, stay, offers) {
  const stayData = stayForToken(stay);
  return offers.map((offer) => ({
    ...offer,
    offerToken: signOfferToken(
      {
        kind: "listed",
        hotelId,
        stay: stayData,
        snapshot: toSnapshot(offer),
      },
      { ttlSeconds: LISTED_TTL_SECONDS }
    ),
  }));
}

// Issued only after a fresh supplier check. Phase 8 will accept only this kind.
export function createValidatedToken({
  hotelId,
  stay,
  offer,
  confirmRequired,
  previousTotal,
  validatedAt,
}) {
  return signOfferToken(
    {
      kind: "validated",
      hotelId,
      stay: stayForToken(stay),
      snapshot: toSnapshot(offer),
      confirmRequired,
      previousTotal,
      validatedAt,
    },
    { ttlSeconds: VALIDATED_TTL_SECONDS }
  );
}
