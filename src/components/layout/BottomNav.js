"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useUser } from "@/context/UserContext";
import { resolvePostAuthDestination } from "@/app/auth/recovery-flow.mjs";

export default function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { authStatus } = useUser();
  const isAuthenticated = authStatus === "authenticated";
  const isGuest = authStatus === "guest";

  function handleAuthNavigation(event, path) {
    event.preventDefault();
    const current = `${window.location.pathname}${window.location.search}`;
    const next = resolvePostAuthDestination(current);
    router.push(next === "/" ? path : `${path}?next=${encodeURIComponent(next)}`);
  }

  return (
    <nav className="md:hidden fixed bottom-0 w-full z-50 bg-surface-card/95 backdrop-blur-xl border-t border-border-muted/50 shadow-[0_-4px_16px_rgba(28,26,24,0.04)]">
      <div className="h-16 px-4 flex items-center justify-around">
        <Link
          href="/"
          aria-current={pathname === "/" ? "page" : undefined}
          className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${
            pathname === "/" ? "text-primary font-semibold" : "text-text-secondary hover:text-on-surface"
          }`}
        >
          <span className="material-symbols-outlined text-[22px]">travel_explore</span>
          <span className="text-[11px]">Explore</span>
        </Link>

        <Link
          href="/hotels"
          aria-current={pathname.startsWith("/hotels") ? "page" : undefined}
          className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${
            pathname.startsWith("/hotels") ? "text-primary font-semibold" : "text-text-secondary hover:text-on-surface"
          }`}
        >
          <span className="material-symbols-outlined text-[22px]">search</span>
          <span className="text-[11px]">Stays</span>
        </Link>

        {isAuthenticated ? <>
          <Link
            href="/saved"
            aria-current={pathname === "/saved" ? "page" : undefined}
            className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${
              pathname === "/saved" ? "text-primary font-semibold" : "text-text-secondary hover:text-on-surface"
            }`}
          >
            <span className="material-symbols-outlined text-[22px]">favorite</span>
            <span className="text-[11px]">Saved</span>
          </Link>
          <Link
            href="/profile#bookings"
            aria-current={pathname === "/profile" ? "page" : undefined}
            className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${
              pathname === "/profile" ? "text-primary font-semibold" : "text-text-secondary hover:text-on-surface"
            }`}
          >
            <span className="material-symbols-outlined text-[22px]">luggage</span>
            <span className="text-[11px]">Bookings</span>
          </Link>
        </> : isGuest ? <>
          <Link
            href="/auth/login"
            onClick={(event) => handleAuthNavigation(event, "/auth/login")}
            aria-current={pathname === "/auth/login" ? "page" : undefined}
            className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${
              pathname === "/auth/login" ? "text-primary font-semibold" : "text-text-secondary hover:text-on-surface"
            }`}
          >
            <span className="material-symbols-outlined text-[22px]">person</span>
            <span className="text-[11px]">Sign in</span>
          </Link>
          <Link
            href="/auth/signup"
            onClick={(event) => handleAuthNavigation(event, "/auth/signup")}
            aria-current={pathname === "/auth/signup" ? "page" : undefined}
            className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${
              pathname === "/auth/signup" ? "text-primary font-semibold" : "text-text-secondary hover:text-on-surface"
            }`}
          >
            <span className="material-symbols-outlined text-[22px]">person_add</span>
            <span className="text-[11px]">Sign up</span>
          </Link>
        </> : null}
      </div>
    </nav>
  );
}
