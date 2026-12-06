function profileView(row, user) {
  if (!row || typeof row !== "object") return null;
  const fullName = typeof row.full_name === "string" ? row.full_name.trim() : "";
  const parts = fullName ? fullName.split(/\s+/) : [];
  return {
    ...row,
    email: user.email ?? null,
    firstName: parts[0] ?? "",
    lastName: parts.slice(1).join(" "),
    displayName: fullName,
  };
}

export function mapAuthMeResponse(status, payload) {
  if (status === 401 || payload?.error?.code === "UNAUTHENTICATED") {
    return { authStatus: "guest", user: null, profile: null, error: "" };
  }
  if (status < 200 || status >= 300 || payload?.success !== true) {
    return {
      authStatus: "error",
      user: null,
      profile: null,
      error: payload?.error?.message || "We could not check your sign-in status.",
    };
  }

  const user = payload.data?.user;
  if (!user || typeof user.id !== "string" || !user.id) {
    return {
      authStatus: "error",
      user: null,
      profile: null,
      error: "We could not check your sign-in status.",
    };
  }

  return {
    authStatus: "authenticated",
    user: { id: user.id, email: typeof user.email === "string" ? user.email : null },
    profile: profileView(payload.data?.profile, user),
    error: typeof payload.data?.profileError === "string" ? payload.data.profileError : "",
  };
}

// The role is populated by /api/auth/me from public.profiles on the server.
export function canShowAdminNavigation(authStatus, profile) {
  return authStatus === "authenticated" && profile?.role === "admin";
}
