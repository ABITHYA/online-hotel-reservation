import assert from "node:assert/strict";
import test from "node:test";
import { resolveAdminBookingAction } from "../src/lib/services/admin/admin-bookings.mjs";

const booking = (overrides = {}) => ({
  id: "booking-1",
  status: "payment_verified",
  payment_status: "paid",
  check_out: "2026-11-01",
  supplier_status: "CONFIRMED",
  supplier_booking_id: "supplier-1",
  ...overrides,
});

test("admin confirmation requires paid payment verification and a pending supplier step", () => {
  assert.deepEqual(resolveAdminBookingAction(booking(), { action: "confirm" }), {
    ok: true,
    kind: "supplier_confirmation",
  });
  assert.equal(resolveAdminBookingAction(booking({ payment_status: "unpaid" }), { action: "confirm" }).code, "PAYMENT_NOT_VERIFIED");
  assert.equal(resolveAdminBookingAction(booking({ status: "confirmed" }), { action: "confirm" }).code, "BOOKING_NOT_CONFIRMABLE");
});

test("admin cancellation requires a reason and only transitions unpaid pending bookings", () => {
  const plan = resolveAdminBookingAction(
    booking({ status: "pending_payment", payment_status: "unpaid" }),
    { action: "cancel", reason: "Duplicate request" },
    { adminId: "admin-1" }
  );
  assert.deepEqual({ ok: plan.ok, from: plan.from, to: plan.to }, {
    ok: true,
    from: "pending_payment",
    to: "cancelled",
  });
  assert.match(plan.note, /admin-1.*Duplicate request/);
  assert.equal(resolveAdminBookingAction(booking({ status: "pending_payment", payment_status: "unpaid" }), { action: "cancel", reason: "no" }).ok, false);
  assert.equal(resolveAdminBookingAction(booking({ status: "confirmed" }), { action: "cancel", reason: "Customer requested" }).code, "BOOKING_CANNOT_CANCEL");
});

test("admin completion is limited to paid, supplier-confirmed stays after checkout", () => {
  const plan = resolveAdminBookingAction(booking({ status: "confirmed" }), { action: "complete" }, {
    adminId: "admin-1",
    today: "2026-12-01",
  });
  assert.equal(plan.to, "completed");
  assert.equal(resolveAdminBookingAction(booking({ status: "confirmed", payment_status: "unpaid" }), { action: "complete" }, { today: "2026-12-01" }).ok, false);
  assert.equal(resolveAdminBookingAction(booking({ status: "confirmed", supplier_status: "PENDING" }), { action: "complete" }, { today: "2026-12-01" }).ok, false);
  assert.equal(resolveAdminBookingAction(booking({ status: "confirmed", check_out: "2026-12-02" }), { action: "complete" }, { today: "2026-12-01" }).ok, false);
});
