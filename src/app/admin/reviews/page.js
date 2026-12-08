"use client";

import { useCallback, useEffect, useState } from "react";

async function fetchReviews(reviewStatus, page = 1) {
  const response = await fetch(`/api/admin/reviews?status=${reviewStatus}&page=${page}`, {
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
  return payload.data ?? { reviews: [], pagination: { page: 1, limit: 25, total: 0 } };
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [status, setStatus] = useState("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [filter, setFilter] = useState("pending");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, limit: 25, total: 0 });
  const load = useCallback(() => fetchReviews(filter, page), [filter, page]);

  useEffect(() => {
    let isCurrent = true;
    load()
      .then((result) => {
        if (!isCurrent) return;
        setReviews(result.reviews);
        setPagination(result.pagination);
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
      const result = await load();
      setReviews(result.reviews);
      setPagination(result.pagination);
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
          <p className="mt-2 text-sm text-text-secondary">Browse pending, published, and rejected customer reviews.</p>
        </div>
        <div className="flex gap-2"><select aria-label="Filter reviews by status" value={filter} onChange={(event) => { setPage(1); setFilter(event.target.value); }} className="rounded-xl border border-border-muted bg-surface-card px-3 py-2 text-sm"><option value="pending">Pending</option><option value="published">Published</option><option value="rejected">Rejected</option><option value="all">All reviews</option></select><button type="button" onClick={retry} className="rounded-xl border border-border-muted/60 bg-surface-card px-4 py-2 text-sm font-semibold text-on-surface hover:bg-surface-sand">Refresh</button></div>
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
        <div className="rounded-2xl border border-dashed border-border-muted bg-surface-card p-8 text-center text-sm text-text-secondary">No reviews match this status.</div>
      )}
      {status === "ready" && reviews.length > 0 && (
        <div className="space-y-4">
          {reviews.map((review) => (
            <article key={review.id} className="rounded-2xl border border-border-muted/60 bg-surface-card p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-serif text-lg font-semibold text-on-surface">{review.hotelName}</h2>
                  <p className="mt-1 text-xs text-text-secondary">Booking {review.bookingReference || "reference unavailable"}</p>
                </div>
                <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">{review.status}</span>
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
      {status === "ready" && pagination.total > 0 && <footer className="mt-5 flex items-center justify-between text-sm"><span>{pagination.total} reviews · Page {page} of {Math.max(1, Math.ceil(pagination.total / pagination.limit))}</span><div className="flex gap-2"><button disabled={page <= 1 || status === "loading"} onClick={() => setPage((value) => value - 1)} className="rounded-lg border px-3 py-1.5 disabled:opacity-50">Previous</button><button disabled={page >= Math.ceil(pagination.total / pagination.limit) || status === "loading"} onClick={() => setPage((value) => value + 1)} className="rounded-lg border px-3 py-1.5 disabled:opacity-50">Next</button></div></footer>}
    </main>
  );
}
