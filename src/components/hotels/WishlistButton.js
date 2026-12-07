"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function WishlistButton({ hotelId, className = "" }) {
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const [known, setKnown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/wishlists", { credentials: "same-origin", cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const payload = await response.json().catch(() => null);
        if (response.status === 401) return { signedOut: true };
        if (!response.ok || payload?.success !== true) throw new Error(payload?.error?.message || "Saved stays are unavailable.");
        return { ids: (payload.data?.wishlists || []).map((item) => item.supplierHotelId) };
      })
      .then((result) => {
        if (controller.signal.aborted) return;
        if (result.signedOut) { setKnown(true); return; }
        setSaved(result.ids.includes(hotelId));
        setKnown(true);
      })
      .catch((cause) => { if (!controller.signal.aborted) { setError(cause.message); setKnown(true); } });
    return () => controller.abort();
  }, [hotelId]);

  async function toggle(event) {
    event.preventDefault();
    event.stopPropagation();
    if (!known || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/wishlists", {
        method: saved ? "DELETE" : "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ supplierHotelId: hotelId }),
      });
      const payload = await response.json().catch(() => null);
      if (response.status === 401) { router.push("/login?next=%2Fwishlist"); return; }
      if (!response.ok || payload?.success !== true) throw new Error(payload?.error?.message || "Could not update your saved stays.");
      setSaved(!saved);
    } catch (cause) { setError(cause.message || "Could not update your saved stays."); }
    finally { setBusy(false); }
  }

  return <div className={className}>
    <button type="button" aria-label={saved ? "Remove from saved stays" : "Save this stay"} aria-pressed={saved} title={saved ? "Remove from saved stays" : "Save this stay"} disabled={!known || busy} onClick={toggle} className="flex h-10 w-10 items-center justify-center rounded-full border border-white/80 bg-black/35 text-white shadow-sm backdrop-blur transition hover:bg-black/60 disabled:opacity-60">
      <span className="material-symbols-outlined" style={{ fontVariationSettings: saved ? "'FILL' 1" : "'FILL' 0" }}>{busy ? "progress_activity" : "favorite"}</span>
    </button>
    {error && <span role="status" className="absolute right-0 top-12 z-20 max-w-56 rounded-lg bg-white px-3 py-2 text-xs text-red-700 shadow">{error}</span>}
  </div>;
}
