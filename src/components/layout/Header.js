"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useUser } from "@/context/UserContext";

const links = [["Home", "/"], ["Destinations", "/#destinations"], ["Collections", "/#collections"], ["My Bookings", "/dashboard"], ["Contact", "/#contact"]];

function BrandMark() {
  return <svg aria-hidden="true" viewBox="0 0 56 40" className="h-9 w-12 shrink-0 fill-none stroke-[#d4a94e] stroke-[3.2]"><path d="M3 13C12 9 16 4 24 4c8 0 13 7 22 6 3 0 5-1 7-2-8 7-13 10-21 10-9 0-14-7-22-7-3 0-5 1-7 2Z"/><path d="M3 22c9-4 13-9 21-9s13 7 22 6c3 0 5-1 7-2-8 7-13 10-21 10-9 0-14-7-22-7-3 0-5 1-7 2Z"/><path d="M3 31c9-4 13-9 21-9s13 7 22 6c3 0 5-1 7-2-8 7-13 10-21 10-9 0-14-7-22-7-3 0-5 1-7 2Z"/></svg>;
}

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, reloadProfile } = useUser();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [hash, setHash] = useState("");
  const logoClicks = useRef({ count: 0, lastClick: 0 });
  const bookingsHref = profile ? "/dashboard" : "/login?next=%2Fdashboard";

  useEffect(() => {
    const updateHash = () => setHash(window.location.hash);
    updateHash();
    window.addEventListener("hashchange", updateHash);
    return () => window.removeEventListener("hashchange", updateHash);
  }, []);

  async function logout() {
    setSigningOut(true);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Sign out failed");
      await reloadProfile();
      setMenuOpen(false);
      router.push("/");
    } catch {
      // Stay signed in; the button can be pressed again
    } finally {
      // The header stays mounted across pages, so always clear this; otherwise
      // the next sign-in shows a disabled "Signing out…" button.
      setSigningOut(false);
    }
  }

  function isActive(label, href) {
    if (href === "/") return pathname === "/" && !hash;
    if (label === "My Bookings") return pathname.startsWith("/dashboard");
    return href.startsWith("/#") && pathname === "/" && hash === href.slice(1);
  }

  function handleLogoClick(event) {
    const now = Date.now();
    const previous = logoClicks.current;
    logoClicks.current = { count: now - previous.lastClick <= 1800 ? previous.count + 1 : 1, lastClick: now };
    if (logoClicks.current.count >= 5) {
      event.preventDefault();
      logoClicks.current = { count: 0, lastClick: 0 };
      router.push("/admin/login");
    }
  }

  return <header className="sticky top-0 z-50 border-b border-white/10 bg-[#06251f] text-white shadow-sm">
    <div className="mx-auto flex h-[66px] max-w-[1440px] items-center justify-between gap-3 px-4 md:px-8">
      <Link href="/" onClick={handleLogoClick} className="flex min-w-0 items-center gap-2.5" aria-label="Staylane home"><BrandMark/><span className="font-serif text-[25px] font-medium tracking-tight text-white sm:text-[29px]">STAYLANE</span><span className="ml-1 hidden h-8 border-l border-[#d2b568]/70 sm:block"/><span className="hidden whitespace-nowrap text-[10px] font-medium uppercase tracking-[.14em] text-[#e0cf9e] lg:block">Your stay, beautifully planned.</span></Link>
      <nav aria-label="Main navigation" className="hidden items-center gap-5 xl:flex">{links.map(([label, href]) => { const target = label === "My Bookings" ? bookingsHref : href; const active = isActive(label, href); return <Link key={label} href={target} aria-current={active ? "page" : undefined} className={`relative whitespace-nowrap py-5 text-sm transition-colors hover:text-[#e4c878] ${active ? "text-white after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-[#d6b45e]" : "text-white/90"}`}>{label}</Link>; })}</nav>
      <div className="hidden items-center gap-2 sm:flex"><Link href={profile ? "/wishlist" : "/login"} aria-label="Saved stays" title="Saved stays" className="flex h-10 w-10 items-center justify-center rounded-full text-white transition hover:bg-white/10 hover:text-[#e4c878]"><span className="material-symbols-outlined">favorite</span></Link>{profile ? <><Link href="/profile" className="rounded-xl border border-white/45 px-4 py-2 text-sm hover:border-[#e4c878]">Profile</Link><button type="button" disabled={signingOut} onClick={logout} className="rounded-xl border border-white/45 px-4 py-2 text-sm hover:border-[#e4c878] disabled:opacity-60">{signingOut ? "Signing out…" : "Logout"}</button></> : <Link href="/login" className="rounded-xl bg-[#d6b45e] px-4 py-2 text-sm font-semibold text-[#06251f]">Login / Sign Up</Link>}</div>
      <button type="button" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} onClick={() => setMenuOpen((value) => !value)} className="flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/10 xl:hidden"><span className="material-symbols-outlined">{menuOpen ? "close" : "menu"}</span></button>
    </div>
    {menuOpen && <nav aria-label="Mobile navigation" className="border-t border-white/10 bg-[#06251f] px-5 py-3 xl:hidden">{links.map(([label, href]) => { const target = label === "My Bookings" ? bookingsHref : href; const active = isActive(label, href); return <Link key={label} href={target} aria-current={active ? "page" : undefined} onClick={() => setMenuOpen(false)} className={`flex min-h-12 items-center border-b border-white/10 text-sm font-medium last:border-0 ${active ? "text-[#e4c878]" : "text-white"}`}>{label}</Link>; })}<Link href={profile ? "/profile" : "/login"} onClick={() => setMenuOpen(false)} className="flex min-h-12 items-center border-b border-white/10 text-sm font-medium text-white">{profile ? "Profile" : "Login / Sign Up"}</Link><Link href={profile ? "/wishlist" : "/login"} onClick={() => setMenuOpen(false)} className="flex min-h-12 items-center border-b border-white/10 text-sm font-medium text-white">Saved stays</Link>{profile && <button type="button" disabled={signingOut} onClick={logout} className="flex min-h-12 w-full items-center text-left text-sm font-medium text-white disabled:opacity-60">{signingOut ? "Signing out…" : "Logout"}</button>}</nav>}
  </header>;
}
