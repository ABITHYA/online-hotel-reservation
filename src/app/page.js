"use client";

import Link from "next/link";
import HeroSearch from "@/components/home/HeroSearch";
import Footer from "@/components/layout/Footer";
import { EDITORIAL_COLLECTIONS } from "@/lib/data/hotels";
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

      {/* Curated Editorial Collections */}
      <section className="py-8 bg-surface-sand/40 border-y border-border-muted/50">
        <div className="max-w-7xl mx-auto px-4 md:px-8 flex flex-col gap-6">
          <div className="flex items-end justify-between">
            <div>
              <span className="text-xs text-primary uppercase tracking-wider font-semibold">
                Volume IV
              </span>
              <h2 className="font-serif text-2xl md:text-3xl font-semibold text-on-surface">
                Curated collections
              </h2>
              <p className="text-sm text-text-secondary mt-1">
                Hand-picked royal forts, clifftop sanctuaries, and international ryokans
              </p>
            </div>
            <Link
              href="/hotels"
              className="text-xs md:text-sm font-semibold text-primary hover:underline flex items-center gap-1"
            >
              <span>See all (18)</span>
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </Link>
          </div>

          {/* Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {EDITORIAL_COLLECTIONS.map((col) => (
              <article
                key={col.id}
                className="bg-surface-card rounded-2xl overflow-hidden shadow-sm border border-border-muted/50 flex flex-col group hover:shadow-md transition-all duration-300"
              >
                <div className="relative w-full h-48 md:h-56 overflow-hidden bg-surface-sand">
                  <img
                    src={col.image}
                    alt={col.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute top-3 left-3 bg-surface-card/95 backdrop-blur-md px-3 py-1 rounded-full text-on-surface text-xs font-semibold shadow-sm">
                    {col.priceText}
                  </div>
                  <button
                    aria-label="Save to wishlist"
                    className="absolute top-3 right-3 w-8 h-8 rounded-full bg-surface-card/90 flex items-center justify-center text-on-surface shadow-sm hover:text-primary transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">favorite</span>
                  </button>
                </div>

                <div className="p-4 md:p-5 flex flex-col gap-2 flex-1 justify-between">
                  <div>
                    <div className="flex items-center gap-1.5 text-text-secondary text-xs font-semibold mb-1">
                      <span className="material-symbols-outlined text-[15px] text-primary">{col.icon}</span>
                      <span>{col.regions}</span>
                    </div>
                    <h3 className="font-serif text-lg font-semibold text-on-surface leading-snug group-hover:text-primary transition-colors">
                      {col.title}
                    </h3>
                    <p className="text-xs text-text-secondary mt-1 line-clamp-2 leading-relaxed">
                      {col.tagline}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-border-muted/40 flex items-center justify-between text-xs text-text-secondary">
                    <span>{col.curatedCount}</span>
                    <span className="text-secondary font-bold">{col.rating}</span>
                  </div>
                </div>
              </article>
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
            Honest hospitality, no asterisks
          </h2>
          <p className="text-sm text-text-secondary">
            Built for travelers tired of hidden convenience fees and sterile corporate hotel rooms.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-surface-sand/80 rounded-2xl p-6 flex flex-col gap-4 border border-border-muted/40">
            <div className="w-12 h-12 rounded-full bg-surface-card flex items-center justify-center text-primary shadow-sm shrink-0">
              <span className="material-symbols-outlined text-[24px]">payments</span>
            </div>
            <div className="flex flex-col gap-1.5">
              <h3 className="font-serif text-lg font-semibold text-on-surface">
                No hidden charges at reception
              </h3>
              <p className="text-xs text-text-secondary leading-relaxed">
                The nightly tariff you see in Indian Rupees (₹) includes GST, municipal tourist tax, and cleaning fees upfront.
              </p>
            </div>
          </div>

          <div className="bg-surface-sand/80 rounded-2xl p-6 flex flex-col gap-4 border border-border-muted/40">
            <div className="w-12 h-12 rounded-full bg-surface-card flex items-center justify-center text-secondary shadow-sm shrink-0">
              <span className="material-symbols-outlined text-[24px]">chair</span>
            </div>
            <div className="flex flex-col gap-1.5">
              <h3 className="font-serif text-lg font-semibold text-on-surface">
                Vetted for heritage character
              </h3>
              <p className="text-xs text-text-secondary leading-relaxed">
                Every property is personally inspected for natural daylight, acoustic quietness, heritage craftsmanship, and organic dining.
              </p>
            </div>
          </div>

          <div className="bg-surface-sand/80 rounded-2xl p-6 flex flex-col gap-4 border border-border-muted/40">
            <div className="w-12 h-12 rounded-full bg-surface-card flex items-center justify-center text-tertiary shadow-sm shrink-0">
              <span className="material-symbols-outlined text-[24px]">support_agent</span>
            </div>
            <div className="flex flex-col gap-1.5">
              <h3 className="font-serif text-lg font-semibold text-on-surface">
                Human support in under 3 mins
              </h3>
              <p className="text-xs text-text-secondary leading-relaxed">
                Real concierges in Jaipur, Goa, Tokyo, and Lisbon reachable directly via WhatsApp. Zero algorithmic auto-replies.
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
