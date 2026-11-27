"use client";

import { useCallback, useEffect, useState } from "react";

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState("");

  const loadReviews = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/admin/reviews", {
        method: "GET",
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error?.message || "Could not load reviews"
        );
      }

      setReviews(result.data?.reviews || []);
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
  // Fetch reviews when the page loads.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  void loadReviews();
}, [loadReviews]);

  async function changeReviewStatus(reviewId, status) {
    try {
      setUpdatingId(reviewId);
      setError("");

      const response = await fetch("/api/admin/reviews", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          review_id: reviewId,
          status,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error?.message || "Could not update review"
        );
      }

      setReviews((currentReviews) =>
        currentReviews.map((review) =>
          review.id === reviewId
            ? { ...review, status }
            : review
        )
      );
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setUpdatingId("");
    }
  }

  if (loading) {
    return <main style={styles.container}>Loading reviews...</main>;
  }

  return (
    <main style={styles.container}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.heading}>Review Moderation</h1>
          <p style={styles.subtitle}>
            Manage customer reviews for hotels.
          </p>
        </div>

        <button onClick={loadReviews} style={styles.refreshButton}>
          Refresh
        </button>
      </div>

      {error && <p style={styles.error}>{error}</p>}

      <p style={styles.count}>
        Total reviews: {reviews.length}
      </p>

      {reviews.length === 0 ? (
        <p>No reviews found.</p>
      ) : (
        <div style={styles.list}>
          {reviews.map((review) => {
            const customer = Array.isArray(review.profiles)
              ? review.profiles[0]
              : review.profiles;

            const hotel = Array.isArray(review.hotels)
              ? review.hotels[0]
              : review.hotels;

            return (
              <article key={review.id} style={styles.card}>
                <div style={styles.cardHeader}>
                  <div>
                    <h2 style={styles.hotelName}>
                      {hotel?.name || "Hotel"}
                    </h2>

                    <p style={styles.location}>
                      {[hotel?.city, hotel?.country]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                  </div>

                  <span
                    style={{
                      ...styles.status,
                      background:
                        review.status === "published"
                          ? "#dcfce7"
                          : "#fee2e2",
                      color:
                        review.status === "published"
                          ? "#166534"
                          : "#991b1b",
                    }}
                  >
                    {review.status}
                  </span>
                </div>

                <p style={styles.rating}>
                  {"★".repeat(review.rating)}
                  {"☆".repeat(5 - review.rating)}
                  {" "}
                  ({review.rating}/5)
                </p>

                <h3 style={styles.reviewTitle}>
                  {review.title || "Customer review"}
                </h3>

                <p style={styles.body}>{review.body}</p>

                <p style={styles.customer}>
                  By: {customer?.full_name || "Customer"}
                  {customer?.email ? ` (${customer.email})` : ""}
                </p>

                <p style={styles.date}>
                  {review.created_at
                    ? new Date(review.created_at).toLocaleDateString()
                    : ""}
                </p>

                <div style={styles.actions}>
                  {review.status === "published" ? (
                    <button
                      style={styles.hideButton}
                      disabled={updatingId === review.id}
                      onClick={() =>
                        changeReviewStatus(review.id, "hidden")
                      }
                    >
                      {updatingId === review.id
                        ? "Updating..."
                        : "Hide Review"}
                    </button>
                  ) : (
                    <button
                      style={styles.publishButton}
                      disabled={updatingId === review.id}
                      onClick={() =>
                        changeReviewStatus(review.id, "published")
                      }
                    >
                      {updatingId === review.id
                        ? "Updating..."
                        : "Publish Review"}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}

const styles = {
  container: {
    maxWidth: "1000px",
    margin: "40px auto",
    padding: "24px",
    fontFamily: "Arial, sans-serif",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "16px",
    marginBottom: "24px",
  },
  heading: {
    margin: 0,
    fontSize: "30px",
  },
  subtitle: {
    color: "#666",
    marginTop: "8px",
  },
  refreshButton: {
    padding: "10px 18px",
    border: "1px solid #ccc",
    borderRadius: "8px",
    background: "white",
    cursor: "pointer",
  },
  count: {
    color: "#555",
    marginBottom: "20px",
  },
  list: {
    display: "grid",
    gap: "20px",
  },
  card: {
    border: "1px solid #ddd",
    borderRadius: "12px",
    padding: "22px",
    background: "white",
  },
  cardHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "12px",
  },
  hotelName: {
    margin: 0,
    fontSize: "21px",
  },
  location: {
    color: "#666",
    marginTop: "6px",
  },
  status: {
    padding: "6px 12px",
    borderRadius: "20px",
    fontSize: "13px",
    fontWeight: "bold",
  },
  rating: {
    color: "#d97706",
    fontSize: "20px",
    margin: "16px 0 8px",
  },
  reviewTitle: {
    margin: "8px 0",
    fontSize: "18px",
  },
  body: {
    lineHeight: 1.6,
    color: "#333",
  },
  customer: {
    color: "#555",
    fontSize: "14px",
  },
  date: {
    color: "#888",
    fontSize: "13px",
  },
  actions: {
    marginTop: "18px",
  },
  hideButton: {
    padding: "10px 16px",
    border: "none",
    borderRadius: "8px",
    background: "#dc2626",
    color: "white",
    cursor: "pointer",
  },
  publishButton: {
    padding: "10px 16px",
    border: "none",
    borderRadius: "8px",
    background: "#16a34a",
    color: "white",
    cursor: "pointer",
  },
  error: {
    padding: "12px",
    background: "#fee2e2",
    color: "#991b1b",
    borderRadius: "8px",
  },
};