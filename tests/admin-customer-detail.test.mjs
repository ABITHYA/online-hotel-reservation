import assert from "node:assert/strict";
import test from "node:test";

import {
  ADMIN_CUSTOMER_BOOKING_COLUMNS,
  ADMIN_CUSTOMER_PROFILE_COLUMNS,
  adminCustomerBookingsQuery,
  adminCustomerProfileQuery,
  isAdminCustomerId,
  loadAdminCustomerDetail,
} from "../src/lib/services/admin/admin-customer-detail.mjs";

const CUSTOMER_ID = "123e4567-e89b-42d3-a456-426614174000";

function fakeClient() {
  const calls = [];
  const query = {
    from(table) { calls.push(["from", table]); return this; },
    select(columns) { calls.push(["select", columns]); return this; },
    eq(column, value) { calls.push(["eq", column, value]); return this; },
    order(column, options) { calls.push(["order", column, options]); return this; },
    maybeSingle() { calls.push(["maybeSingle"]); return this; },
  };
  return { calls, client: { from: query.from.bind(query) } };
}

test("admin customer detail authorizes before validating or loading customer data", async () => {
  const calls = [];
  await assert.rejects(loadAdminCustomerDetail({
    id: CUSTOMER_ID,
    authorize: async () => { calls.push("authorize"); throw new Error("forbidden"); },
    getCustomer: async () => { calls.push("customer"); },
    getBookings: async () => { calls.push("bookings"); },
  }), /forbidden/);
  assert.deepEqual(calls, ["authorize"]);
});

test("admin customer detail rejects invalid IDs and missing customers", async () => {
  let customerLookups = 0;
  await assert.rejects(loadAdminCustomerDetail({
    id: "not-a-uuid",
    authorize: async () => {},
    getCustomer: async () => { customerLookups += 1; },
    getBookings: async () => [],
  }), (error) => error.code === "VALIDATION_ERROR" && error.status === 400);
  assert.equal(customerLookups, 0);

  let bookingLookups = 0;
  await assert.rejects(loadAdminCustomerDetail({
    id: CUSTOMER_ID,
    authorize: async () => {},
    getCustomer: async (id) => { assert.equal(id, CUSTOMER_ID); return null; },
    getBookings: async () => { bookingLookups += 1; return []; },
  }), (error) => error.code === "CUSTOMER_NOT_FOUND" && error.status === 404);
  assert.equal(bookingLookups, 0);
});

test("profile and booking repository queries are scoped to the selected customer", () => {
  const profile = fakeClient();
  adminCustomerProfileQuery(profile.client, CUSTOMER_ID);
  assert.deepEqual(profile.calls, [
    ["from", "profiles"],
    ["select", ADMIN_CUSTOMER_PROFILE_COLUMNS],
    ["eq", "id", CUSTOMER_ID],
    ["eq", "role", "customer"],
    ["maybeSingle"],
  ]);

  const bookings = fakeClient();
  adminCustomerBookingsQuery(bookings.client, CUSTOMER_ID);
  assert.deepEqual(bookings.calls, [
    ["from", "bookings"],
    ["select", ADMIN_CUSTOMER_BOOKING_COLUMNS],
    ["eq", "user_id", CUSTOMER_ID],
    ["order", "created_at", { ascending: false }],
  ]);
  assert.doesNotMatch(ADMIN_CUSTOMER_BOOKING_COLUMNS, /supplier|holder|payment_id|token|secret/i);
});

test("customer detail returns sanitized profile fields and mapped booking history", async () => {
  assert.equal(isAdminCustomerId(CUSTOMER_ID), true);
  const result = await loadAdminCustomerDetail({
    id: CUSTOMER_ID,
    authorize: async () => ({ id: "admin-id" }),
    getCustomer: async () => ({
      id: CUSTOMER_ID,
      email: "customer@example.test",
      full_name: "Staylane Customer",
      phone: "+911234567890",
      created_at: "2026-12-01T10:00:00Z",
      password: "must-not-return",
      auth_token: "must-not-return",
      role: "customer",
    }),
    getBookings: async (userId) => {
      assert.equal(userId, CUSTOMER_ID);
      return [{
        id: "booking-id",
        reference: "SL-123",
        check_in: "2026-12-10",
        check_out: "2026-12-12",
        adults: 2,
        children_ages: [7],
        rooms_count: 1,
        room_name: "Garden Room",
        amount: "24000.00",
        currency: "inr",
        status: "confirmed",
        payment_status: "paid",
        created_at: "2026-12-01T11:00:00Z",
        hotel: { name: "Harbor House" },
        supplier_booking_id: "must-not-return",
        holder_email: "must-not-return",
      }];
    },
  });

  assert.deepEqual(result.customer, {
    id: CUSTOMER_ID,
    fullName: "Staylane Customer",
    email: "customer@example.test",
    phone: "+911234567890",
    createdAt: "2026-12-01T10:00:00Z",
  });
  assert.equal(Object.hasOwn(result.customer, "password"), false);
  assert.deepEqual(result.bookings[0], {
    id: "booking-id",
    reference: "SL-123",
    hotelName: "Harbor House",
    roomName: "Garden Room",
    checkIn: "2026-12-10",
    checkOut: "2026-12-12",
    adults: 2,
    children: 1,
    rooms: 1,
    amount: 24000,
    currency: "INR",
    bookingStatus: "confirmed",
    paymentStatus: "paid",
    createdAt: "2026-12-01T11:00:00Z",
  });
  assert.equal(Object.hasOwn(result.bookings[0], "supplier_booking_id"), false);
});
