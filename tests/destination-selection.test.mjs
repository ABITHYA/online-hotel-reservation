import test from "node:test";
import assert from "node:assert/strict";
import {
  buildHotelSearchParams,
  findMatchingDestination,
  hasValidDestinationSelection,
} from "../src/lib/search/destinationSelection.mjs";

const destinations = [
  { placeId: "test_place_kerala_001", name: "Kerala, India" },
  { placeId: "test_place_jaipur_001", name: "Jaipur, India" },
  { placeId: "test_place_goa_001", name: "Goa, India" },
];

test("resolves Explore destinations only from supplier suggestions", () => {
  for (const name of ["Kerala", "Jaipur", "Goa"]) {
    assert.equal(findMatchingDestination(destinations, name)?.name, `${name}, India`);
  }
  assert.equal(findMatchingDestination([{ name: "Kochi, India", placeId: "test_place_kochi_001" }], "Kerala"), null);
});

test("requires a selected supplier object synchronized with the input", () => {
  const selected = destinations[0];
  assert.equal(hasValidDestinationSelection(selected, "Kerala, India"), true);
  assert.equal(hasValidDestinationSelection(selected, "Jaipur"), false);
  assert.equal(hasValidDestinationSelection(null, "Kerala, India"), false);
  assert.equal(hasValidDestinationSelection({ ...selected, placeId: "" }, "Kerala, India"), false);
});

test("passes the selected supplier place ID and preserves occupancy in search params", () => {
  const place = destinations[1];
  const params = buildHotelSearchParams(place, {
    checkIn: "2027-01-10",
    checkOut: "2027-01-13",
    adults: 3,
    rooms: 2,
    children: [5, 9],
  });
  assert.equal(params.get("placeId"), place.placeId);
  assert.equal(params.get("destination"), place.name);
  assert.equal(params.get("checkIn"), "2027-01-10");
  assert.equal(params.get("checkOut"), "2027-01-13");
  assert.equal(params.get("adults"), "3");
  assert.equal(params.get("rooms"), "2");
  assert.deepEqual(JSON.parse(params.get("childAges")), [5, 9]);
});
