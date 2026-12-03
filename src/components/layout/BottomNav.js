"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function BottomNav() {
  const pathname = usePathname();

  if (pathname.startsWith("/admin")) return null;

  return (
    <nav className="md:hidden fixed bottom-0 w-full z-50 bg-surface-card/95 backdrop-blur-xl border-t border-border-muted/50 shadow-[0_-4px_16px_rgba(28,26,24,0.04)]">
      <div className="h-16 px-4 flex items-center justify-around">
        <Link
          href="/"
          className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${
            pathname === "/" ? "text-primary font-semibold" : "text-text-secondary hover:text-on-surface"
          }`}
        >
          <span className="material-symbols-outlined text-[22px]">travel_explore</span>
          <span className="text-[11px]">Explore</span>
        </Link>

        <Link
          href="/hotels"
          className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${
            pathname.startsWith("/hotels") ? "text-primary font-semibold" : "text-text-secondary hover:text-on-surface"
          }`}
        >
          <span className="material-symbols-outlined text-[22px]">search</span>
          <span className="text-[11px]">Stays</span>
        </Link>

        <Link
          href="/saved"
          className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${
            pathname === "/saved" ? "text-primary font-semibold" : "text-text-secondary hover:text-on-surface"
          }`}
        >
          <span className="material-symbols-outlined text-[22px]">favorite</span>
          <span className="text-[11px]">Saved</span>
        </Link>

        <Link
          href="/checkout"
          className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${
            pathname === "/checkout" ? "text-primary font-semibold" : "text-text-secondary hover:text-on-surface"
          }`}
        >
          <span className="material-symbols-outlined text-[22px]">shopping_bag</span>
          <span className="text-[11px]">Checkout</span>
        </Link>
      </div>
    </nav>
  );
}

