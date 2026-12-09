import { AppError } from "@/lib/utils/errors";

// Maps Supabase Auth error codes to safe, consistent API errors.
export function mapAuthError(error) {
  const code = error?.code;
  const status = error?.status ?? 500;

  switch (code) {
    case "invalid_credentials":
      return new AppError("INVALID_CREDENTIALS", "Invalid email or password", 401);
    case "email_not_confirmed":
      return new AppError("EMAIL_NOT_CONFIRMED", "Please confirm your email before signing in", 403);
    case "user_already_exists":
    case "email_exists":
      return new AppError("EMAIL_IN_USE", "An account with this email already exists", 409);
    case "weak_password":
      return new AppError("WEAK_PASSWORD", "Password is too weak", 400);
    case "email_address_invalid":
      return new AppError("VALIDATION_ERROR", "This email address is not accepted", 400);
    case "signup_disabled":
      return new AppError("SIGNUP_DISABLED", "Sign-ups are currently disabled", 403);
    case "over_request_rate_limit":
      return new AppError("RATE_LIMITED", "Too many attempts. Please try again later", 429);
    // The project's hourly cap on auth emails (confirmation, reset) was reached.
    case "over_email_send_rate_limit":
      console.error("[auth] email send rate limit reached", status);
      return new AppError("EMAIL_RATE_LIMITED", "We couldn't send your confirmation email because too many emails were sent recently. Please try again in about an hour.", 429);
    // Supabase's built-in email sender only delivers to the project team's own addresses.
    case "email_address_not_authorized":
      console.error("[auth] email address not authorized by the email provider", status);
      return new AppError("EMAIL_NOT_DELIVERABLE", "We can't send a confirmation email to this address right now. Please try again later or contact support.", 400);
  }

  // Log only the code and status, never the message (may contain the email)
  console.error("[auth] unmapped error", code, status);
  return status >= 500
    ? new AppError("AUTH_UNAVAILABLE", "Authentication service is unavailable", 502)
    : new AppError("AUTH_FAILED", "Authentication failed", 400);
}