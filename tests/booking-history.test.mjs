import test from "node:test";
import assert from "node:assert/strict";
import {
  mapBookingHistoryRow,
  mapBookingHistoryRows,
  ownedBookingHistoryQuery,
} from "../src/lib/services/booking/booking-history.mjs";

test("booking history query always filters by the authenticated owner", () => {
  const calls = [];
  const query = {
    select(value) { calls.push(["select", value]); return this; },
    eq(column, value) { calls.push(["eq", column, value]); return this; },
    order(column, value) { calls.push(["order", column, value]); return this; },
  };
  const client = { from(table) { calls.push(["from", table]); return query; } };

  assert.equal(ownedBookingHistoryQuery(client, "authenticated-user"), query);
  assert.deepEqual(calls[0], ["from", "bookings"]);
  assert.equal(calls[1][0], "select");
  assert.deepEqual(calls[2], ["eq", "user_id", "authenticated-user"]);
  assert.deepEqual(calls[3], ["order", "created_at", { ascending: false }]);
  assert.match(calls[1][1], /hotel:hotels\(name\)/);
  assert.match(calls[1][1], /payments\(razorpay_payment_id,status\)/);
  assert.doesNotMatch(calls[1][1], /holder_email|supplier_booking_id|supplier_prebook_id/);
});

test("booking history query rejects missing owner identity", () => {
  const client = { from: () => assert.fail("an owner ID must be validated first") };
  assert.throws(() => ownedBookingHistoryQuery(client, ""), /authenticated user ID/);
  assert.throws(() => ownedBookingHistoryQuery(client, null), /authenticated user ID/);
});

test("database bookings map to the public history display model", () => {
  const mapped = mapBookingHistoryRow({
    id: "booking-id",
    reference: "SL-TEST-123",
    hotel_id: "local-hotel-id",
    hotel: { name: "Staylane House" },
    room_name: "Garden Suite",
    check_in: "2026-12-09",
    check_out: "2026-12-14",
    adults: 2,
    children_ages: [7],
    rooms_count: 1,
    guests: [{ firstName: "Asha", lastName: "Rao" }],
    amount: "12500.00",
    currency: "INR",
    payment_status: "paid",
    payments: [{ status: "paid", razorpay_payment_id: "pay_verified_123" }],
    status: "confirmed",
    supplier_booking_id: "must-not-be-exposed",
    holder_email: "private@example.com",
  });

  assert.deepEqual(mapped, {
    id: "booking-id",
    reference: "SL-TEST-123",
    hotelId: "local-hotel-id",
    hotelName: "Staylane House",
    checkIn: "2026-12-09",
    checkOut: "2026-12-14",
    adults: 2,
    children: 1,
    guestCount: 3,
    guestSummary: "2 adults, 1 child",
    primaryGuests: ["Asha Rao"],
    rooms: 1,
    roomName: "Garden Suite",
    amount: 12500,
    currency: "INR",
    paymentStatus: "paid",
    paymentId: "pay_verified_123",
    bookingStatus: "confirmed",
  });
  assert.equal(Object.hasOwn(mapped, "supplier_booking_id"), false);
  assert.equal(Object.hasOwn(mapped, "holder_email"), false);
});

test("history mapping tolerates absent rows and hotel relations", () => {
  assert.deepEqual(mapBookingHistoryRows(null), []);
  const [mapped] = mapBookingHistoryRows([{ hotel: null, amount: "not-a-number" }]);
  assert.equal(mapped.hotelName, "Hotel details unavailable");
  assert.equal(mapped.amount, null);
  assert.equal(mapped.paymentId, null);
  assert.deepEqual(mapped.primaryGuests, []);
});

test("history exposes a payment ID only for one paid payment record", () => {
  const base = { payment_status: "paid" };
  assert.equal(mapBookingHistoryRow({ ...base, payments: [{ status: "created", razorpay_payment_id: "pay_open" }] }).paymentId, null);
  assert.equal(mapBookingHistoryRow({ ...base, payments: [
    { status: "paid", razorpay_payment_id: "pay_one" },
    { status: "paid", razorpay_payment_id: "pay_two" },
  ] }).paymentId, null);
});
