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

  // 1. Initial Load: Load from localStorage
  useEffect(() => {
    try {
      const cached = localStorage.getItem(STORAGE_KEY);
      if (cached) {
        setProfile(JSON.parse(cached));
      }
    } catch (e) {
      console.warn("Could not read from localStorage:", e);
    }
    setIsInitialized(true);
  }, []);

  // 2. Update Profile: Updates Context and LocalStorage for frontend persistence
  const updateProfile = useCallback(async (updates) => {
    setIsSyncing(true);

    setProfile((prev) => {
      const nextProfile = {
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

    setIsSyncing(false);
  }, []);

  const reloadProfile = useCallback(async () => {
    try {
      const cached = localStorage.getItem(STORAGE_KEY);
      if (cached) {
        setProfile(JSON.parse(cached));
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
