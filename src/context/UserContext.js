"use client";

import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { INITIAL_USER_PROFILE } from "@/lib/data/userProfile";

const UserContext = createContext({
  profile: INITIAL_USER_PROFILE,
  updateProfile: async () => {},
  isSyncing: false,
  reloadProfile: async () => {},
});

const STORAGE_KEY = "staylane_user_profile_v2";

export function UserProvider({ children }) {
  const [profile, setProfile] = useState(INITIAL_USER_PROFILE);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  // 1. Initial Load: LocalStorage first (instant) then backend fetch
  useEffect(() => {
    try {
      const cached = localStorage.getItem(STORAGE_KEY);
      if (cached) {
        setProfile(JSON.parse(cached));
      }
    } catch (e) {
      console.warn("Could not read from localStorage:", e);
    }

    // Fetch from backend API
    fetch("/api/profile")
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && data?.profile) {
          setProfile(data.profile);
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data.profile));
          } catch (e) {}
        }
      })
      .catch((err) => console.warn("Backend profile sync notice:", err))
      .finally(() => setIsInitialized(true));
  }, []);

  // 2. Update Profile: Updates Context, LocalStorage, and Backend API
  const updateProfile = useCallback(async (updates) => {
    setIsSyncing(true);

    // Compute updated state
    let nextProfile;
    setProfile((prev) => {
      nextProfile = {
        ...prev,
        ...updates,
        verification: updates.verification ? { ...prev.verification, ...updates.verification } : prev.verification,
        security: updates.security ? { ...prev.security, ...updates.security } : prev.security,
        loyalty: updates.loyalty ? { ...prev.loyalty, ...updates.loyalty } : prev.loyalty,
      };

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextProfile));
      } catch (e) {}

      return nextProfile;
    });

    // Send PUT request to Backend API
    try {
      const response = await fetch("/api/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updates),
      });

      const result = await response.json();
      if (result?.success && result?.profile) {
        setProfile(result.profile);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(result.profile));
        } catch (e) {}
      }
    } catch (err) {
      console.error("Failed to sync profile update to backend:", err);
    } finally {
      setIsSyncing(false);
    }
  }, []);

  const reloadProfile = useCallback(async () => {
    try {
      const res = await fetch("/api/profile");
      const data = await res.json();
      if (data?.success && data?.profile) {
        setProfile(data.profile);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data.profile));
      }
    } catch (err) {}
  }, []);

  return (
    <UserContext.Provider value={{ profile, updateProfile, isSyncing, reloadProfile, isInitialized }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error("useUser must be used within a UserProvider");
  }
  return context;
}

