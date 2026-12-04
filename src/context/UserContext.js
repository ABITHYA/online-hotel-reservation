"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { mapAuthMeResponse } from "@/lib/services/auth/auth-session-view.mjs";

const UserContext = createContext({
  user: null,
  profile: null,
  authStatus: "loading",
  authError: "",
  updateProfile: async () => null,
  isSyncing: false,
  reloadProfile: async () => null,
  reloadSession: async () => null,
  isInitialized: false,
});

async function parseJson(response) {
  return response.json().catch(() => null);
}

export function UserProvider({ children }) {
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authStatus, setAuthStatus] = useState("loading");
  const [authError, setAuthError] = useState("");
  const [isSyncing, setIsSyncing] = useState(false);
  const previousPathname = useRef(pathname);
  const sessionRequestId = useRef(0);

  const reloadSession = useCallback(async ({ clearCurrent = false } = {}) => {
    const requestId = ++sessionRequestId.current;
    if (clearCurrent) {
      setUser(null);
      setProfile(null);
      setAuthStatus("loading");
      setAuthError("");
    }

    try {
      const response = await fetch("/api/auth/me", {
        credentials: "same-origin",
        cache: "no-store",
      });
      const view = mapAuthMeResponse(response.status, await parseJson(response));
      if (requestId !== sessionRequestId.current) return null;
      setUser(view.user);
      setProfile(view.profile);
      setAuthStatus(view.authStatus);
      setAuthError(view.error);
      return view;
    } catch {
      if (requestId !== sessionRequestId.current) return null;
      setUser(null);
      setProfile(null);
      setAuthStatus("error");
      setAuthError("We could not check your sign-in status. Check your connection and retry.");
      return null;
    }
  }, []);

  const clearSession = useCallback(() => {
    sessionRequestId.current += 1;
    setUser(null);
    setProfile(null);
    setAuthStatus("guest");
    setAuthError("");
  }, []);

  useEffect(() => {
    let active = true;
    const requestId = ++sessionRequestId.current;
    async function restoreSession() {
      try {
        const response = await fetch("/api/auth/me", {
          credentials: "same-origin",
          cache: "no-store",
        });
        const view = mapAuthMeResponse(response.status, await parseJson(response));
        if (!active || requestId !== sessionRequestId.current) return;
        setUser(view.user);
        setProfile(view.profile);
        setAuthStatus(view.authStatus);
        setAuthError(view.error);
      } catch {
        if (!active || requestId !== sessionRequestId.current) return;
        setUser(null);
        setProfile(null);
        setAuthStatus("error");
        setAuthError("We could not check your sign-in status. Check your connection and retry.");
      }
    }
    restoreSession();
    return () => { active = false; };
  }, []);

  // The login and signup APIs set the server session cookie before navigating.
  // Refresh the validated session when leaving an auth page.
  useEffect(() => {
    const previous = previousPathname.current;
    previousPathname.current = pathname;
    const wasAuthPage = previous === "/auth/login" || previous === "/auth/signup";
    const isAuthPage = pathname === "/auth/login" || pathname === "/auth/signup";
    if (previous !== pathname && wasAuthPage && !isAuthPage) reloadSession();
  }, [pathname, reloadSession]);

  // Revalidate when returning to a long-open tab so expired cookies become guest state.
  useEffect(() => {
    const onFocus = () => { reloadSession(); };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [reloadSession]);

  const reloadProfile = useCallback(async () => {
    if (!user) return null;
    setIsSyncing(true);
    try {
      const response = await fetch("/api/profile", {
        credentials: "same-origin",
        cache: "no-store",
      });
      const result = await parseJson(response);
      if (!response.ok || result?.success !== true) {
        if (response.status === 401) await reloadSession({ clearCurrent: true });
        throw new Error(result?.error?.message || "Could not refresh your profile.");
      }
      const row = result.data?.profile;
      const nextProfile = row ? {
        ...row,
        firstName: typeof row.full_name === "string" ? row.full_name.trim().split(/\s+/)[0] ?? "" : "",
        lastName: typeof row.full_name === "string" ? row.full_name.trim().split(/\s+/).slice(1).join(" ") : "",
        displayName: typeof row.full_name === "string" ? row.full_name.trim() : "",
      } : null;
      setProfile(nextProfile);
      return nextProfile;
    } finally {
      setIsSyncing(false);
    }
  }, [reloadSession, user]);

  const updateProfile = useCallback(async (updates) => {
    setIsSyncing(true);
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      const result = await parseJson(response);
      if (!response.ok || result?.success !== true) {
        if (response.status === 401) await reloadSession({ clearCurrent: true });
        throw new Error(result?.error?.message || "Could not update your profile.");
      }
      const row = result.data?.profile;
      const parts = typeof row?.full_name === "string" ? row.full_name.trim().split(/\s+/) : [];
      const nextProfile = row ? {
        ...row,
        email: user?.email ?? row.email ?? null,
        firstName: parts[0] ?? "",
        lastName: parts.slice(1).join(" "),
        displayName: typeof row.full_name === "string" ? row.full_name.trim() : "",
      } : null;
      setProfile(nextProfile);
      return nextProfile;
    } finally {
      setIsSyncing(false);
    }
  }, [reloadSession, user]);

  return (
    <UserContext.Provider value={{
      user,
      profile,
      authStatus,
      authError,
      updateProfile,
      isSyncing,
      reloadProfile,
      reloadSession,
      clearSession,
      isInitialized: authStatus !== "loading",
    }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  return useContext(UserContext);
}
