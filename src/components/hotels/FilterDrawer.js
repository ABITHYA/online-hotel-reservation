
"use client";

import { useState } from "react";

export default function FilterDrawer({ isOpen, onClose, onApply, initialFilters = {} }) {
  const [maxPrice, setMaxPrice] = useState(initialFilters.maxPrice ?? 10000);
  const [minRating, setMinRating] = useState(initialFilters.minRating ?? "Any");
  const [minStars, setMinStars] = useState(initialFilters.minStars ?? "Any");
  const [refundableOnly, setRefundableOnly] = useState(initialFilters.refundableOnly ?? false);

  if (!isOpen) return null;

  const handleReset = () => {
    setMaxPrice(10000);
    setMinRating("Any");
    setMinStars("Any");
    setRefundableOnly(false);
  };

  const handleApply = () => {
    const filters = {
      maxPrice,
      ...(minRating !== "Any" && {
        minRating: Number(minRating),
      }),
      ...(minStars !== "Any" && {
        minStars: Number(minStars),
      }),
      ...(refundableOnly && { refundableOnly: true }),
    };

    onApply?.(filters);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center md:justify-center bg-black/40 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full md:max-w-lg max-h-[90vh] bg-surface-card rounded-t-3xl md:rounded-3xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 md:p-6 border-b border-border-muted/50 flex items-center justify-between">
          <h3 className="font-serif text-xl font-semibold text-on-surface">
            Filters & Preferences
          </h3>

          <button
            onClick={onClose}
            type="button"
            className="w-8 h-8 rounded-full flex items-center justify-center text-text-secondary hover:bg-surface-sand"
            aria-label="Close filters"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Filter Options */}
        <div className="overflow-y-auto p-4 md:p-6 space-y-6 flex-1">

          {/* Maximum Price */}
          <div className="space-y-3">
            <div className="flex justify-between items-baseline">
              <span className="text-sm font-semibold text-on-surface">
                Maximum Price Per Night
              </span>
              <span className="text-sm font-bold text-primary">
                ₹{maxPrice.toLocaleString("en-IN")}
              </span>
            </div>

            <input
              type="range"
              min="1000"
              max="50000"
              step="500"
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-primary h-2 bg-surface-sand rounded-lg cursor-pointer"
            />

            <div className="flex justify-between text-xs text-text-secondary">
              <span>₹1,000</span>
              <span>₹50,000+</span>
            </div>
          </div>

          {/* Guest Rating */}
          <div className="space-y-2">
            <span className="text-sm font-semibold text-on-surface block">
              Minimum Guest Rating
            </span>

            <div className="grid grid-cols-4 gap-2">
              {["Any", "7", "8", "9"].map((rating) => (
                <button
                  key={rating}
                  type="button"
                  onClick={() => setMinRating(rating)}
                  className={`py-2 rounded-xl text-xs font-semibold ${
                    minRating === rating
                      ? "bg-primary text-white"
                      : "bg-surface-sand text-on-surface"
                  }`}
                >
                  {rating === "Any" ? "Any" : `${rating}+`}
                </button>
              ))}
            </div>
          </div>

          {/* Hotel Stars */}
          <div className="space-y-2">
            <span className="text-sm font-semibold text-on-surface block">
              Hotel Category
            </span>

            <div className="grid grid-cols-4 gap-2">
              {["Any", "3", "4", "5"].map((stars) => (
                <button
                  key={stars}
                  type="button"
                  onClick={() => setMinStars(stars)}
                  className={`py-2 rounded-xl text-xs font-semibold ${
                    minStars === stars
                      ? "bg-primary text-white"
                      : "bg-surface-sand text-on-surface"
                  }`}
                >
                  {stars === "Any" ? "Any" : `${stars} ★`}
                </button>
              ))}
            </div>
          </div>

          {/* Refundable */}
          <label className="flex items-center justify-between p-3 rounded-xl bg-surface-sand/60 cursor-pointer">
            <span className="text-sm text-on-surface">
              Refundable bookings only
            </span>

            <input
              type="checkbox"
              checked={refundableOnly}
              onChange={(e) => setRefundableOnly(e.target.checked)}
              className="w-5 h-5 accent-primary"
            />
          </label>
        </div>

        {/* Footer */}
        <div className="p-4 md:p-6 border-t border-border-muted/50 flex items-center gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="px-5 py-3 rounded-xl bg-surface-sand text-on-surface font-semibold text-sm"
          >
            Reset
          </button>

          <button
            type="button"
            onClick={handleApply}
            className="flex-1 py-3 rounded-xl bg-primary text-white font-semibold text-sm"
          >
            Show Stays
          </button>
        </div>
      </div>
    </div>
  );
}
