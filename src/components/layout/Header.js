"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useUser } from "@/context/UserContext";
import { canShowAdminNavigation } from "@/lib/services/auth/auth-session-view.mjs";
import { resolvePostAuthDestination } from "@/app/auth/recovery-flow.mjs";

function profileInitials(profile, user) {
  const name = typeof profile?.full_name === "string" ? profile.full_name.trim() : "";
  const source = name || (typeof user?.email === "string" ? user.email : "");
  const initials = source.split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
  return initials || "U";
}

function NavigationLinks({ pathname, onNavigate }) {
  return (
    <>
      <Link href="/" onClick={onNavigate} aria-current={pathname === "/" ? "page" : undefined} className={`transition-colors hover:text-on-surface ${pathname === "/" ? "font-semibold text-primary" : ""}`}>
        Explore Stays
      </Link>
      <Link href="/hotels" onClick={onNavigate} aria-current={pathname.startsWith("/hotels") ? "page" : undefined} className={`transition-colors hover:text-on-surface ${pathname.startsWith("/hotels") ? "font-semibold text-primary" : ""}`}>
        Destinations &amp; Palaces
      </Link>
    </>
  );
}

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, profile, authStatus, authError, reloadSession, clearSession } = useUser();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const profileMenuRef = useRef(null);
  const isAdmin = canShowAdminNavigation(authStatus, profile);
  const displayName = profile?.full_name?.trim() || user?.email || "Your account";

  useEffect(() => {
    if (profileMenuRef.current) profileMenuRef.current.open = false;
  }, [pathname]);

  async function handleSignOut() {
    if (isSigningOut) return;
    setIsSigningOut(true);
    setSignOutError("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.success !== true) {
        setSignOutError(result?.error?.message || "Could not sign out. Please try again.");
        return;
      }
      clearSession();
      setMobileOpen(false);
      router.replace("/");
      router.refresh();
    } catch {
      setSignOutError("Could not sign out. Check your connection and try again.");
    } finally {
      setIsSigningOut(false);
    }
  }

  function handleAuthNavigation(event, path) {
    event.preventDefault();
    const current = `${window.location.pathname}${window.location.search}`;
    const next = resolvePostAuthDestination(current);
    const href = next === "/" ? path : `${path}?next=${encodeURIComponent(next)}`;
    setMobileOpen(false);
    router.push(href);
  }

  return (
    <header className="fixed top-0 z-50 w-full border-b border-border-muted/40 bg-surface-base/90 shadow-[0_1px_8px_rgba(0,0,0,0.03)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 md:px-8">
        <div className="flex items-center gap-8">
          <Link href="/" className="group flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary font-serif text-lg font-bold text-white shadow-sm">S</span>
            <span className="font-serif text-2xl font-semibold tracking-tight text-on-surface">Staylane</span>
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-6 text-sm font-medium text-text-secondary md:flex">
            <NavigationLinks pathname={pathname} />
            {authStatus === "authenticated" && (
              <Link href="/profile" aria-current={pathname === "/profile" ? "page" : undefined} className={`transition-colors hover:text-on-surface ${pathname === "/profile" ? "font-semibold text-primary" : ""}`}>
                My Account
              </Link>
            )}
            {authStatus === "guest" && (
              <>
                <Link href="/auth/login" onClick={(event) => handleAuthNavigation(event, "/auth/login")} aria-current={pathname === "/auth/login" ? "page" : undefined} className={`transition-colors hover:text-on-surface ${pathname === "/auth/login" ? "font-semibold text-primary" : ""}`}>
                  Sign in
                </Link>
                <Link href="/auth/signup" onClick={(event) => handleAuthNavigation(event, "/auth/signup")} className="rounded-lg bg-primary px-3.5 py-2 font-semibold text-white transition-colors hover:bg-primary-hover">
                  Sign up
                </Link>
              </>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <span aria-label="Prices shown in Indian rupees" className="hidden items-center rounded-full bg-surface-sand px-3 py-1.5 text-xs font-semibold text-on-surface sm:inline-flex">
            INR (₹)
          </span>
          {authStatus === "loading" && <span role="status" className="hidden text-xs text-text-secondary sm:inline">Checking account...</span>}
          {authStatus === "error" && (
            <button type="button" title={authError} onClick={() => reloadSession({ clearCurrent: true })} className="hidden text-xs font-semibold text-red-700 hover:underline sm:inline">
              Session unavailable - Retry
            </button>
          )}

          {authStatus === "authenticated" && user && (
            <details ref={profileMenuRef} className="group relative">
              <summary aria-label={`Open profile menu for ${displayName}`} className={`flex h-9 w-9 cursor-pointer list-none items-center justify-center overflow-hidden rounded-full bg-surface-sand font-serif text-sm font-bold text-primary ring-2 transition-all hover:ring-primary focus-visible:outline-none focus-visible:ring-primary [&::-webkit-details-marker]:hidden ${pathname === "/profile" || pathname.startsWith("/dashboard") ? "ring-primary" : "ring-border-muted"}`}>
                <span aria-hidden="true">{profileInitials(profile, user)}</span>
              </summary>
              <div className="absolute right-0 top-full mt-2 w-60 rounded-2xl border border-border-muted/60 bg-surface-card p-2 shadow-xl" aria-label="Profile menu">
                <p className="truncate px-3 py-2 text-xs text-text-secondary">{displayName}</p>
                <div className="my-1 border-t border-border-muted/50" />
                <Link href="/dashboard" className="block rounded-lg px-3 py-2 text-sm text-on-surface hover:bg-surface-sand">Dashboard</Link>
                <Link href="/profile" className="block rounded-lg px-3 py-2 text-sm text-on-surface hover:bg-surface-sand">My Profile</Link>
                <Link href="/profile#bookings" className="block rounded-lg px-3 py-2 text-sm text-on-surface hover:bg-surface-sand">My Bookings</Link>
                <Link href="/saved" className="block rounded-lg px-3 py-2 text-sm text-on-surface hover:bg-surface-sand">Saved Stays</Link>
                <Link href="/hotel-reviews" className="block rounded-lg px-3 py-2 text-sm text-on-surface hover:bg-surface-sand">Reviews</Link>
                {isAdmin && <Link href="/admin" className="block rounded-lg px-3 py-2 text-sm font-semibold text-primary hover:bg-surface-sand">Admin dashboard</Link>}
                <div className="my-1 border-t border-border-muted/50" />
                <button type="button" disabled={isSigningOut} onClick={handleSignOut} className="w-full rounded-lg px-3 py-2 text-left text-sm font-semibold text-on-surface hover:bg-surface-sand disabled:opacity-60">
                  {isSigningOut ? "Signing out..." : "Sign out"}
                </button>
              </div>
            </details>
          )}

          <button
            type="button"
            aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-site-navigation"
            onClick={() => setMobileOpen((open) => !open)}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-on-surface hover:bg-surface-sand focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary md:hidden"
          >
            <span aria-hidden="true" className="material-symbols-outlined">{mobileOpen ? "close" : "menu"}</span>
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav id="mobile-site-navigation" aria-label="Mobile navigation" className="border-t border-border-muted/40 bg-surface-card px-4 py-3 shadow-lg md:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-1 text-sm font-medium text-text-secondary">
            <NavigationLinks pathname={pathname} onNavigate={() => setMobileOpen(false)} />
            {authStatus === "loading" && <p role="status" className="px-2 py-2">Checking account...</p>}
            {authStatus === "error" && <div className="px-2 py-2"><p className="text-xs text-red-700">{authError || "Sign-in status is unavailable."}</p><button type="button" onClick={() => reloadSession({ clearCurrent: true })} className="mt-2 font-semibold text-primary">Retry</button></div>}
            {authStatus === "guest" && <><Link href="/auth/login" onClick={(event) => handleAuthNavigation(event, "/auth/login")} className="rounded-lg px-2 py-2 hover:bg-surface-sand">Sign in</Link><Link href="/auth/signup" onClick={(event) => handleAuthNavigation(event, "/auth/signup")} className="rounded-lg px-2 py-2 hover:bg-surface-sand">Sign up</Link></>}
            {authStatus === "authenticated" && <>
              <Link href="/dashboard" onClick={() => setMobileOpen(false)} className="rounded-lg px-2 py-2 hover:bg-surface-sand">Dashboard</Link>
              <Link href="/profile" onClick={() => setMobileOpen(false)} className="rounded-lg px-2 py-2 hover:bg-surface-sand">My Profile</Link>
              <Link href="/profile#bookings" onClick={() => setMobileOpen(false)} className="rounded-lg px-2 py-2 hover:bg-surface-sand">My Bookings</Link>
              <Link href="/saved" onClick={() => setMobileOpen(false)} className="rounded-lg px-2 py-2 hover:bg-surface-sand">Saved Stays</Link>
              <Link href="/hotel-reviews" onClick={() => setMobileOpen(false)} className="rounded-lg px-2 py-2 hover:bg-surface-sand">Reviews</Link>
              {isAdmin && <Link href="/admin" onClick={() => setMobileOpen(false)} className="rounded-lg px-2 py-2 font-semibold text-primary hover:bg-surface-sand">Admin dashboard</Link>}
              <button type="button" disabled={isSigningOut} onClick={handleSignOut} className="rounded-lg px-2 py-2 text-left font-semibold text-on-surface hover:bg-surface-sand disabled:opacity-60">{isSigningOut ? "Signing out..." : "Sign out"}</button>
            </>}
          </div>
        </nav>
      )}

      {(authError || signOutError) && authStatus !== "error" && (
        <p role="alert" className="absolute right-4 top-16 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 shadow">{signOutError || authError}</p>
      )}
    </header>
  );
}
