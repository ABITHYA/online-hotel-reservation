"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

const navigation = [
  { href: "/admin/dashboard", label: "Overview", icon: "space_dashboard" },
  { href: "/admin/bookings", label: "Bookings", icon: "luggage" },
  { href: "/admin/hotels", label: "Hotels", icon: "hotel" },
  { href: "/admin/users", label: "Users", icon: "group" },
  { href: "/admin/reports", label: "Reports", icon: "monitoring" },
];

export default function AdminShell({ children, email }) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const logout = async () => {
    setLoggingOut(true);
    setLogoutError("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Could not sign out. Try again.");
      router.replace("/");
      router.refresh();
    } catch (error) {
      setLogoutError(error.message || "Could not sign out.");
    } finally {
      setLoggingOut(false);
    }
  };

  return <div data-admin-shell className="-mt-16 -mb-20 min-h-screen bg-[#f4f2ee] text-[#24221f] md:-mb-8">
    <header className="sticky top-0 z-30 border-b border-[#e3ded6] bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between px-4 md:px-8">
        <Link href="/admin/login" aria-label="Staylane admin sign in" className="group flex items-center gap-3 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#9f3c16]"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#9f3c16] font-serif text-lg font-bold text-white transition-transform group-hover:-translate-y-0.5">S</span><div><p className="font-serif text-lg font-semibold">Staylane <span className="font-sans text-xs font-semibold text-[#8c7664]">ADMIN</span></p><p className="hidden text-xs text-[#6f6962] sm:block">Operations dashboard</p></div></Link>
        <div className="flex items-center gap-3"><span className="hidden max-w-56 truncate text-xs text-[#6f6962] sm:block">{email}</span><Link href="/profile" className="rounded-lg border border-[#e3ded6] px-3 py-2 text-xs font-semibold hover:bg-[#f4f2ee]">Profile</Link><button onClick={logout} disabled={loggingOut} className="rounded-lg bg-[#282522] px-3 py-2 text-xs font-semibold text-white disabled:opacity-60">{loggingOut ? "Signing out…" : "Sign out"}</button></div>
      </div>
      {logoutError && <p role="alert" className="px-4 pb-2 text-right text-xs text-red-700">{logoutError}</p>}
    </header>
    <div className="mx-auto grid max-w-[1600px] md:grid-cols-[230px_minmax(0,1fr)]">
      <aside className="border-b border-[#e3ded6] bg-white p-3 md:min-h-[calc(100vh-4rem)] md:border-b-0 md:border-r md:p-5">
        <nav aria-label="Admin navigation" className="flex gap-2 overflow-x-auto md:flex-col">
          {navigation.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${active ? "bg-[#fbf0eb] text-[#9f3c16]" : "text-[#625d57] hover:bg-[#f5f2ee]"}`}><span aria-hidden="true" className="material-symbols-outlined text-xl">{item.icon}</span>{item.label}</Link>;
          })}
        </nav>
        <div className="mt-8 hidden rounded-2xl bg-[#f6f3ef] p-4 text-xs leading-5 text-[#6f6962] md:block"><p className="font-semibold text-[#393530]">Access protected</p><p className="mt-1">Admin tools are available only to accounts with the server verified admin role.</p></div>
      </aside>
      <main className="min-w-0 px-4 py-6 md:px-8 md:py-8">{children}</main>
    </div>
  </div>;
}
