"use client";

import { useCallback, useEffect, useState } from "react";

async function fetchPendingReviews() {
  const response = await fetch("/api/admin/reviews", {
    credentials: "same-origin",
    cache: "no-store",
  });
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("Could not read moderation results.");
  }
  if (!response.ok || payload?.success !== true) {
    throw new Error(payload?.error?.message || "Could not load reviews.");
  }
  return Array.isArray(payload.data?.reviews) ? payload.data.reviews : [];
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [status, setStatus] = useState("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const load = useCallback(() => fetchPendingReviews(), []);

  useEffect(() => {
    let isCurrent = true;
    load()
      .then((items) => {
        if (!isCurrent) return;
        setReviews(items);
        setStatus("ready");
      })
      .catch((error) => {
        if (!isCurrent) return;
        setErrorMessage(error.message);
        setStatus("error");
      });
    return () => { isCurrent = false; };
  }, [load]);

  async function retry() {
    setStatus("loading");
    setErrorMessage("");
    try {
      const items = await load();
      setReviews(items);
      setStatus("ready");
    } catch (error) {
      setErrorMessage(error.message);
      setStatus("error");
    }
  }

  async function moderate(reviewId, nextStatus) {
    setUpdatingId(reviewId);
    setErrorMessage("");
    try {
      const response = await fetch("/api/admin/reviews", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ review_id: reviewId, status: nextStatus }),
      });
      let payload;
      try {
        payload = await response.json();
      } catch {
        throw new Error("Could not read moderation results.");
      }
      if (!response.ok || payload?.success !== true) {
        throw new Error(payload?.error?.message || "Could not moderate review.");
      }
      const remaining = reviews.filter((review) => review.id !== reviewId);
      setReviews(remaining);
      setStatus("ready");
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-8 sm:px-6 md:py-12">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Administration</p>
          <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-on-surface sm:text-4xl">Review moderation</h1>
          <p className="mt-2 text-sm text-text-secondary">Review submitted feedback and moderate items still awaiting approval.</p>
        </div>
        <button type="button" onClick={retry} className="rounded-xl border border-border-muted/60 bg-surface-card px-4 py-2 text-sm font-semibold text-on-surface hover:bg-surface-sand">Refresh</button>
      </header>

      {errorMessage && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{errorMessage}</p>}
      {status === "loading" && <p className="rounded-2xl bg-surface-card p-6 text-sm text-text-secondary" aria-live="polite">Loading reviews…</p>}
      {status === "error" && (
        <div className="rounded-2xl bg-surface-card p-6 text-sm text-text-secondary">
          <p>Reviews could not be loaded.</p>
          <button type="button" onClick={retry} className="mt-3 font-semibold text-primary hover:underline">Try again</button>
        </div>
      )}
      {status === "ready" && reviews.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border-muted bg-surface-card p-8 text-center text-sm text-text-secondary">There are no submitted reviews.</div>
      )}
      {status === "ready" && reviews.length > 0 && (
        <div className="space-y-4">
          {reviews.map((review) => (
            <article key={review.id} className="rounded-2xl border border-border-muted/60 bg-surface-card p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-serif text-lg font-semibold text-on-surface">{review.hotelName}</h2>
                  <p className="mt-1 text-xs text-text-secondary">Customer: {review.customerName}</p>
                  <p className="mt-1 text-xs text-text-secondary">Booking {review.bookingReference || "reference unavailable"}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${review.status === "pending" ? "bg-amber-50 text-amber-800" : "bg-surface-sand text-text-secondary"}`}>{review.status}</span>
              </div>
              <p className="mt-4 text-lg tracking-wide text-amber-500" aria-label={`${review.rating} out of 5 stars`}>
                {"★".repeat(review.rating)}<span className="text-border-muted">{"☆".repeat(5 - review.rating)}</span>
              </p>
              <h3 className="mt-1 font-semibold text-on-surface">{review.title}</h3>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-text-secondary">{review.body}</p>
              {review.createdAt && <p className="mt-3 text-xs text-text-secondary">Submitted {new Date(review.createdAt).toLocaleString("en-IN")}</p>}
              {review.status === "pending" && <div className="mt-5 flex flex-wrap gap-3 border-t border-border-muted/50 pt-4">
                <button type="button" disabled={updatingId === review.id} onClick={() => moderate(review.id, "published")} className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60">
                  {updatingId === review.id ? "Saving…" : "Publish"}
                </button>
                <button type="button" disabled={updatingId === review.id} onClick={() => moderate(review.id, "rejected")} className="rounded-xl border border-border-muted/60 px-4 py-2 text-sm font-semibold text-on-surface hover:bg-surface-sand disabled:opacity-60">
                  Reject
                </button>
              </div>}
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
