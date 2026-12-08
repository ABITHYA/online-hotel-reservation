import assert from "node:assert/strict";
import test from "node:test";

import {
  isAdminBookingStatus,
  isMissingReviewsTableError,
  mapAdminBooking,
  mapAdminUser,
  parseAdminPagination,
  withAdminAuthorization,
} from "../src/lib/services/admin/admin-data.mjs";
import { reconcileStaleSupplierBooking } from "../src/lib/services/booking/reconcile-stale-booking.mjs";

test("admin authorization completes before protected action and rejects safely", async () => {
  let actionCalls = 0;
  await assert.rejects(
    withAdminAuthorization(async () => { throw new Error("forbidden"); }, async () => { actionCalls += 1; }),
    /forbidden/
  );
  assert.equal(actionCalls, 0);

  const result = await withAdminAuthorization(async () => ({ id: "admin-id" }), async (admin) => {
    actionCalls += 1;
    return admin.id;
  });
  assert.equal(result, "admin-id");
  assert.equal(actionCalls, 1);
});

test("admin pagination uses safe defaults and caps page size", () => {
  assert.deepEqual(parseAdminPagination(new URLSearchParams()), { page: 1, limit: 25, offset: 0 });
  assert.deepEqual(parseAdminPagination(new URLSearchParams("page=3&limit=500")), { page: 3, limit: 50, offset: 100 });
  assert.deepEqual(parseAdminPagination(new URLSearchParams("page=-3&limit=bad")), { page: 1, limit: 25, offset: 0 });
});

test("admin user mapping contains only intended profile display fields", () => {
  const mapped = mapAdminUser({
    id: "private-user-id",
    email: "user@example.test",
    full_name: "Example User",
    phone: "+911234567890",
    role: "customer",
    created_at: "2026-12-03T10:00:00Z",
  });
  assert.deepEqual(mapped, {
    id: "private-user-id",
    fullName: "Example User",
    email: "user@example.test",
    role: "customer",
    createdAt: "2026-12-03T10:00:00Z",
  });
  assert.equal(Object.hasOwn(mapped, "phone"), false);
});

test("admin booking mapping uses verified display fields and omits holder and supplier data", () => {
  const mapped = mapAdminBooking({
    id: "booking-id",
    reference: "SL-123",
    check_in: "2026-12-10",
    check_out: "2026-12-12",
    adults: 2,
    children_ages: [7],
    rooms_count: 1,
    status: "confirming",
    payment_status: "paid",
    created_at: "2026-12-03T10:00:00Z",
    holder_email: "private@example.test",
    supplier_booking_id: "supplier-secret-reference",
    hotel: { name: "Harbor House" },
    customer: { full_name: "Example User" },
  });
  assert.deepEqual(mapped, {
    id: "booking-id",
    reference: "SL-123",
    hotelName: "Harbor House",
    customerName: "Example User",
    roomName: "Room details unavailable",
    amount: null,
    currency: null,
    checkIn: "2026-12-10",
    checkOut: "2026-12-12",
    adults: 2,
    children: 1,
    rooms: 1,
    bookingStatus: "confirming",
    paymentStatus: "paid",
    createdAt: "2026-12-03T10:00:00Z",
  });
  assert.equal(Object.hasOwn(mapped, "holder_email"), false);
  assert.equal(Object.hasOwn(mapped, "supplier_booking_id"), false);
});

test("booking filters accept only existing lifecycle statuses", () => {
  assert.equal(isAdminBookingStatus("needs_review"), true);
  assert.equal(isAdminBookingStatus("payment_verified"), true);
  assert.equal(isAdminBookingStatus("refunded"), false);
});

test("dashboard recognizes only missing-reviews-table errors as an optional migration", () => {
  assert.equal(isMissingReviewsTableError({ code: "42P01" }), true);
  assert.equal(isMissingReviewsTableError({ code: "PGRST205" }), true);
  assert.equal(isMissingReviewsTableError({ code: "42501" }), false);
});

test("admin reconciliation uses only the guarded confirming-to-needs_review transition", async () => {
  const transitionCalls = [];
  const result = await reconcileStaleSupplierBooking({
    admin: { id: "admin-id" },
    bookingId: "123e4567-e89b-42d3-a456-426614174000",
    reason: "Supplier outcome remains uncertain",
    thresholdMinutes: 30,
    now: new Date("2026-12-03T12:00:00.000Z"),
    loadBooking: async () => ({ id: "booking-id", status: "confirming", updated_at: "2026-12-03T11:00:00.000Z" }),
    loadLatestPayload: async () => null,
    transition: async (...args) => { transitionCalls.push(args); return { id: args[0], status: args[2] }; },
  });
  assert.equal(result.reconciled, true);
  assert.equal(transitionCalls.length, 1);
  assert.equal(transitionCalls[0][1], "confirming");
  assert.equal(transitionCalls[0][2], "needs_review");
  assert.match(transitionCalls[0][3].note, /admin=admin-id/);
  assert.match(transitionCalls[0][3].note, /Supplier outcome remains uncertain/);
});
