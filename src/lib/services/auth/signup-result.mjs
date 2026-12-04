const REPEATED_SIGNUP_CODES = new Set([
  "email_exists",
  "user_already_exists",
  "user_repeated_signup",
]);

export const CHECK_EMAIL_MESSAGE = "If an account needs confirmation, open the email and click its confirmation link to finish signing up. If no link arrives or you already have an account, sign in or reset your password.";

export function isRepeatedSignupError(error) {
  return typeof error?.code === "string" && REPEATED_SIGNUP_CODES.has(error.code.toLowerCase());
}

export function toPublicSignupResult(data) {
  const signedIn = Boolean(data?.session);
  return {
    signedIn,
    nextStep: signedIn ? "continue" : "check_email",
  };
}

export function getSignupUiOutcome(responseOk, result) {
  if (!responseOk || result?.success !== true) {
    return {
      state: "failure",
      message: result?.error?.message || "We couldn't create your account. Please try again.",
    };
  }

  return result.data?.signedIn
    ? { state: "signed_in" }
    : { state: "check_email" };
}
