"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useUser } from "@/context/UserContext";

export default function Header() {
  const pathname = usePathname();
  const { profile, isSyncing } = useUser();

  const isVerified = profile?.verification?.status === "verified";
  const userInitial = profile?.firstName?.[0] || "N";

  if (pathname.startsWith("/admin")) return null;

  return (
    <header className="fixed top-0 w-full z-50 bg-surface-base/90 backdrop-blur-xl border-b border-border-muted/40 shadow-[0_1px_8px_rgba(0,0,0,0.03)]">
      <div className="mx-auto max-w-7xl h-16 px-4 md:px-8 flex items-center justify-between gap-4">
        {/* Brand */}
        <div className="flex items-center gap-8">
          <Link href="/admin/login" aria-label="Staylane admin sign in" className="flex shrink-0 items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center font-serif font-bold text-lg shadow-sm transition-transform group-hover:-translate-y-0.5">
              S
            </div>
            <span className="font-serif text-2xl font-semibold text-on-surface tracking-tight">
              Staylane
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-medium text-text-secondary">
            <Link
              href="/"
              className={`transition-colors hover:text-on-surface ${
                pathname === "/" ? "text-primary font-semibold" : ""
              }`}
            >
              Explore Stays
            </Link>
            <Link
              href="/hotels"
              className={`transition-colors hover:text-on-surface ${
                pathname.startsWith("/hotels") ? "text-primary font-semibold" : ""
              }`}
            >
              Find stays
            </Link>
            <Link
              href="/profile"
              className={`transition-colors hover:text-on-surface flex items-center gap-1.5 ${
                pathname === "/profile" ? "text-primary font-semibold" : ""
              }`}
            >
              <span>My Account</span>
              {isVerified && (
                <span className="material-symbols-outlined text-[15px] text-secondary">verified</span>
              )}
            </Link>
          </nav>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-3">
          {/* Verification Badge */}
          <Link
            href="/profile"
            className={`hidden lg:inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full transition-all ${
              isVerified
                ? "text-secondary bg-badge-green-subtle"
                : "text-tertiary bg-badge-amber-subtle"
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">
              {isVerified ? "verified_user" : "hourglass_top"}
            </span>
            <span>{isVerified ? "Verified Patron" : "Verify ID"}</span>
          </Link>

          {/* Profile Avatar Button */}
          <Link
            href="/profile"
            aria-label="Traveler Profile"
            className={`relative w-9 h-9 rounded-full flex items-center justify-center ring-2 transition-all overflow-hidden bg-surface-sand ${
              pathname === "/profile" ? "ring-primary" : "ring-border-muted hover:ring-primary"
            }`}
          >
            {profile?.avatarUrl ? (
              <img
                alt={profile?.displayName || "Profile"}
                className="w-full h-full object-cover"
                src={profile.avatarUrl}
              />
            ) : (
              <span className="font-serif font-bold text-sm text-primary">{userInitial}</span>
            )}

            {isSyncing && (
              <span className="absolute inset-0 bg-black/30 flex items-center justify-center">
                <span className="w-2 h-2 rounded-full bg-white animate-ping"></span>
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
