"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useUser } from "@/context/UserContext";

const links = [
  ["Discover", "/"],
  ["Stays", "/hotels"],
  ["Our story", "/#story"],
];

export default function Header() {
  const pathname = usePathname();
  const { profile } = useUser();
  const [menuOpen, setMenuOpen] = useState(false);
  const accountHref = profile ? "/profile" : "/auth/signup";

  return (
    <header className="sticky top-0 z-50 border-b border-border-muted bg-surface-base/95 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 md:px-8">
        <Link href="/" className="flex items-center gap-2.5" aria-label="Staylane home">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary font-serif text-xl font-semibold text-white">S</span>
          <span className="font-serif text-[25px] font-medium tracking-tight text-on-surface">Staylane</span>
        </Link>
        <nav aria-label="Main navigation" className="hidden items-center gap-8 md:flex">
          {links.map(([label, href]) => (
            <Link key={href} href={href} className={`text-sm transition-colors hover:text-primary ${pathname === href ? "font-semibold text-primary" : "text-text-secondary"}`}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href={accountHref} className="hidden min-h-11 items-center rounded-full px-4 text-sm font-semibold text-primary hover:bg-surface-sand sm:inline-flex">
            {profile ? "My account" : "Sign in"}
          </Link>
          <Link href="/hotels" className="hidden min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover sm:inline-flex">Find a stay</Link>
          <button type="button" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} onClick={() => setMenuOpen((v) => !v)} className="flex h-11 w-11 items-center justify-center rounded-full text-on-surface hover:bg-surface-sand md:hidden">
            <span className="material-symbols-outlined">{menuOpen ? "close" : "menu"}</span>
          </button>
        </div>
      </div>
      {menuOpen && <nav aria-label="Mobile navigation" className="border-t border-border-muted bg-white px-5 py-3 md:hidden">
        {[...links, [profile ? "My account" : "Sign in", accountHref]].map(([label, href]) => <Link key={label} href={href} onClick={() => setMenuOpen(false)} className="flex min-h-12 items-center border-b border-border-muted/70 text-sm font-medium text-on-surface last:border-0">{label}</Link>)}
      </nav>}
    </header>
  );
}
