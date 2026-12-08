import assert from "node:assert/strict";
import test from "node:test";

import {
  ADMIN_HOTEL_LIST_COLUMNS,
  ADMIN_ROOM_LIST_COLUMNS,
  adminHotelsListQuery,
  adminRoomsListQuery,
  buildAdminListResponse,
  withAdminAuthorization,
} from "../src/lib/services/admin/admin-data.mjs";

function createQueryClient(calls) {
  const query = {
    select(...args) { calls.push(["select", ...args]); return this; },
    order(...args) { calls.push(["order", ...args]); return this; },
    range(...args) { calls.push(["range", ...args]); return this; },
  };
  return { from(table) { calls.push(["from", table]); return query; } };
}

test("hotel and room listing queries use only Phase 2 schema columns and paginate", () => {
  const hotelCalls = [];
  adminHotelsListQuery(createQueryClient(hotelCalls), { offset: 25, limit: 25 });
  assert.deepEqual(hotelCalls, [
    ["from", "hotels"],
    ["select", ADMIN_HOTEL_LIST_COLUMNS, { count: "exact" }],
    ["order", "name", { ascending: true }],
    ["range", 25, 49],
  ]);
  for (const column of ["id", "supplier", "supplier_hotel_id", "name", "address", "city", "country", "star_rating", "main_image", "details", "last_synced_at", "created_at"]) {
    assert.ok(ADMIN_HOTEL_LIST_COLUMNS.split(",").includes(column), `hotel column ${column}`);
  }
  assert.equal(ADMIN_HOTEL_LIST_COLUMNS.includes("status"), false);

  const roomCalls = [];
  adminRoomsListQuery(createQueryClient(roomCalls), { offset: 0, limit: 25 });
  assert.deepEqual(roomCalls, [
    ["from", "rooms"],
    ["select", ADMIN_ROOM_LIST_COLUMNS, { count: "exact" }],
    ["order", "created_at", { ascending: false }],
    ["range", 0, 24],
  ]);
  for (const column of ["id", "hotel_id", "supplier_room_id", "name", "created_at"]) {
    assert.ok(ADMIN_ROOM_LIST_COLUMNS.includes(column), `room column ${column}`);
  }
  assert.match(ADMIN_ROOM_LIST_COLUMNS, /hotel:hotels\(name,supplier_hotel_id\)/);
  assert.equal(ADMIN_ROOM_LIST_COLUMNS.includes("availability"), false);
});

test("hotel and room catalog data is not queried when admin authorization fails", async () => {
  let queryCalled = false;
  await assert.rejects(
    withAdminAuthorization(async () => { throw new Error("forbidden"); }, async () => {
      queryCalled = true;
      return "unreachable";
    }),
    /forbidden/
  );
  assert.equal(queryCalled, false);
});

test("catalog API response shape includes only the requested collection and pagination", () => {
  const hotel = { id: "hotel-id", name: "Harbor House" };
  const room = { id: "room-id", name: "Ocean Suite", hotel: { name: "Harbor House" } };
  const pagination = { page: 2, limit: 25 };
  assert.deepEqual(buildAdminListResponse("hotels", { rows: [hotel], total: 26 }, pagination), {
    hotels: [hotel],
    pagination: { page: 2, limit: 25, total: 26 },
  });
  assert.deepEqual(buildAdminListResponse("rooms", { rows: [room], total: 1 }, pagination), {
    rooms: [room],
    pagination: { page: 2, limit: 25, total: 1 },
  });
});
