
"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";



function HotelReviewsContent() {
    const searchParams = useSearchParams();
const hotelId = searchParams.get("hotel_id");
const bookingId = searchParams.get("booking_id");
  const [reviews, setReviews] = useState([]);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const alreadyReviewed = reviews.some(
  (review) => review.booking_id === bookingId
);

  const loadReviews = useCallback(async () => {
    try {
      const response = await fetch(
       `/api/reviews?hotel_id=${hotelId}`,
        { credentials: "same-origin" }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not load reviews");
      }

      setReviews(result.data.reviews || []);
    } catch (error) {
      setMessage(error.message || "Could not load reviews");
    } finally {
      setLoading(false);
    }
  }, [hotelId]);

useEffect(() => {
  // Load reviews when the hotel changes.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  void loadReviews();
}, [loadReviews]);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setSubmitting(true);

    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({
         hotel_id: hotelId,
         booking_id: bookingId,
          rating,
          title,
          body,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not submit review");
      }

      setMessage("Review submitted successfully!");
      setTitle("");
      setBody("");
      await loadReviews();
    } catch (error) {
      setMessage(error.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="mb-2 text-3xl font-bold">Test Hotel Reviews</h1>
      <p className="mb-8 text-gray-600">
        Share your experience and read customer reviews.
      </p>

      <section className="mb-10 rounded-xl border p-6">
        <h2 className="mb-4 text-xl font-semibold">Write a Review</h2>

        {alreadyReviewed ? (
  <p className="rounded-lg border border-green-300 bg-green-50 p-4 text-green-800">
    You have already reviewed this booking. Thank you for sharing your experience!
  </p>
) : (
  <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-2 block font-medium">
              Your rating
            </label>

            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  aria-label={`${star} star${star > 1 ? "s" : ""}`}
                  className={`text-3xl ${
                    star <= rating ? "text-yellow-500" : "text-gray-300"
                  }`}
                >
                  ★
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block font-medium">
              Review title
            </label>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={120}
              placeholder="Example: Excellent stay"
              className="w-full rounded-lg border px-3 py-2"
            />
          </div>

          <div>
            <label className="mb-1 block font-medium">
              Your review
            </label>
            <textarea
              value={body}
              onChange={(event) => setBody(event.target.value)}
              minLength={10}
              maxLength={4000}
              required
              rows={5}
              placeholder="Write about your experience..."
              className="w-full rounded-lg border px-3 py-2"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? "Submitting..." : "Submit Review"}
          </button>

          {message && (
            <p className="text-sm text-blue-700">{message}</p>
          )}
         </form>
)}
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold">Customer Reviews</h2>

        {loading ? (
          <p>Loading reviews...</p>
        ) : reviews.length === 0 ? (
          <p className="text-gray-600">No reviews yet.</p>
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => (
              <article
                key={review.id}
                className="rounded-xl border p-5"
              >
                <p className="text-xl text-yellow-500">
                  {"★".repeat(review.rating)}
                  <span className="text-gray-300">
                    {"★".repeat(5 - review.rating)}
                  </span>
                </p>

                <h3 className="mt-2 font-semibold">
                  {review.title || "Customer review"}
                </h3>

                <p className="mt-2">{review.body}</p>

                <p className="mt-3 text-sm text-gray-500">
                  By {review.profiles?.full_name || "Customer"}
                </p>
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
    <Suspense fallback={<p className="p-6">Loading reviews page...</p>}>
      <HotelReviewsContent />
    </Suspense>
  );
}