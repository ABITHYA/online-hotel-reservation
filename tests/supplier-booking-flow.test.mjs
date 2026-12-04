import assert from "node:assert/strict";
import test from "node:test";

import { runSupplierBookingFlow } from "../src/lib/services/booking/supplier-booking-flow.mjs";
import { validateGuestRoomMapping } from "../src/lib/services/booking/guest-room-mapping.mjs";
import { reconcileStaleSupplierBooking } from "../src/lib/services/booking/reconcile-stale-booking.mjs";

const paidBooking = () => ({
  id: "booking-1",
  user_id: "user-1",
  status: "payment_verified",
  payment_status: "paid",
});

function dependencies(overrides = {}) {
  const calls = { supplier: 0, stored: 0, updated: 0, confirmed: 0, review: 0 };
  const deps = {
    booking: paidBooking(),
    userId: "user-1",
    claim: async () => true,
    loadBooking: async () => ({ ...paidBooking(), status: "confirming" }),
    callSupplier: async () => {
      calls.supplier += 1;
      return {
        status: "CONFIRMED",
        bookingId: "supplier-response-1",
        supplierBookingId: "supplier-booking-1",
      };
    },
    storeResponse: async () => { calls.stored += 1; },
    updateSupplier: async () => { calls.updated += 1; return { id: "booking-1" }; },
    confirmBooking: async () => { calls.confirmed += 1; return { ...paidBooking(), status: "confirmed" }; },
    markNeedsReview: async () => { calls.review += 1; return { ...paidBooking(), status: "needs_review" }; },
    calls,
    ...overrides,
  };
  return deps;
}

const run = (deps) => runSupplierBookingFlow(deps);

test("unpaid bookings cannot initiate LiteAPI supplier booking", async () => {
  const deps = dependencies({ booking: { ...paidBooking(), payment_status: "unpaid" } });
  await assert.rejects(run(deps), { code: "PAYMENT_NOT_VERIFIED" });
  assert.equal(deps.calls.supplier, 0);
});

test("a booking owned by another user cannot initiate supplier booking", async () => {
  const deps = dependencies({ userId: "other-user" });
  await assert.rejects(run(deps), { code: "BOOKING_NOT_FOUND" });
  assert.equal(deps.calls.supplier, 0);
});

test("concurrent callbacks claim one supplier attempt", async () => {
  const deps = dependencies();
  let claimed = false;
  deps.claim = async () => {
    if (claimed) return false;
    claimed = true;
    return true;
  };
  deps.callSupplier = async () => {
    deps.calls.supplier += 1;
    await new Promise((resolve) => setTimeout(resolve, 10));
    return {
      status: "CONFIRMED",
      bookingId: "supplier-response-1",
      supplierBookingId: "supplier-booking-1",
    };
  };

  const results = await Promise.all([run(deps), run(deps)]);
  assert.equal(deps.calls.supplier, 1);
  assert.equal(results.filter((result) => result.state === "confirmed").length, 1);
  assert.equal(results.filter((result) => result.state === "not_started").length, 1);
});

test("a validated supplier confirmation marks the booking confirmed", async () => {
  const deps = dependencies();
  const result = await run(deps);
  assert.equal(result.state, "confirmed");
  assert.equal(result.booking.status, "confirmed");
  assert.equal(deps.calls.confirmed, 1);
  assert.equal(deps.calls.review, 0);
});

test("an uncertain supplier outcome moves the booking to needs_review", async () => {
  const deps = dependencies({
    callSupplier: async () => {
      deps.calls.supplier += 1;
      throw new Error("network timeout");
    },
  });
  const result = await run(deps);
  assert.equal(result.state, "needs_review");
  assert.equal(result.booking.status, "needs_review");
  assert.equal(deps.calls.review, 1);
  assert.equal(deps.calls.confirmed, 0);
});

const roomGuest = (occupancyNumber) => ({ occupancyNumber, firstName: "Alex", lastName: "Lee", email: "alex@example.com" });

test("one room with two adults requires one primary guest", () => {
  assert.doesNotThrow(() => validateGuestRoomMapping([roomGuest(1)], [
    { occupancyNumber: 1, adults: 2, childrenAges: [] },
  ]));
});

test("one room with two adults and a child requires one primary guest", () => {
  assert.doesNotThrow(() => validateGuestRoomMapping([roomGuest(1)], [
    { occupancyNumber: 1, adults: 2, childrenAges: [8] },
  ]));
});

test("two multi-occupant rooms require one distinct primary guest per room", () => {
  assert.doesNotThrow(() => validateGuestRoomMapping([roomGuest(1), roomGuest(2)], [
    { occupancyNumber: 1, adults: 2, childrenAges: [] },
    { occupancyNumber: 2, adults: 2, childrenAges: [5] },
  ]));
});

test("missing room guest is rejected", () => {
  assert.throws(() => validateGuestRoomMapping([roomGuest(1)], [
    { occupancyNumber: 1, adults: 1, childrenAges: [] },
    { occupancyNumber: 2, adults: 1, childrenAges: [] },
  ]), { code: "INVALID_GUESTS" });
});

test("duplicate occupancyNumber is rejected", () => {
  assert.throws(() => validateGuestRoomMapping([roomGuest(1), roomGuest(1)], [
    { occupancyNumber: 1, adults: 1, childrenAges: [] },
    { occupancyNumber: 2, adults: 1, childrenAges: [] },
  ]), { code: "INVALID_GUESTS" });
});

test("incorrect number of primary guests is rejected", () => {
  assert.throws(() => validateGuestRoomMapping([roomGuest(1), roomGuest(2)], [
    { occupancyNumber: 1, adults: 1, childrenAges: [] },
  ]), { code: "INVALID_GUESTS" });
});

function reconciliationDependencies(overrides = {}) {
  const calls = { transition: 0 };
  let booking = {
    id: "booking-1",
    status: "confirming",
    updated_at: "2026-12-01T10:00:00.000Z",
    supplier_booking_id: null,
    supplier_confirmed_at: null,
  };
  return {
    calls,
    run: (args = {}) => reconcileStaleSupplierBooking({
      admin: { id: "admin-1" },
      bookingId: "123e4567-e89b-42d3-a456-426614174000",
      reason: "Supplier outcome checked; unresolved",
      thresholdMinutes: 30,
      now: new Date("2026-12-01T11:00:00.000Z"),
      loadBooking: async () => booking,
      loadLatestPayload: async () => null,
      transition: async (_id, from, to, details) => {
        calls.transition += 1;
        if (booking.status !== from) return null;
        booking = { ...booking, status: to, auditNote: details.note };
        return booking;
      },
      ...args,
    }),
    setBooking: (value) => { booking = value; },
    getBooking: () => booking,
  };
}

test("reconciliation rejects callers without an authorized administrator", async () => {
  const deps = reconciliationDependencies();
  await assert.rejects(deps.run({ admin: null }), { code: "FORBIDDEN" });
  assert.equal(deps.calls.transition, 0);
});

test("recent confirming bookings are not reconciled", async () => {
  const deps = reconciliationDependencies();
  assert.equal((await deps.run({ now: new Date("2026-12-01T10:10:00.000Z") })).outcome, "not_stale");
  assert.equal(deps.calls.transition, 0);
});

test("stale confirming bookings with no evidence move only to needs_review", async () => {
  const deps = reconciliationDependencies();
  const result = await deps.run();
  assert.equal(result.reconciled, true);
  assert.equal(result.outcome, "needs_review");
  assert.equal(result.evidence, "no_supplier_response_evidence");
  assert.equal(deps.getBooking().status, "needs_review");
  assert.match(deps.getBooking().auditNote, /admin=admin-1/);
  assert.match(deps.getBooking().auditNote, /reason=Supplier outcome checked; unresolved/);
});

test("bookings outside confirming are not reconciled", async () => {
  const deps = reconciliationDependencies();
  deps.setBooking({ ...deps.getBooking(), status: "confirmed" });
  assert.equal((await deps.run()).outcome, "not_eligible");
  assert.equal(deps.calls.transition, 0);
});

test("duplicate reconciliation loses the atomic transition race", async () => {
  const deps = reconciliationDependencies();
  assert.equal((await deps.run()).reconciled, true);
  assert.equal((await deps.run()).outcome, "not_eligible");
  assert.equal(deps.calls.transition, 1);
});

test("missing reconciliation reason is rejected", async () => {
  const deps = reconciliationDependencies();
  await assert.rejects(deps.run({ reason: "  " }), { code: "VALIDATION_ERROR" });
  assert.equal(deps.calls.transition, 0);
});
