"use client";

import { useState } from "react";
import Link from "next/link";
import { displayINR } from "@/lib/utils/currency";

export default function BookingsTab({ bookings = [], onDownloadInvoice }) {
  const [activeTab, setActiveTab] = useState("upcoming");

  const filtered = bookings.filter((b) => b.status === activeTab);

  return (
    <div className="bg-surface-card rounded-3xl p-6 md:p-8 shadow-sm border border-border-muted/60 flex flex-col gap-6">
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border-muted/50">
        <div>
          <h3 className="font-serif text-xl font-semibold text-on-surface">Bookings & Travel Journal</h3>
          <p className="text-xs text-text-secondary mt-0.5">
            Verified check-in codes, host contact details, and tax invoices.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="inline-flex bg-surface-sand p-1 rounded-2xl border border-border-muted/40 shrink-0">
          {[
            { key: "upcoming", label: "Upcoming Stays" },
            { key: "completed", label: "Completed" },
            { key: "cancelled", label: "Cancelled" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === tab.key
                  ? "bg-surface-card text-on-surface shadow-sm font-bold"
                  : "text-text-secondary hover:text-on-surface"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bookings List or Empty State */}
      {filtered.length === 0 ? (
        <div className="p-12 text-center bg-surface-sand/40 rounded-3xl border border-dashed border-border-muted flex flex-col items-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-surface-card flex items-center justify-center text-primary shadow-sm">
            <span className="material-symbols-outlined text-[28px]">luggage</span>
          </div>
          <h4 className="font-serif text-lg font-semibold text-on-surface">
            {activeTab === "upcoming"
              ? "No upcoming trips booked"
              : activeTab === "completed"
              ? "No completed trips yet"
              : "No cancelled trips"}
          </h4>
          <p className="text-xs text-text-secondary max-w-sm leading-relaxed">
            {activeTab === "upcoming"
              ? "Ready for a quiet sanctuary? Use your welcome perk STAYLANE10 for 10% off your first stay across Udaipur, Goa, or international boutique stays."
              : "Your travel milestones, journal reviews, and stay receipts will be compiled here."}
          </p>
          <Link
            href="/hotels"
            className="mt-2 px-5 py-2.5 bg-primary hover:bg-primary-hover active:scale-[0.98] text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
          >
            Explore Curated Stays
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((booking) => (
            <div
              key={booking.id}
              className="bg-surface-sand/40 hover:bg-surface-sand/70 rounded-2xl p-4 sm:p-5 border border-border-muted/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-colors"
            >
              {/* Hotel Image & Info */}
              <div className="flex items-center gap-4 min-w-0">
                <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden shrink-0 bg-surface-sand shadow-inner">
                  <img
                    src={booking.image}
                    alt={booking.hotelName}
                    className="w-full h-full object-cover"
                  />
                  {booking.status === "upcoming" && (
                    <span className="absolute bottom-1 right-1 w-3 h-3 rounded-full bg-secondary border-2 border-white"></span>
                  )}
                </div>

                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        booking.status === "upcoming"
                          ? "bg-badge-green-subtle text-secondary"
                          : booking.status === "completed"
                          ? "bg-surface-sand text-text-secondary"
                          : "bg-red-50 text-red-600"
                      }`}
                    >
                      {booking.statusLabel}
                    </span>
                    <span className="text-[11px] text-text-secondary">Ref: {booking.id}</span>
                  </div>

                  <h4 className="font-serif text-base sm:text-lg font-semibold text-on-surface truncate">
                    {booking.hotelName}
                  </h4>

                  <p className="text-xs text-text-secondary mt-0.5">{booking.suite}</p>

                  <div className="flex items-center gap-3 text-xs text-text-secondary mt-2">
                    <span className="flex items-center gap-1 font-medium text-on-surface">
                      <span className="material-symbols-outlined text-[15px] text-primary">calendar_today</span>
                      <span>
                        {booking.checkIn} – {booking.checkOut} ({booking.nights} nights)
                      </span>
                    </span>
                    <span>·</span>
                    <span>{booking.guests}</span>
                  </div>
                </div>
              </div>

              {/* Price & Actions */}
              <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-3 pt-3 sm:pt-0 border-t sm:border-t-0 border-border-muted/50 shrink-0">
                <div className="text-left sm:text-right">
                  <span className="font-serif text-lg font-bold text-on-surface">
                    {displayINR(booking.amountPaid, "INR")}
                  </span>
                  <span className="text-[10px] text-text-secondary block">Total (taxes included)</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (onDownloadInvoice) onDownloadInvoice(booking.id);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-surface-card hover:bg-surface-sand border border-border-muted/60 text-xs font-semibold text-on-surface flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[15px]">receipt_long</span>
                    <span>GST Tax Invoice</span>
                  </button>

                  <Link
                    href={`/hotels/fateh-garh-palace`}
                    className="px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover active:scale-95 text-white text-xs font-semibold transition-all"
                  >
                    View Stay
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

