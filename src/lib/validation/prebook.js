
import { AppError } from "@/lib/utils/errors";
import { validateOfferTokenInput } from "@/lib/validation/offer";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validateUuid(value, field = "id") {
  const v = typeof value === "string" ? value.trim() : "";

  if (!UUID_RE.test(v)) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Invalid input",
      400,
      { [field]: "A valid id is required" }
    );
  }

  return v.toLowerCase();
}

// Only offerToken and acceptChange are read.
// Client-supplied price, amount and status are ignored.
export function validatePrebookInput(body) {
  const offerToken = validateOfferTokenInput(body);

  if (
    body.acceptChange !== undefined &&
    typeof body.acceptChange !== "boolean"
  ) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Invalid input",
      400,
      { acceptChange: "Use true or false" }
    );
  }

  return {
    offerToken,
    acceptChange: body.acceptChange === true
  };
}
