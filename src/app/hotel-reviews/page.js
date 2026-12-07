"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

async function getJson(url, options) {
  const response = await fetch(url, {
    credentials: "same-origin",
    cache: "no-store",
    ...options,
    headers: {
      ...(options?.body ? { "Content-Type": "application/json" } : {}),
      ...options?.headers,
    },
  });
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("The server returned an unreadable response.");
  }
  if (!response.ok || payload?.success !== true) {
    const error = new Error(payload?.error?.message || "Could not complete the request.");
    error.status = response.status;
    throw error;
  }
  return payload.data;
}

function ReviewsContent() {
  const searchParams = useSearchParams();
  const hotelId = searchParams.get("hotel_id") ?? "";
  const bookingId = searchParams.get("booking_id") ?? "";
  const [reviews, setReviews] = useState([]);
  const [publicStatus, setPublicStatus] = useState("loading");
  const [publicError, setPublicError] = useState("");
  const [myReview, setMyReview] = useState(null);
  const [myReviewStatus, setMyReviewStatus] = useState(bookingId ? "loading" : "none");
  const [myReviewError, setMyReviewError] = useState("");
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const loadPublicReviews = useCallback(
    () => getJson(`/api/reviews?hotel_id=${encodeURIComponent(hotelId)}`),
    [hotelId]
  );
  const loadMyReviews = useCallback(
    () => getJson("/api/reviews?mine=true"),
    []
  );

  useEffect(() => {
    let isCurrent = true;
    if (!hotelId) return () => { isCurrent = false; };

    loadPublicReviews()
      .then((result) => {
        if (!isCurrent) return;
        setReviews(Array.isArray(result.reviews) ? result.reviews : []);
        setPublicError("");
        setPublicStatus("ready");
      })
      .catch((error) => {
        if (!isCurrent) return;
        setPublicError(error.message);
        setPublicStatus("error");
      });

    if (bookingId) {
      loadMyReviews()
        .then((result) => {
          if (!isCurrent) return;
          const owned = Array.isArray(result.reviews) ? result.reviews : [];
          setMyReview(owned.find((review) => review.bookingId === bookingId) ?? null);
          setMyReviewError("");
          setMyReviewStatus("ready");
        })
        .catch((error) => {
          if (!isCurrent) return;
          setMyReviewError(error.status === 401 ? "Sign in to review a completed stay." : error.message);
          setMyReviewStatus(error.status === 401 ? "unauthenticated" : "error");
        });
    }

    return () => { isCurrent = false; };
  }, [hotelId, bookingId, loadPublicReviews, loadMyReviews]);

  async function retryPublicReviews() {
    setPublicStatus("loading");
    setPublicError("");
    try {
      const result = await loadPublicReviews();
      setReviews(Array.isArray(result.reviews) ? result.reviews : []);
      setPublicStatus("ready");
    } catch (error) {
      setPublicError(error.message);
      setPublicStatus("error");
    }
  }

  async function retryMyReview() {
    setMyReviewStatus("loading");
    setMyReviewError("");
    try {
      const result = await loadMyReviews();
      const owned = Array.isArray(result.reviews) ? result.reviews : [];
      setMyReview(owned.find((review) => review.bookingId === bookingId) ?? null);
      setMyReviewStatus("ready");
    } catch (error) {
      setMyReviewError(error.status === 401 ? "Sign in to review a completed stay." : error.message);
      setMyReviewStatus(error.status === 401 ? "unauthenticated" : "error");
    }
  }

  async function submitReview(event) {
    event.preventDefault();
    setSubmitting(true);
    setSubmitError("");
    try {
      const result = await getJson("/api/reviews", {
        method: "POST",
        body: JSON.stringify({ booking_id: bookingId, rating, title, body }),
      });
      setMyReview(result.review);
      setTitle("");
      setBody("");
    } catch (error) {
      setSubmitError(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (!hotelId) {
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
          A hotel is required to view reviews. Open reviews from a confirmed booking.
        </p>
        <Link href="/profile" className="mt-4 inline-block text-sm font-semibold text-primary hover:underline">Back to profile</Link>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 md:py-12">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Guest feedback</p>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-on-surface sm:text-4xl">Hotel reviews</h1>
        <p className="mt-2 text-sm leading-6 text-text-secondary">Published reviews are visible to everyone. New reviews are checked by the Staylane team before publication.</p>
      </header>

      {bookingId && (
        <section className="rounded-3xl border border-border-muted/60 bg-surface-card p-5 shadow-sm sm:p-7">
          <h2 className="font-serif text-xl font-semibold text-on-surface">Share your stay</h2>
          {myReviewStatus === "loading" && <p className="mt-3 text-sm text-text-secondary">Checking your review…</p>}
          {myReviewStatus === "unauthenticated" && (
            <p className="mt-3 text-sm text-text-secondary">
              {myReviewError} <Link href="/auth/login" className="font-semibold text-primary underline">Sign in</Link>
            </p>
          )}
          {myReviewStatus === "error" && (
            <div className="mt-3" role="alert">
              <p className="text-sm text-red-700">{myReviewError}</p>
              <button type="button" onClick={retryMyReview} className="mt-2 text-sm font-semibold text-primary hover:underline">Try again</button>
            </div>
          )}
          {myReviewStatus === "ready" && myReview && (
            <p className="mt-3 rounded-xl bg-surface-sand/60 p-4 text-sm text-on-surface" role="status">
              {myReview.status === "pending" ? "Your review is awaiting moderation." : myReview.status === "published" ? "Your review has been published." : "Your review was not approved for publication."}
            </p>
          )}
          {myReviewStatus === "ready" && !myReview && (
            <form onSubmit={submitReview} className="mt-4 flex flex-col gap-4">
              <fieldset>
                <legend className="mb-2 text-sm font-semibold text-on-surface">Your rating</legend>
                <div className="flex gap-1" role="radiogroup" aria-label="Rating from one to five stars">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={rating === value}
                      aria-label={`${value} star${value === 1 ? "" : "s"}`}
                      onClick={() => setRating(value)}
                      className={`text-3xl ${value <= rating ? "text-amber-500" : "text-border-muted"}`}
                    >★</button>
                  ))}
                </div>
              </fieldset>
              <label className="flex flex-col gap-1.5 text-sm font-medium text-on-surface">
                Review title
                <input value={title} onChange={(event) => setTitle(event.target.value)} required minLength={3} maxLength={120} className="h-11 rounded-xl border border-border-muted/60 bg-surface-sand/40 px-3 outline-none focus:border-primary" />
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-medium text-on-surface">
                Your review
                <textarea value={body} onChange={(event) => setBody(event.target.value)} required minLength={10} maxLength={4000} rows={5} className="rounded-xl border border-border-muted/60 bg-surface-sand/40 p-3 outline-none focus:border-primary" />
              </label>
              {submitError && <p role="alert" className="text-sm text-red-700">{submitError}</p>}
              <button type="submit" disabled={submitting || rating === 0} className="self-start rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50">
                {submitting ? "Submitting…" : "Submit review"}
              </button>
            </form>
          )}
        </section>
      )}

      <section className="rounded-3xl border border-border-muted/60 bg-surface-card p-5 shadow-sm sm:p-7">
        <h2 className="font-serif text-xl font-semibold text-on-surface">Customer reviews</h2>
        {publicStatus === "loading" && <p className="mt-4 text-sm text-text-secondary">Loading reviews…</p>}
        {publicStatus === "error" && (
          <div className="mt-4" role="alert">
            <p className="text-sm text-red-700">{publicError}</p>
            <button type="button" onClick={retryPublicReviews} className="mt-2 text-sm font-semibold text-primary hover:underline">Try again</button>
          </div>
        )}
        {publicStatus === "ready" && reviews.length === 0 && <p className="mt-4 text-sm text-text-secondary">No published reviews yet.</p>}
        {publicStatus === "ready" && reviews.length > 0 && (
          <div className="mt-4 divide-y divide-border-muted/50">
            {reviews.map((review) => (
              <article key={review.id} className="py-4 first:pt-1 last:pb-0">
                <p className="text-lg tracking-wide text-amber-500" aria-label={`${review.rating} out of 5 stars`}>
                  {"★".repeat(review.rating)}<span className="text-border-muted">{"☆".repeat(5 - review.rating)}</span>
                </p>
                <h3 className="mt-1 font-semibold text-on-surface">{review.title}</h3>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-text-secondary">{review.body}</p>
                <p className="mt-2 text-xs text-text-secondary">Verified Staylane guest{review.createdAt ? ` · ${new Date(review.createdAt).toLocaleDateString("en-IN")}` : ""}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default function HotelReviewsPage() {
  return (
    <Suspense fallback={<main className="flex-1 p-6 text-sm text-text-secondary">Loading reviews…</main>}>
      <ReviewsContent />
    </Suspense>
  );
}
