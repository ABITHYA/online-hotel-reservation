"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

const UserContext = createContext({ profile: null, isSyncing: true, reloadProfile: async () => {} });

export function UserProvider({ children }) {
  const [profile, setProfile] = useState(null);
  const [isSyncing, setIsSyncing] = useState(true);
  const reloadProfile = useCallback(async () => {
    setIsSyncing(true);
    try {
      const response = await fetch("/api/auth/me", { cache: "no-store" });
      const json = await response.json();
      if (!response.ok || !json.success) { setProfile(null); return; }
      const profileResponse = await fetch("/api/profile", { cache: "no-store" });
      const profileJson = profileResponse.ok ? await profileResponse.json() : null;
      const details = profileJson?.success ? profileJson.data?.profile : json.data?.profile;
      const fullName = details?.full_name || "";
      const nameParts = fullName.trim().split(/\s+/).filter(Boolean);
      setProfile({
        email: json.data?.user?.email || details?.email || "",
        fullName,
        firstName: nameParts[0] || "",
        lastName: nameParts.slice(1).join(" "),
        phone: details?.phone || "",
        whatsapp_notifications_enabled: details?.whatsapp_notifications_enabled === true,
        role: details?.role || "customer",
      });
    } catch { setProfile(null); }
    finally { setIsSyncing(false); }
  }, []);
  // Load the server session once after hydration; the response is authoritative.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { reloadProfile(); }, [reloadProfile]);
  return <UserContext.Provider value={{ profile, isSyncing, reloadProfile }}>{children}</UserContext.Provider>;
}

export function useUser() { return useContext(UserContext); }
