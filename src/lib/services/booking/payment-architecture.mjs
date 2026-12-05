export const LITEAPI_SUPPLIER_PAYMENT_METHOD = "ACC_CREDIT_CARD";
export const LITEAPI_PREBOOK_USE_PAYMENT_SDK = false;

const MAX_BOOKING_AMOUNT = 9999999999.99;

// The customer is charged separately through Razorpay. This validates the
// supplier's final price without treating supplier rate paymentTypes as the
// account-level payment method used by /rates/book.
export function getValidatedPrebookPrice(prebook) {
  const data = prebook?.supplier_response?.data ?? prebook?.supplier_response;
  const amount = Number(data?.price);
  const currency = typeof data?.currency === "string" ? data.currency.trim().toUpperCase() : "";
  const amountPaise = Math.round(amount * 100);

  if (
    !Number.isFinite(amount) ||
    amount <= 0 ||
    amount > MAX_BOOKING_AMOUNT ||
    !Number.isSafeInteger(amountPaise) ||
    Math.abs(amount * 100 - amountPaise) > 1e-7 ||
    !/^[A-Z]{3}$/.test(currency) ||
    currency !== String(prebook?.currency ?? "").trim().toUpperCase() ||
    amountPaise !== Math.round(Number(prebook?.supplier_total) * 100) ||
    currency !== "INR"
  ) {
    return null;
  }

  return { amount, currency };
}
