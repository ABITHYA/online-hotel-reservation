"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function BottomNav() {
  const pathname = usePathname();
  const items = [["Explore", "/", "explore"], ["Stays", "/hotels", "search"], ["Account", "/profile", "person"]];
  return <nav aria-label="Mobile navigation" className="fixed inset-x-0 bottom-0 z-40 border-t border-border-muted bg-white/95 backdrop-blur-xl md:hidden">
    <div className="mx-auto flex h-16 max-w-lg items-center justify-around px-2">{items.map(([label, href, icon]) => { const active = href === "/" ? pathname === "/" : pathname.startsWith(href); return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`flex min-h-12 flex-1 flex-col items-center justify-center gap-1 text-xs ${active ? "font-semibold text-primary" : "text-text-secondary"}`}><span className="material-symbols-outlined text-[21px]">{icon}</span>{label}</Link>; })}</div>
  </nav>;
}
