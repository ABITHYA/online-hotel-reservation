// Decides what a failed Razorpay order attempt means for the booking's order
// claim: release it for a retry, or hold it for manual review.

// Razorpay answered with a 4xx, so the request was processed and refused and no
// order was created. Timeouts, network errors and 5xx responses stay uncertain.
export function isDefinitiveRejection(error) {
  const status = error?.statusCode;
  return Number.isInteger(status) && status >= 400 && status < 500 && status !== 408;
}

// No order can exist at Razorpay if no create request was sent, or if Razorpay
// refused it outright. Only then may the claim be released, and only after a
// complete lookup by the exact receipt also finds no order.
export function mayReleaseFailedOrderClaim({ createSent, createRefused }) {
  return !createSent || createRefused === true;
}

// Status and Razorpay error code/description only; never request data or keys.
export function describeProviderError(error) {
  if (error?.name === "AppError") return `${error.code}: ${error.message}`;
  const status = error?.statusCode ?? "no status";
  const code = error?.error?.code || error?.code || error?.name || "unknown error";
  const description = error?.error?.description;
  return `${status} ${code}${description ? `: ${description}` : ""}`.slice(0, 300);
}
