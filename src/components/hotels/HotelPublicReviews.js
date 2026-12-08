"use client";

import { useEffect, useState } from "react";

export default function HotelPublicReviews({ supplierHotelId }) {
  const [state, setState] = useState("loading");
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setState("loading");
      setError("");
      try {
        const response = await fetch(`/api/reviews?hotel_id=${encodeURIComponent(supplierHotelId)}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        const payload = await response.json().catch(() => null);
        if (!response.ok || payload?.success !== true) {
          throw new Error(payload?.error?.message || "Could not load hotel reviews.");
        }
        setReviews(Array.isArray(payload.data?.reviews) ? payload.data.reviews : []);
        setState("ready");
      } catch (cause) {
        if (controller.signal.aborted) return;
        setError(cause.message || "Could not load hotel reviews.");
        setState("error");
      }
    }
    if (supplierHotelId) load();
    return () => controller.abort();
  }, [supplierHotelId]);

  return (
    <section aria-labelledby="hotel-customer-reviews" className="mt-8 rounded-2xl border border-border-muted/60 bg-surface-card p-5 shadow-sm sm:p-7">
      <h2 id="hotel-customer-reviews" className="font-serif text-xl font-semibold text-on-surface">Guest reviews</h2>
      {state === "loading" && <p role="status" className="mt-4 text-sm text-text-secondary">Loading published reviews…</p>}
      {state === "error" && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
      {state === "ready" && reviews.length === 0 && <p className="mt-4 text-sm text-text-secondary">No published reviews yet.</p>}
      {state === "ready" && reviews.length > 0 && <div className="mt-3 divide-y divide-border-muted/50">{reviews.map((review) => (
        <article key={review.id} className="py-4 first:pt-2 last:pb-0">
          <p className="text-amber-500" aria-label={`${review.rating} out of 5 stars`}>{"★".repeat(review.rating)}<span className="text-border-muted">{"☆".repeat(5 - review.rating)}</span></p>
          <h3 className="mt-1 font-semibold text-on-surface">{review.title}</h3>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-text-secondary">{review.body}</p>
          {review.createdAt && <p className="mt-2 text-xs text-text-secondary">{new Date(review.createdAt).toLocaleDateString("en-IN")}</p>}
        </article>
      ))}</div>}
    </section>
  );
}
