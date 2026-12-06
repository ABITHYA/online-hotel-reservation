"use client";

import Link from "next/link";
import HeroSearch from "@/components/home/HeroSearch";
import Footer from "@/components/layout/Footer";
import { useUser } from "@/context/UserContext";

export default function Home() {
  const { user, profile, authStatus } = useUser();
  const displayName = profile?.full_name?.trim() || user?.email || "";
  const initials = displayName.split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "U";

  return (
    <div className="flex flex-col w-full">
      {authStatus === "authenticated" && (
        <section className="border-b border-border-muted/50 bg-surface-sand/80 px-4 py-3 md:px-8">
          <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 text-xs sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary font-serif text-xs font-bold text-white">
                {initials}
              </div>
              <p className="text-on-surface">Welcome back{displayName ? <>, <strong className="font-semibold">{displayName}</strong></> : ""}</p>
            </div>
            <Link href="/profile" className="font-semibold text-primary hover:underline">Manage Profile &amp; Preferences →</Link>
          </div>
        </section>
      )}

      {/* Editorial Hero & Search Module */}
      <section className="px-4 md:px-8 pt-6 pb-10 max-w-7xl mx-auto w-full flex flex-col gap-6">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-badge-green-subtle text-secondary text-xs font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-secondary"></span>
            Heritage & Sanctuary Issue · Indian & International Stays
          </span>
          <span className="text-xs text-text-secondary tracking-wider uppercase font-semibold">
            Curated by Staylane
          </span>
        </div>

        <div className="flex flex-col gap-3 max-w-3xl">
          <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl lg:text-6xl text-on-surface leading-[1.15] tracking-tight font-semibold">
            Stays with character, booked without the friction.
          </h1>
          <p className="text-base sm:text-lg text-text-secondary leading-relaxed">
            Curated heritage palaces in Rajasthan, ocean cliff sanctuaries in Goa, and bespoke international retreats with transparent upfront pricing in Indian Rupees (₹).
          </p>
        </div>

        {/* Hero Search Box */}
        <HeroSearch />
      </section>

      {/* Editorial pathways without suggesting static inventory or rates */}
      <section className="py-8 bg-surface-sand/40 border-y border-border-muted/50">
        <div className="max-w-7xl mx-auto px-4 md:px-8 flex flex-col gap-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <span className="text-xs text-primary uppercase tracking-wider font-semibold">Find your kind of stay</span>
              <h2 className="font-serif text-2xl md:text-3xl font-semibold text-on-surface">Start with the feeling, then explore live availability</h2>
              <p className="text-sm text-text-secondary mt-1">Search results, room options and prices come from current supplier inventory for your dates.</p>
            </div>
            <a href="#stay-search" className="hidden text-xs md:text-sm font-semibold text-primary hover:underline sm:flex items-center gap-1">
              <span>Start a search</span><span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </a>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: "castle", title: "Heritage & character", text: "Look for distinctive architecture and a sense of place in live search results." },
              { icon: "water_lux", title: "A slower escape", text: "Explore available stays for the dates and destination you choose." },
              { icon: "location_city", title: "A city of your own", text: "Compare real properties, room terms and supplier rates before you book." },
            ].map((item) => (
              <a key={item.title} href="#stay-search" className="group flex min-h-48 flex-col justify-between rounded-2xl border border-border-muted/50 bg-surface-card p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                <span className="material-symbols-outlined flex h-11 w-11 items-center justify-center rounded-full bg-primary-subtle text-[23px] text-primary" aria-hidden="true">{item.icon}</span>
                <div className="mt-5">
                  <h3 className="font-serif text-lg font-semibold text-on-surface transition-colors group-hover:text-primary">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-text-secondary">{item.text}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary">Search live stays <span className="material-symbols-outlined text-base" aria-hidden="true">arrow_forward</span></span>
              </a>
            ))}
          </div>
        </div>
      </section>
      {/* The Staylane Standard Strip */}
      <section className="px-4 md:px-8 py-14 max-w-7xl mx-auto w-full flex flex-col gap-8">
        <div className="flex flex-col gap-1 max-w-xl">
          <span className="text-xs text-text-secondary uppercase tracking-wider font-semibold">
            The Staylane Standard
          </span>
          <h2 className="font-serif text-2xl md:text-3xl font-semibold text-on-surface">
            Travel details you can check before booking
          </h2>
          <p className="text-sm text-text-secondary">
            Compare live supplier information, review the selected room terms and complete payment through the secured booking flow.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-surface-sand/80 rounded-2xl p-6 flex flex-col gap-4 border border-border-muted/40">
            <div className="w-12 h-12 rounded-full bg-surface-card flex items-center justify-center text-primary shadow-sm shrink-0">
              <span className="material-symbols-outlined text-[24px]">payments</span>
            </div>
            <div className="flex flex-col gap-1.5">
              <h3 className="font-serif text-lg font-semibold text-on-surface">
                Review the full rate
              </h3>
              <p className="text-xs text-text-secondary leading-relaxed">
                Rate totals, currency and any supplied tax details are shown from the selected offer. Check the cancellation and payment terms before continuing.
              </p>
            </div>
          </div>

          <div className="bg-surface-sand/80 rounded-2xl p-6 flex flex-col gap-4 border border-border-muted/40">
            <div className="w-12 h-12 rounded-full bg-surface-card flex items-center justify-center text-secondary shadow-sm shrink-0">
              <span className="material-symbols-outlined text-[24px]">chair</span>
            </div>
            <div className="flex flex-col gap-1.5">
              <h3 className="font-serif text-lg font-semibold text-on-surface">
                Choose from live inventory
              </h3>
              <p className="text-xs text-text-secondary leading-relaxed">
                Hotel details and availability are loaded from the supplier for your destination and travel dates.
              </p>
            </div>
          </div>

          <div className="bg-surface-sand/80 rounded-2xl p-6 flex flex-col gap-4 border border-border-muted/40">
            <div className="w-12 h-12 rounded-full bg-surface-card flex items-center justify-center text-tertiary shadow-sm shrink-0">
              <span className="material-symbols-outlined text-[24px]">support_agent</span>
            </div>
            <div className="flex flex-col gap-1.5">
              <h3 className="font-serif text-lg font-semibold text-on-surface">
                Protected booking flow
              </h3>
              <p className="text-xs text-text-secondary leading-relaxed">
                Payment is verified by the server before a supplier booking is attempted. Uncertain supplier outcomes are held for review.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </div>
  );
}
