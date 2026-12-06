"use client";

import { useState } from "react";

export default function FilterDrawer({ isOpen, onClose, onApply, initialFilters = {} }) {
  const [filters, setFilters] = useState(initialFilters);
  if (!isOpen) return null;
  const update = (key, value) => setFilters((current) => ({ ...current, [key]: value }));
  const reset = () => setFilters({});
  return <div className="fixed inset-0 z-50 flex items-end md:items-center md:justify-center bg-black/40" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section role="dialog" aria-modal="true" aria-labelledby="filter-title" className="w-full md:max-w-lg max-h-[90vh] bg-surface-card rounded-t-3xl md:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
      <header className="p-5 border-b border-border-muted/50 flex justify-between items-center"><h2 id="filter-title" className="font-serif text-xl font-semibold">Filters</h2><button type="button" onClick={onClose} aria-label="Close filters" className="p-2">✕</button></header>
      <div className="overflow-y-auto p-5 space-y-5">
        <div className="space-y-3"><span className="block text-sm font-semibold">Total price range (₹)</span><div className="grid grid-cols-2 gap-3"><label className="text-xs text-text-secondary">Minimum<input type="number" min="0" max="200000" step="1000" value={filters.minPrice ?? ""} onChange={(e)=>update("minPrice",e.target.value===""?undefined:Math.min(200000,Number(e.target.value)))} placeholder="No minimum" className="block w-full mt-1 p-3 rounded-xl bg-surface-sand text-sm text-on-surface"/></label><label className="text-xs text-text-secondary">Maximum<input type="number" min={filters.minPrice ?? 0} max="200000" step="1000" value={filters.maxPrice ?? ""} onChange={(e)=>update("maxPrice",e.target.value===""?undefined:Math.min(200000,Number(e.target.value)))} placeholder="No maximum" className="block w-full mt-1 p-3 rounded-xl bg-surface-sand text-sm text-on-surface"/></label></div><p className="text-xs text-text-secondary">Applied to the displayed total for your stay.</p></div>
        <label className="block text-sm font-semibold">Minimum stars<select value={filters.minStars ?? ""} onChange={(e)=>update("minStars",e.target.value ? Number(e.target.value) : undefined)} className="block w-full mt-2 p-3 rounded-xl bg-surface-sand"><option value="">Any rating</option>{[3,4,5].map((n)=><option key={n} value={n}>{n} stars and above</option>)}</select></label>
        <label className="block text-sm font-semibold">Guest rating<select value={filters.minRating ?? ""} onChange={(e)=>update("minRating",e.target.value ? Number(e.target.value) : undefined)} className="block w-full mt-2 p-3 rounded-xl bg-surface-sand"><option value="">Any guest rating</option><option value="7">7+ · Good</option><option value="8">8+ · Very good</option><option value="9">9+ · Exceptional</option></select></label>
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={Boolean(filters.refundableOnly)} onChange={(e)=>update("refundableOnly",e.target.checked || undefined)} className="w-5 h-5 accent-primary"/>Free cancellation options</label>
      </div>
      <footer className="p-4 border-t border-border-muted/50 flex gap-3"><button type="button" onClick={reset} className="px-5 py-3 rounded-xl bg-surface-sand font-semibold">Clear all</button><button type="button" onClick={()=>{const applied={...filters};if(applied.minPrice!==undefined&&applied.maxPrice!==undefined&&applied.minPrice>applied.maxPrice)applied.maxPrice=applied.minPrice;onApply?.(applied);onClose();}} className="flex-1 py-3 rounded-xl bg-primary text-white font-semibold">Show stays</button></footer>
    </section>
  </div>;
}
