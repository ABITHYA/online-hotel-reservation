const CONFIRM_TYPES = new Set(["email", "signup", "recovery"]);
const RECOVERY_DESTINATION = "/auth/reset-password";
// Both reset pages exist: /auth/reset-password and the older /reset-password.
// Each pairs with its own forgot-password page for retries.
const RECOVERY_PAGES = new Map([
  ["/auth/reset-password", "/auth/forgot-password"],
  ["/reset-password", "/forgot-password"],
]);
export const POST_AUTH_NEXT_COOKIE = "staylane-post-auth-next";

function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function hasValidHotelSearch(url) {
  const params = url.searchParams;
  const placeId = params.get("placeId");
  const checkIn = params.get("checkIn");
  const checkOut = params.get("checkOut");
  const adults = Number(params.get("adults"));
  const rooms = Number(params.get("rooms"));

  return Boolean(
    placeId?.trim() &&
    validDate(checkIn) &&
    validDate(checkOut) &&
    checkOut > checkIn &&
    Number.isInteger(adults) &&
    Number.isInteger(rooms) &&
    rooms >= 1 && rooms <= 4 &&
    adults >= rooms && adults <= rooms * 6
  );
}

export function resolvePostAuthDestination(requestedNext) {
  if (
    typeof requestedNext !== "string" ||
    requestedNext.length > 2048 ||
    !requestedNext.startsWith("/") ||
    requestedNext.startsWith("//") ||
    requestedNext.includes("\\")
  ) {
    return "/";
  }

  const destination = new URL(requestedNext, "https://staylane.invalid");
  if (destination.origin !== "https://staylane.invalid") return "/";
  if (destination.pathname.startsWith("/auth/") || destination.pathname.startsWith("/api/")) return "/";
  if (destination.pathname === "/hotels" && !hasValidHotelSearch(destination)) return "/";
  return `${destination.pathname}${destination.search}${destination.hash}`;
}

export function resolveConfirmDestination(type, requestedNext, hasPkceCode = false) {
  if (type === "recovery") return RECOVERY_DESTINATION;
  if (hasPkceCode && RECOVERY_PAGES.has(requestedNext)) return requestedNext;
  if (!CONFIRM_TYPES.has(type) && !(hasPkceCode && type == null)) return null;

  return resolvePostAuthDestination(requestedNext);
}

export function getConfirmFailureDestination(type, requestedNext) {
  if (RECOVERY_PAGES.has(requestedNext)) return RECOVERY_PAGES.get(requestedNext);
  return type === "recovery" ? "/auth/forgot-password" : "/auth/login?error=confirm_failed";
}

export function getPasswordValidationError(password, confirmation) {
  if (typeof password !== "string" || password.length < 8) {
    return "Password must contain at least 8 characters.";
  }
  if (password !== confirmation) return "Passwords do not match.";
  return null;
}

export function getPasswordUpdateErrorMessage(error) {
  const code = String(error?.code ?? "").toLowerCase();
  const message = String(error?.message ?? "").toLowerCase();
  const expiredSession = new Set([
    "session_not_found",
    "otp_expired",
    "flow_state_expired",
    "invalid_grant",
    "bad_code_verifier",
  ]);

  if (
    expiredSession.has(code) ||
    error?.status === 401 ||
    /session.{0,20}(missing|expired|invalid)|token.{0,20}(expired|invalid)/.test(message)
  ) {
    return "This password reset link is invalid or has expired. Request a new link to continue.";
  }

  return "We couldn't update your password. Check the password requirements and try again.";
}
