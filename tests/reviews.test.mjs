import test from "node:test";
import assert from "node:assert/strict";
import {
  isReviewEligibleBooking,
  isUuid,
  buildPendingReview,
  mapAdminReview,
  mapAdminReviews,
  mapOwnReview,
  mapPublicReview,
  mapPublicReviews,
  validateReviewInput,
} from "../src/lib/services/reviews/reviews-data.mjs";

const bookingId = "11111111-2222-4333-8444-555555555555";
const userId = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
const hotelId = "99999999-8888-4777-8666-555555555555";

test("review input validates and trims permitted customer fields", () => {
  assert.deepEqual(validateReviewInput({
    booking_id: bookingId,
    rating: 5,
    title: "  Lovely stay  ",
    body: "  The room was clean and the staff were kind.  ",
  }), {
    ok: true,
    value: {
      bookingId,
      rating: 5,
      title: "Lovely stay",
      body: "The room was clean and the staff were kind.",
    },
  });
});

test("review input rejects invalid booking IDs and ratings", () => {
  assert.equal(isUuid(bookingId), true);
  assert.equal(isUuid("not-a-uuid"), false);
  assert.equal(validateReviewInput({ booking_id: "bad", rating: 5, title: "Good", body: "A sufficiently long review." }).ok, false);
  for (const rating of [0, 6, 2.5, "5"]) {
    assert.equal(validateReviewInput({ booking_id: bookingId, rating, title: "Good stay", body: "A sufficiently long review." }).ok, false);
  }
});

test("review input rejects missing text and client-controlled identity, hotel, or status", () => {
  assert.equal(validateReviewInput({ booking_id: bookingId, rating: 4, title: "", body: "A sufficiently long review." }).ok, false);
  assert.equal(validateReviewInput({ booking_id: bookingId, rating: 4, title: "Good stay", body: "short" }).ok, false);
  for (const field of ["user_id", "hotel_id", "status"]) {
    assert.equal(validateReviewInput({ booking_id: bookingId, rating: 4, title: "Good stay", body: "A sufficiently long review.", [field]: "attacker-value" }).ok, false);
  }
});

test("only the owner of a confirmed booking is eligible to review it", () => {
  const confirmedBooking = { id: bookingId, user_id: userId, hotel_id: hotelId, status: "confirmed" };
  assert.equal(isReviewEligibleBooking(confirmedBooking, userId), true);
  assert.equal(isReviewEligibleBooking(confirmedBooking, "other-user"), false);
  assert.equal(isReviewEligibleBooking({ ...confirmedBooking, status: "confirming" }, userId), false);
  assert.equal(isReviewEligibleBooking(null, userId), false);
});

test("new review records explicitly use pending moderation and server-owned relations", () => {
  assert.deepEqual(buildPendingReview({
    userId,
    booking: { id: bookingId, hotel_id: hotelId },
    rating: 5,
    title: "Great stay",
    body: "The room was clean and the staff were kind.",
  }), {
    user_id: userId,
    hotel_id: hotelId,
    booking_id: bookingId,
    rating: 5,
    title: "Great stay",
    body: "The room was clean and the staff were kind.",
    status: "pending",
  });
});

test("customer review mapping includes its moderation state while public mapping omits it", () => {
  const row = {
    id: "review-id",
    user_id: userId,
    hotel_id: hotelId,
    booking_id: bookingId,
    rating: 4,
    title: "Good stay",
    body: "A sufficiently long review.",
    status: "pending",
    created_at: "2026-12-03T10:00:00Z",
  };
  assert.equal(mapOwnReview(row).status, "pending");
  assert.equal(mapOwnReview(row).bookingId, bookingId);
  assert.deepEqual(mapPublicReview(row), {
    id: "review-id",
    rating: 4,
    title: "Good stay",
    body: "A sufficiently long review.",
    createdAt: "2026-12-03T10:00:00Z",
  });
  assert.equal(Object.hasOwn(mapPublicReview(row), "status"), false);
  assert.equal(Object.hasOwn(mapPublicReview(row), "user_id"), false);
  assert.deepEqual(mapPublicReviews([row, { ...row, status: "published", id: "published" }, { ...row, status: "rejected", id: "rejected" }]).map((review) => review.id), ["published"]);
  assert.deepEqual(mapAdminReviews([row, { ...row, status: "published", id: "published" }, { ...row, status: "rejected", id: "rejected" }]).map((review) => review.id), [row.id, "published", "rejected"]);
});

test("admin review mapping uses existing related hotel and booking fields", () => {
  assert.deepEqual(mapAdminReview({
    id: "review-id",
    rating: 3,
    title: "Fine",
    body: "A sufficiently long review.",
    status: "pending",
    hotel: { name: "Harbor House" },
    booking: { reference: "SL-123" },
    customer: { full_name: "Example Customer" },
  }), {
    id: "review-id",
    rating: 3,
    title: "Fine",
    body: "A sufficiently long review.",
    status: "pending",
    createdAt: null,
    hotelName: "Harbor House",
    customerName: "Example Customer",
    bookingReference: "SL-123",
  });
});

test("admin review mapping keeps submitted reviews visible across moderation statuses", () => {
  const rows = ["pending", "published", "rejected"].map((status) => ({
    id: status,
    status,
    rating: 4,
    title: "Good stay",
    body: "A sufficiently long review.",
  }));
  assert.deepEqual(mapAdminReviews(rows).map((review) => review.status), ["pending", "published", "rejected"]);
});
