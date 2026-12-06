"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useUser } from "@/context/UserContext";

const links = [
  ["Home", "/"],
  ["Destinations", "/#destinations"],
  ["Collections", "/#collections"],
  ["About", "/#story"],
  ["Contact", "/#contact"],
];

function BrandMark() {
  return <svg aria-hidden="true" viewBox="0 0 56 40" className="h-9 w-12 shrink-0 fill-none stroke-[#d4a94e] stroke-[3.2]">
    <path d="M3 13C12 9 16 4 24 4c8 0 13 7 22 6 3 0 5-1 7-2-8 7-13 10-21 10-9 0-14-7-22-7-3 0-5 1-7 2Z"/>
    <path d="M3 22c9-4 13-9 21-9s13 7 22 6c3 0 5-1 7-2-8 7-13 10-21 10-9 0-14-7-22-7-3 0-5 1-7 2Z"/>
    <path d="M3 31c9-4 13-9 21-9s13 7 22 6c3 0 5-1 7-2-8 7-13 10-21 10-9 0-14-7-22-7-3 0-5 1-7 2Z"/>
  </svg>;
}

export default function Header() {
  const pathname = usePathname();
  const { profile } = useUser();
  const [menuOpen, setMenuOpen] = useState(false);
  const accountHref = profile ? "/profile" : "/login";
  const bookingsHref = profile ? "/dashboard" : "/login";

  return <header className="sticky top-0 z-50 border-b border-white/10 bg-[#06251f] text-white shadow-sm">
    <div className="mx-auto flex h-[66px] max-w-[1440px] items-center justify-between gap-3 px-4 md:px-8">
      <Link href="/" className="flex min-w-0 items-center gap-2.5" aria-label="Staylane home">
        <BrandMark />
        <span className="font-serif text-[25px] font-medium tracking-tight text-white sm:text-[29px]">STAYLANE</span>
        <span className="ml-1 hidden h-8 border-l border-[#d2b568]/70 sm:block" />
        <span className="hidden whitespace-nowrap text-[10px] font-medium uppercase tracking-[.14em] text-[#e0cf9e] lg:block">Your stay, beautifully planned.</span>
      </Link>
      <nav aria-label="Main navigation" className="hidden items-center gap-7 lg:flex">
        {links.map(([label, href]) => {
          const active = (href === "/" && pathname === "/") || (href === "/hotels" && pathname.startsWith("/hotels"));
          return <Link key={label} href={href} className={`relative whitespace-nowrap py-5 text-sm transition-colors hover:text-[#e4c878] ${active ? "text-white after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-[#d6b45e]" : "text-white/90"}`}>{label}</Link>;
        })}
      </nav>
      <div className="hidden items-center gap-3 sm:flex">
        <Link href={profile ? "/wishlist" : "/login"} aria-label="Saved stays" title="Saved stays" className="flex h-10 w-10 items-center justify-center rounded-full text-white transition hover:bg-white/10 hover:text-[#e4c878]"><span className="material-symbols-outlined">favorite</span></Link>
        <Link href={bookingsHref} className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/45 px-4 text-sm font-medium text-white transition hover:border-[#e4c878] hover:bg-white/5"><span className="material-symbols-outlined text-[19px]">calendar_month</span>My Bookings</Link>
        <Link href={accountHref} aria-label={profile ? "My profile" : "Sign in"} title={profile ? "My profile" : "Sign in"} className="flex h-10 w-10 items-center justify-center rounded-full border border-white/55 text-white transition hover:border-[#e4c878] hover:text-[#e4c878]"><span className="material-symbols-outlined">person</span></Link>
      </div>
      <button type="button" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} onClick={() => setMenuOpen((value) => !value)} className="flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/10 lg:hidden"><span className="material-symbols-outlined">{menuOpen ? "close" : "menu"}</span></button>
    </div>
    {menuOpen && <nav aria-label="Mobile navigation" className="border-t border-white/10 bg-[#06251f] px-5 py-3 lg:hidden">
      {[...links, [profile ? "My Bookings" : "Sign in", bookingsHref], ["Saved stays", profile ? "/wishlist" : "/login"], ...(profile?.role === "admin" ? [["Admin", "/admin"]] : [])].map(([label, href]) => <Link key={label} href={href} onClick={() => setMenuOpen(false)} className="flex min-h-12 items-center border-b border-white/10 text-sm font-medium text-white last:border-0">{label}</Link>)}
    </nav>}
  </header>;
}
