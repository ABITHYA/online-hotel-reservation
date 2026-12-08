import { normalizeCurrency, toMinorUnits } from "../../pricing/money.mjs";

export const LITEAPI_SUPPLIER_PAYMENT_METHOD = "ACC_CREDIT_CARD";
export const LITEAPI_PREBOOK_USE_PAYMENT_SDK = false;

const MAX_BOOKING_AMOUNT = 9999999999.99;

// The customer is charged separately through Razorpay. This validates the
// supplier's final price without treating supplier rate paymentTypes as the
// account-level payment method used by /rates/book.
export function getValidatedPrebookPrice(prebook) {
  const data = prebook?.supplier_response?.data ?? prebook?.supplier_response;
  const amount = Number(data?.price);
  const currency = normalizeCurrency(data?.currency);
  const amountPaise = toMinorUnits(data?.price, currency);
  const storedPaise = toMinorUnits(prebook?.supplier_total, prebook?.currency);

  if (
    !Number.isFinite(amount) ||
    amount <= 0 ||
    amount > MAX_BOOKING_AMOUNT ||
    amountPaise === null ||
    storedPaise === null ||
    currency !== normalizeCurrency(prebook?.currency) ||
    amountPaise !== storedPaise ||
    currency !== "INR"
  ) {
    return null;
  }

  return { amount, currency };
}
