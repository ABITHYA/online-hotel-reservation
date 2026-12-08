export function getAdminLayoutAccess(error) {
  if (!error) return { state: "authorized" };

  if (error.status === 401 || error.code === "UNAUTHENTICATED") {
    return { state: "login_required" };
  }

  if (error.status === 403 || error.code === "FORBIDDEN") {
    return { state: "unauthorized" };
  }

  return { state: "error" };
}
