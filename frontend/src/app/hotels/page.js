"use client";

import { useState } from "react";
import Link from "next/link";
import HotelCard from "@/components/hotels/HotelCard";
import FilterDrawer from "@/components/hotels/FilterDrawer";
import Footer from "@/components/layout/Footer";
import { HOTELS } from "@/lib/data/hotels";

export default function HotelsSearchPage() {
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [activeQuickFilter, setActiveQuickFilter] = useState("Under ₹20,000");
  const [isMapView, setIsMapView] = useState(false);
  const [sortBy, setSortBy] = useState("Curated match");

  const quickFilters = ["Under ₹20,000", "Top Rated 9+", "Free breakfast", "Pool", "Superhost"];

  return (
    <div className="flex flex-col w-full min-h-screen">
      {/* Sticky Search Summary Bar */}
      <div className="sticky top-16 z-30 bg-surface-base/95 backdrop-blur-md border-b border-border-muted/50 px-4 md:px-8 py-3">
        <div className="max-w-7xl mx-auto flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Search Pill */}
            <div className="flex items-center justify-between bg-surface-card rounded-2xl p-2.5 sm:px-4 shadow-sm border border-border-muted/60 flex-1 max-w-2xl">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-full bg-primary-subtle text-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[18px]">travel_explore</span>
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-xs text-on-surface truncate">Oaxaca Centro</p>
                  <p className="text-[11px] text-text-secondary truncate">Oct 14–19 (5n) · 2 guests</p>
                </div>
              </div>

              <Link
                href="/"
                aria-label="Modify search dates and guests"
                className="w-8 h-8 rounded-full bg-surface-sand text-on-surface flex items-center justify-center shrink-0 hover:bg-surface-oyster active:scale-95 transition-all"
              >
                <span className="material-symbols-outlined text-[16px]">edit</span>
              </Link>
            </div>

            {/* Filter & Map buttons on Desktop */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setIsFilterOpen(true)}
                className="flex items-center gap-1.5 bg-surface-card px-3.5 py-2 rounded-xl text-on-surface shadow-sm border border-border-muted/60 hover:bg-surface-sand transition-all cursor-pointer"
                type="button"
              >
                <span className="material-symbols-outlined text-[18px] text-primary">tune</span>
                <span className="text-xs font-semibold">Filter</span>
                <span className="w-4 h-4 rounded-full bg-primary text-white text-[10px] flex items-center justify-center leading-none">
                  3
                </span>
              </button>

              <button
                onClick={() => setIsMapView(!isMapView)}
                aria-label="Toggle map view"
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl shadow-sm border border-border-muted/60 transition-all cursor-pointer ${
                  isMapView
                    ? "bg-primary text-white"
                    : "bg-surface-card text-on-surface hover:text-primary hover:bg-surface-sand"
                }`}
                type="button"
              >
                <span className="material-symbols-outlined text-[18px]">map</span>
                <span className="text-xs font-semibold hidden sm:inline">
                  {isMapView ? "List View" : "Map View"}
                </span>
              </button>
            </div>
          </div>

          {/* Quick Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
            {quickFilters.map((pill) => {
              const active = activeQuickFilter === pill;
              return (
                <button
                  key={pill}
                  type="button"
                  onClick={() => setActiveQuickFilter(active ? null : pill)}
                  className={`whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs font-medium shrink-0 flex items-center gap-1 transition-all cursor-pointer ${
                    active
                      ? "bg-on-surface text-white shadow-sm"
                      : "bg-surface-card text-on-surface border border-border-muted/50 hover:bg-surface-sand"
                  }`}
                >
                  <span>{pill}</span>
                  {active && <span className="material-symbols-outlined text-[14px]">check</span>}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-6 w-full flex flex-col gap-6">
        {/* Meta Header & Upfront Transparency Banner */}
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between">
            <h1 className="font-serif text-2xl md:text-3xl font-semibold text-on-surface">
              28 boutique stays
            </h1>
            <span className="text-xs text-primary tracking-widest uppercase font-bold">
              Oaxaca Centro
            </span>
          </div>

          <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-surface-sand/80 text-text-secondary border border-border-muted/50">
            <span className="material-symbols-outlined text-primary text-[18px] shrink-0">verified</span>
            <p className="text-xs text-on-surface leading-tight">
              All rates display upfront pricing with local VAT and municipal lodging tax included.
            </p>
          </div>
        </div>

        {/* View: Map View Placeholder OR Hotel Listings */}
        {isMapView ? (
          <div className="w-full h-96 bg-surface-sand rounded-3xl border border-border-muted/60 flex flex-col items-center justify-center p-6 text-center">
            <span className="material-symbols-outlined text-4xl text-primary mb-2">map</span>
            <h3 className="font-serif text-lg font-semibold text-on-surface">Interactive Oaxaca Map</h3>
            <p className="text-xs text-text-secondary max-w-md mt-1">
              Explore 28 curated stays plotted across Oaxaca Centro, Santo Domingo, and San Pablo.
            </p>
            <button
              onClick={() => setIsMapView(false)}
              className="mt-4 px-4 py-2 bg-primary text-white text-xs font-semibold rounded-xl"
            >
              Return to Stays List
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {HOTELS.map((hotel) => (
              <HotelCard key={hotel.id} hotel={hotel} />
            ))}

            {/* Skeleton Loading Preview Card matching Screen 1 */}
            <div className="bg-surface-card/60 rounded-2xl overflow-hidden shadow-sm border border-border-muted/40 p-5 flex flex-col gap-3 animate-pulse">
              <div className="w-full aspect-[4/3] bg-surface-sand rounded-xl"></div>
              <div className="flex justify-between items-center pt-1">
                <div className="h-3 w-1/3 bg-surface-sand rounded"></div>
                <div className="h-4 w-10 bg-surface-sand rounded"></div>
              </div>
              <div className="h-5 w-3/4 bg-surface-sand rounded"></div>
              <div className="h-3 w-1/2 bg-surface-sand rounded"></div>
              <div className="pt-2 flex justify-between items-end border-t border-border-muted/40">
                <div className="h-3 w-1/3 bg-surface-sand rounded"></div>
                <div className="h-6 w-20 bg-surface-sand rounded"></div>
              </div>
              <div className="pt-2 flex items-center justify-center gap-1.5 text-text-secondary font-medium text-xs">
                <span className="material-symbols-outlined text-[15px] animate-spin">refresh</span>
                <span>Curating additional stays...</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Filter Drawer / Modal */}
      <FilterDrawer
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        onApply={(filters) => console.log("Applied filters:", filters)}
      />

      <Footer />
    </div>
  );
}

