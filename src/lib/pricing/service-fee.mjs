// Customer pricing: the supplier's price (LiteAPI total, taxes included) plus
// Staylane's service fee. Shared by the browser (display) and the server
// (the amount actually charged), so both always agree.
//
// To change the fee, edit SERVICE_FEE_PERCENT. Bookings record the basis they
// were priced with, so bookings already in progress keep their original fee.

export const SERVICE_FEE_PERCENT = 10;

// Price basis stored on each booking (bookings.price_basis).
export const LEGACY_PRICE_BASIS = "supplier_total_provisional"; // before the fee existed
export const CURRENT_PRICE_BASIS = `supplier_total_plus_service_fee_${SERVICE_FEE_PERCENT}pct`;

const BASIS_RE = /^supplier_total_plus_service_fee_(\d+(?:\.\d+)?)pct$/;

function toPaise(amount) {
  const paise = Math.round(Number(amount) * 100);
  return Number.isSafeInteger(paise) && paise > 0 ? paise : null;
}

// { roomPrice, serviceFee, total } in rupees, rounded to the paisa, or null.
export function priceWithServiceFee(supplierAmount, percent = SERVICE_FEE_PERCENT) {
  const supplierPaise = toPaise(supplierAmount);
  if (supplierPaise === null || !Number.isFinite(percent) || percent < 0) return null;
  const feePaise = Math.round((supplierPaise * percent) / 100);
  return {
    roomPrice: supplierPaise / 100,
    serviceFee: feePaise / 100,
    total: (supplierPaise + feePaise) / 100,
    percent,
  };
}

// Fee percent a stored price basis was charged with, or null if unknown.
export function feePercentForBasis(priceBasis) {
  if (priceBasis === LEGACY_PRICE_BASIS) return 0;
  const match = BASIS_RE.exec(String(priceBasis ?? ""));
  return match ? Number(match[1]) : null;
}

// The amount a booking with this basis must charge for a supplier price.
export function expectedChargeForBasis(supplierAmount, priceBasis) {
  const percent = feePercentForBasis(priceBasis);
  if (percent === null) return null;
  return priceWithServiceFee(supplierAmount, percent)?.total ?? null;
}

// What the customer pays for a supplier { amount, currency }: the same shape,
// with the breakdown alongside. Null when the price is missing or invalid.
export function customerPrice(supplierTotal) {
  const priced = priceWithServiceFee(supplierTotal?.amount);
  if (!priced || !supplierTotal?.currency) return null;
  return {
    amount: priced.total,
    currency: supplierTotal.currency,
    roomPrice: priced.roomPrice,
    serviceFee: priced.serviceFee,
    percent: priced.percent,
  };
}
