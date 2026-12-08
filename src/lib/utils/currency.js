export const DISPLAY_CURRENCY = "INR";

/** Format only amounts explicitly denominated in INR. No implicit conversions. */
export function formatINR(amount, currency = DISPLAY_CURRENCY) {
  if (amount == null || amount === "") return null;
  const value = Number(amount);
  if (!Number.isFinite(value) || currency !== DISPLAY_CURRENCY) return null;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: DISPLAY_CURRENCY,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);
}

export function displayINR(amount, currency = DISPLAY_CURRENCY) {
  return formatINR(amount, currency) ?? "Price unavailable";
}
