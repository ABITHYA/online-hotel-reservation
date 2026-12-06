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
      const fullName = json.data?.profile?.full_name || "";
      setProfile({ email: json.data?.user?.email || "", fullName, firstName: fullName.split(" ")[0] || "" });
    } catch { setProfile(null); }
    finally { setIsSyncing(false); }
  }, []);
  // Load the server session once after hydration; the response is authoritative.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { reloadProfile(); }, [reloadProfile]);
  return <UserContext.Provider value={{ profile, isSyncing, reloadProfile }}>{children}</UserContext.Provider>;
}

export function useUser() { return useContext(UserContext); }
