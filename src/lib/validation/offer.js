import { AppError } from "@/lib/utils/errors";

const TOKEN_RE = /^v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

// Only offerToken is read; anything else in the body (price, status, ...) is ignored
export function validateOfferTokenInput(body) {
 const token = typeof body?.offerToken === "string" ? body?.offerToken.trim() : "";
  if (token.length > 12000 || !TOKEN_RE.test(token)) {
    throw new AppError("VALIDATION_ERROR", "Invalid input", 400, {
      offerToken: "A valid offer token is required",
    });
  }
  return token;
}