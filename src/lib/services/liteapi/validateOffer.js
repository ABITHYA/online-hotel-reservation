import "server-only";
import { AppError } from "@/lib/utils/errors";
import { verifyOfferToken, VALIDATED_TTL_SECONDS } from "@/lib/security/offerToken";
import { validateRatesInput } from "@/lib/validation/rates";
import { getHotelRates } from "./rates";
import { classifyOffer } from "./offerSnapshot";
import { createValidatedToken } from "./offerTokens";

export async function validateOffer(offerToken) {
  const payload = verifyOfferToken(offerToken); // rejects forged, tampered and expired tokens

  if (!payload.hotelId || !payload.stay || !Array.isArray(payload.snapshot?.rooms) || !payload.snapshot?.price) {
    throw new AppError("INVALID_OFFER_TOKEN", "This offer is not valid. Please search again", 400);
  }

  // Re-check the stay like a fresh search would (a date may have passed since the token was issued)
  const { hotelId, stay } = validateRatesInput(payload.hotelId, payload.stay);

  // Live supplier data, never anything the browser sent
  const fresh = await getHotelRates(hotelId, stay);
  const result = classifyOffer(payload.snapshot, fresh.offers);

  const validatedAt = new Date().toISOString();
  const previous = payload.snapshot.price;

  if (result.status === "unavailable") {
    return {
      status: "unavailable",
      requiresConfirmation: false,
      changes: [],
      priceDifference: null,
      offer: null,
      previous,
      validatedAt,
      expiresAt: null,
    };
  }

  const changed = result.status === "changed";
  const offerTokenNew = createValidatedToken({
    hotelId,
    stay,
    offer: result.match,
    confirmRequired: changed,
    previousTotal: previous.supplierTotal,
    validatedAt,
  });

  return {
    status: result.status,
    requiresConfirmation: changed,
    changes: result.changes,
    priceDifference: result.priceDifference,
    offer: { ...result.match, offerToken: offerTokenNew },
    previous,
    validatedAt,
    expiresAt: new Date(Date.now() + VALIDATED_TTL_SECONDS * 1000).toISOString(),
  };
}