export function getAdminPasswordRecoveryHref(email) {
  const normalizedEmail = typeof email === "string" ? email.trim() : "";
  if (!normalizedEmail) return "/auth/forgot-password";
  return `/auth/forgot-password?email=${encodeURIComponent(normalizedEmail)}`;
}
