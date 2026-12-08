export function normalizeCurrency(value) {
  return typeof value === "string" && /^[A-Za-z]{3}$/.test(value.trim())
    ? value.trim().toUpperCase()
    : null;
}

function currencyDigits(currency) {
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits;
  } catch {
    return null;
  }
}

// Convert decimal money to minor units without binary floating point.
// Reject amounts that would require silent rounding for their currency.
export function toMinorUnits(value, currencyValue) {
  const currency = normalizeCurrency(currencyValue);
  const digits = currency ? currencyDigits(currency) : null;
  if (digits === null || !["number", "string"].includes(typeof value)) return null;
  if (typeof value === "number" && !Number.isFinite(value)) return null;

  const match = /^([+-]?)(\d+)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/.exec(String(value).trim());
  if (!match) return null;
  const exponent = Number(match[4] ?? 0);
  if (!Number.isSafeInteger(exponent) || Math.abs(exponent) > 100) return null;

  const sign = match[1] === "-" ? -1n : 1n;
  const fraction = match[3] ?? "";
  let coefficient = BigInt(`${match[2]}${fraction}`);
  const scale = digits + exponent - fraction.length;
  if (scale >= 0) coefficient *= 10n ** BigInt(scale);
  else {
    const divisor = 10n ** BigInt(-scale);
    if (coefficient % divisor !== 0n) return null;
    coefficient /= divisor;
  }
  return sign * coefficient;
}
