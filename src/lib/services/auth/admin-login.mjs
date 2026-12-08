export function getAdminLoginOutcome(loginResponse, profileResponse) {
  if (!loginResponse?.ok || loginResponse.payload?.success !== true) {
    return {
      state: "error",
      message: loginResponse?.payload?.error?.message || "We couldn't sign you in. Check your details and try again.",
    };
  }

  if (!profileResponse?.ok || profileResponse.payload?.success !== true) {
    return {
      state: "error",
      message: profileResponse?.payload?.error?.message || "We couldn't verify your administrator access. Please try again.",
    };
  }

  if (profileResponse.payload?.data?.profile?.role !== "admin") {
    return {
      state: "unauthorized",
      message: "Unauthorized Access. This account does not have administrator permissions.",
    };
  }

  return { state: "admin" };
}
