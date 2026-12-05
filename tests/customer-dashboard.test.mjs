import assert from "node:assert/strict";
import test from "node:test";

import {
  createInitialCustomerDashboardState,
  getCustomerDashboardRedirect,
  loadCustomerDashboard,
  removeCustomerWishlist,
  summarizeCustomerBookings,
} from "../src/lib/services/dashboard/customer-dashboard.mjs";

const response = (data, { ok = true, message = null } = {}) => ({
  ok,
  async json() {
    return ok
      ? { success: true, data }
      : { success: false, error: { message: message ?? "Request failed" } };
  },
});

test("unauthenticated dashboard visits redirect to the current login route", () => {
  assert.equal(getCustomerDashboardRedirect(null), "/auth/login?next=%2Fdashboard");
  assert.equal(getCustomerDashboardRedirect({ id: "customer-1" }), null);
});

test("dashboard starts in a loading state with empty, non-demo data", () => {
  assert.deepEqual(createInitialCustomerDashboardState(), {
    status: "loading",
    profile: null,
    bookings: [],
    wishlists: [],
    summary: { total: 0, upcoming: 0, past: 0 },
    error: null,
    wishlistError: null,
  });
});

test("dashboard loads the current profile, bookings, and plural wishlists APIs", async () => {
  const calls = [];
  const savedStay = {
    wishlistId: "wishlist-1",
    supplierHotelId: "liteapi-hotel-1",
    name: "Staylane House",
  };
  const bookings = [
    { id: "future", bookingStatus: "confirmed", checkIn: "2027-02-01", checkOut: "2027-02-04" },
    { id: "past", bookingStatus: "confirmed", checkIn: "2026-01-01", checkOut: "2026-01-04" },
    { id: "unpaid", bookingStatus: "pending_payment", checkIn: "2027-03-01", checkOut: "2027-03-03" },
  ];
  const payloads = {
    "/api/profile": { profile: { full_name: "Asha Rao", email: "asha@example.test", phone: null } },
    "/api/bookings": { bookings },
    "/api/wishlists": { wishlists: [savedStay] },
  };
  const fetcher = async (path, options) => {
    calls.push({ path, options });
    return response(payloads[path]);
  };

  const result = await loadCustomerDashboard(fetcher, "2026-12-05");

  assert.equal(result.profile.full_name, "Asha Rao");
  assert.deepEqual(result.bookings, bookings);
  assert.deepEqual(result.wishlists, [savedStay]);
  assert.deepEqual(result.summary, { total: 3, upcoming: 1, past: 1 });
  assert.equal(result.wishlistError, null);
  assert.deepEqual(calls.map(({ path }) => path).sort(), ["/api/bookings", "/api/profile", "/api/wishlists"]);
  assert.ok(calls.every(({ options }) => options.credentials === "same-origin" && options.cache === "no-store"));
  assert.ok(calls.every(({ path }) => path !== "/api/wishlist"));
});

test("booking summary counts only confirmed future and completed stays", () => {
  assert.deepEqual(summarizeCustomerBookings([
    { bookingStatus: "confirmed", checkIn: "2026-12-05", checkOut: "2026-12-08" },
    { bookingStatus: "confirmed", checkIn: "2026-12-04", checkOut: "2026-12-05" },
    { bookingStatus: "confirmed", checkIn: "2026-11-30", checkOut: "2026-12-04" },
    { bookingStatus: "needs_review", checkIn: "2027-01-01", checkOut: "2027-01-02" },
    { bookingStatus: "cancelled", checkIn: "2026-01-01", checkOut: "2026-01-02" },
    { bookingStatus: "confirmed", checkIn: null, checkOut: null },
  ], "2026-12-05"), { total: 6, upcoming: 1, past: 1 });
  assert.deepEqual(summarizeCustomerBookings(null, "2026-12-05"), { total: 0, upcoming: 0, past: 0 });
});

test("profile and booking API failures report dashboard errors", async () => {
  for (const failedPath of ["/api/profile", "/api/bookings"]) {
    const fetcher = async (path) => path === failedPath
      ? response(null, { ok: false, message: `${failedPath} unavailable` })
      : response({ profile: {}, bookings: [] });
    await assert.rejects(loadCustomerDashboard(fetcher, "2026-12-05"), new RegExp(`${failedPath} unavailable`));
  }
});

test("wishlist failure stays isolated from profile and booking dashboard data", async () => {
  const fetcher = async (path) => path === "/api/wishlists"
    ? response(null, { ok: false, message: "Saved stays unavailable" })
    : path === "/api/profile"
      ? response({ profile: { full_name: "Asha" } })
      : response({ bookings: [{ id: "booking-1", bookingStatus: "confirmed", checkIn: "2027-01-01" }] });

  const result = await loadCustomerDashboard(fetcher, "2026-12-05");
  assert.equal(result.profile.full_name, "Asha");
  assert.equal(result.bookings.length, 1);
  assert.deepEqual(result.wishlists, []);
  assert.equal(result.wishlistError, "Saved stays unavailable");
});

test("wishlist removal uses the current supplierHotelId payload and endpoint", async () => {
  let captured;
  const removed = await removeCustomerWishlist(async (path, options) => {
    captured = { path, options };
    return response({ removed: true });
  }, "liteapi-hotel-1");

  assert.equal(removed, true);
  assert.equal(captured.path, "/api/wishlists");
  assert.deepEqual(JSON.parse(captured.options.body), { supplierHotelId: "liteapi-hotel-1" });
  assert.equal(captured.options.method, "DELETE");
  await assert.rejects(removeCustomerWishlist(async () => assert.fail("invalid ID must be rejected before fetch"), ""), /supplier hotel ID/);
});
