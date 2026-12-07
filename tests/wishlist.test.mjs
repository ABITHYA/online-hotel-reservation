import test from "node:test";
import assert from "node:assert/strict";
import {
  mapWishlistRow,
  ownedWishlistDeleteQuery,
  ownedWishlistQuery,
  saveWishlistIdempotently,
} from "../src/lib/services/wishlist/wishlist-data.mjs";

function createQueryClient(calls) {
  const query = {
    select(value) { calls.push(["select", value]); return this; },
    delete() { calls.push(["delete"]); return this; },
    eq(column, value) { calls.push(["eq", column, value]); return this; },
    order(column, value) { calls.push(["order", column, value]); return this; },
    maybeSingle() { calls.push(["maybeSingle"]); return this; },
  };
  return { from(table) { calls.push(["from", table]); return query; } };
}

test("wishlist list query scopes results to the authenticated user", () => {
  const calls = [];
  ownedWishlistQuery(createQueryClient(calls), "user-a");
  assert.deepEqual(calls[0], ["from", "wishlists"]);
  assert.equal(calls[1][0], "select");
  assert.deepEqual(calls[2], ["eq", "user_id", "user-a"]);
  assert.deepEqual(calls[3], ["order", "created_at", { ascending: false }]);
  assert.match(calls[1][1], /hotel:hotels\(/);
  assert.match(calls[1][1], /star_rating/);
  assert.match(calls[1][1], /main_image/);
  const selectedColumns = calls[1][1].split(",");
  for (const unsupported of ["description", "image_url", "rating", "price_per_night", "status"]) {
    assert.equal(selectedColumns.includes(unsupported), false);
  }
});

test("wishlist removal query is scoped to both owner and hotel", () => {
  const calls = [];
  ownedWishlistDeleteQuery(createQueryClient(calls), "user-a", "hotel-a");
  assert.deepEqual(calls.slice(0, 4), [
    ["from", "wishlists"],
    ["delete"],
    ["eq", "user_id", "user-a"],
    ["eq", "hotel_id", "hotel-a"],
  ]);
});

test("wishlist queries reject a missing owner", () => {
  const client = { from: () => assert.fail("query must reject before database access") };
  assert.throws(() => ownedWishlistQuery(client, ""), /authenticated user ID/);
  assert.throws(() => ownedWishlistDeleteQuery(client, null, "hotel-a"), /authenticated user ID/);
});

test("wishlist response mapping uses only persisted hotel fields", () => {
  const mapped = mapWishlistRow({
    id: "saved-row",
    hotel_id: "local-hotel-id",
    created_at: "2026-12-03T10:00:00Z",
    hotel: {
      id: "local-hotel-id",
      supplier_hotel_id: "liteapi-123",
      name: "Harbor House",
      address: "12 Shore Road",
      city: "Chennai",
      country: "India",
      star_rating: "4.5",
      main_image: "https://images.example/hotel.jpg",
      details: { description: "not exposed" },
    },
  });

  assert.deepEqual(mapped, {
    wishlistId: "saved-row",
    hotelId: "local-hotel-id",
    supplierHotelId: "liteapi-123",
    name: "Harbor House",
    address: "12 Shore Road",
    city: "Chennai",
    country: "India",
    starRating: 4.5,
    mainImage: "https://images.example/hotel.jpg",
    savedAt: "2026-12-03T10:00:00Z",
  });
});

test("wishlist mapping omits unsafe image URLs and handles missing related data", () => {
  const mapped = mapWishlistRow({ hotel: { name: "Safe Hotel", main_image: "javascript:alert(1)" } });
  assert.equal(mapped.name, "Safe Hotel");
  assert.equal(mapped.mainImage, null);
  assert.equal(mapped.hotelId, null);
});

test("duplicate saves return the existing row without a second insert", async () => {
  let inserts = 0;
  const row = { id: "already-saved" };
  const result = await saveWishlistIdempotently({
    findExisting: async () => row,
    create: async () => { inserts += 1; return row; },
  });
  assert.deepEqual(result, { row, created: false });
  assert.equal(inserts, 0);
});

test("a concurrent duplicate insert reads back the owner’s saved row", async () => {
  let reads = 0;
  const row = { id: "raced-row" };
  const result = await saveWishlistIdempotently({
    findExisting: async () => (++reads === 1 ? null : row),
    create: async () => null,
  });
  assert.deepEqual(result, { row, created: false });
  assert.equal(reads, 2);
});
