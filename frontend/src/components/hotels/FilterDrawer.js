"use client";

import { useState } from "react";
import { displayINR } from "@/lib/utils/currency";

export default function FilterDrawer({ isOpen, onClose, onApply }) {
  const [priceRange, setPriceRange] = useState(250);
  const [selectedRating, setSelectedRating] = useState("4★ +");
  const [amenities, setAmenities] = useState({
    ac: true,
    courtyard: true,
    wifi: true,
    terrace: false,
    pool: true,
  });

  if (!isOpen) return null;

  const toggleAmenity = (key) => {
    setAmenities((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleReset = () => {
    setPriceRange(450);
    setSelectedRating("Any");
    setAmenities({
      ac: false,
      courtyard: false,
      wifi: true,
      terrace: false,
      pool: false,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center md:justify-center bg-black/40 backdrop-blur-sm transition-opacity">
      <div
        className="w-full md:max-w-lg max-h-[90vh] bg-surface-card rounded-t-3xl md:rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header / Drag Handle */}
        <div className="p-4 md:p-6 border-b border-border-muted/50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[22px]">tune</span>
            <h3 className="font-serif text-xl font-semibold text-on-surface">Filters & Preferences</h3>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="w-8 h-8 rounded-full flex items-center justify-center text-text-secondary hover:text-on-surface hover:bg-surface-sand transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto p-4 md:p-6 space-y-6 flex-1">
          {/* Price Range Slider */}
          <div className="space-y-3">
            <div className="flex justify-between items-baseline">
              <span className="text-sm font-semibold text-on-surface">Nightly Rate Cap</span>
              <span className="text-sm font-bold text-primary">{displayINR(priceRange)} / night</span>
            </div>
            <input
              type="range"
              min="50"
              max="500"
              step="10"
              value={priceRange}
              onChange={(e) => setPriceRange(Number(e.target.value))}
              className="w-full accent-primary h-2 bg-surface-sand rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-xs text-text-secondary">
              <span>{displayINR(50)} min</span>
              <span>{displayINR(500)}+ max</span>
            </div>
          </div>

          {/* Guest Rating Pills */}
          <div className="space-y-2">
            <span className="text-sm font-semibold text-on-surface block">Guest Rating</span>
            <div className="grid grid-cols-4 gap-2">
              {["Any", "3★ +", "4★ +", "5★ only"].map((rating) => (
                <button
                  key={rating}
                  type="button"
                  onClick={() => setSelectedRating(rating)}
                  className={`py-2 rounded-xl text-xs font-semibold text-center transition-all cursor-pointer ${
                    selectedRating === rating
                      ? "bg-primary text-white shadow-sm"
                      : "bg-surface-sand text-on-surface hover:bg-surface-container"
                  }`}
                >
                  {rating}
                </button>
              ))}
            </div>
          </div>

          {/* Amenities */}
          <div className="space-y-3">
            <span className="text-sm font-semibold text-on-surface block">Stays & Character Comforts</span>
            <div className="space-y-2">
              <label className="flex items-center justify-between p-3 rounded-xl bg-surface-sand/60 hover:bg-surface-sand cursor-pointer transition-colors">
                <span className="text-sm text-on-surface">Air conditioning</span>
                <input
                  type="checkbox"
                  checked={amenities.ac}
                  onChange={() => toggleAmenity("ac")}
                  className="w-5 h-5 accent-primary rounded cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl bg-surface-sand/60 hover:bg-surface-sand cursor-pointer transition-colors">
                <span className="text-sm text-on-surface">Courtyard garden</span>
                <input
                  type="checkbox"
                  checked={amenities.courtyard}
                  onChange={() => toggleAmenity("courtyard")}
                  className="w-5 h-5 accent-primary rounded cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl bg-surface-sand/60 hover:bg-surface-sand cursor-pointer transition-colors">
                <span className="text-sm text-on-surface">High-speed fiber WiFi</span>
                <input
                  type="checkbox"
                  checked={amenities.wifi}
                  onChange={() => toggleAmenity("wifi")}
                  className="w-5 h-5 accent-primary rounded cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl bg-surface-sand/60 hover:bg-surface-sand cursor-pointer transition-colors">
                <span className="text-sm text-on-surface">Rooftop plunge pool / terrace</span>
                <input
                  type="checkbox"
                  checked={amenities.pool}
                  onChange={() => toggleAmenity("pool")}
                  className="w-5 h-5 accent-primary rounded cursor-pointer"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 md:p-6 bg-surface-card border-t border-border-muted/50 flex items-center gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="px-5 py-3 rounded-xl bg-surface-sand text-on-surface font-semibold text-sm hover:bg-surface-container transition-colors cursor-pointer"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={() => {
              if (onApply) onApply({ priceRange, selectedRating, amenities });
              onClose();
            }}
            className="flex-1 py-3 rounded-xl bg-primary text-white font-semibold text-sm text-center shadow-md hover:bg-primary-hover active:scale-[0.99] transition-all cursor-pointer"
          >
            Show Stays
          </button>
        </div>
      </div>
    </div>
  );
}

