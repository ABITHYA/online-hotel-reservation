import test from "node:test";
import assert from "node:assert/strict";
import {
  buildHotelSearchParams,
  DESTINATION_PLACE_TYPE_QUERY,
  destinationAutocompleteUrl,
  findMatchingDestination,
  hasValidDestinationSelection,
  mapDestinationSuggestions,
  readDestinationResponse,
} from "../src/lib/search/destinationSelection.mjs";

test("LiteAPI destination lookup includes cities and state/district regions", () => {
  assert.deepEqual(DESTINATION_PLACE_TYPE_QUERY.split(","), [
    "locality",
    "administrative_area_level_1",
    "administrative_area_level_2",
  ]);
});

test("state-level destinations such as Goa, India are kept as suggestions", () => {
  const [goa] = mapDestinationSuggestions([{
    placeId: "liteapi_goa_state_01",
    displayName: { text: "Goa" },
    formattedAddress: "India",
    types: ["administrative_area_level_1", "geocode", "political"],
  }]);
  assert.equal(goa?.name, "Goa");
  assert.equal(goa?.address, "India");
});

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

test("prefers the Indian place over same-named towns abroad", () => {
  const delhi = [
    { placeId: "test_place_delhi_ny", name: "Delhi", address: "NY, USA" },
    { placeId: "test_place_delhi_in", name: "Delhi", address: "India" },
  ];
  assert.equal(findMatchingDestination(delhi, "Delhi")?.placeId, "test_place_delhi_in");
  assert.equal(findMatchingDestination([delhi[0]], "Delhi")?.placeId, "test_place_delhi_ny");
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

test("destination autocomplete maps Chennai locations and excludes hotel properties", () => {
  const suggestions = mapDestinationSuggestions([
    {
      placeId: "liteapi_chennai_city_01",
      displayName: { text: "Chennai" },
      formattedAddress: "Tamil Nadu, India",
      types: ["locality", "political"],
    },
    {
      placeId: "liteapi_chennai_hotel_01",
      displayName: { text: "Radisson Blu Hotel & Suites GRT Chennai" },
      types: ["lodging", "establishment"],
    },
  ]);

  assert.equal(suggestions.length, 1);
  assert.deepEqual(suggestions[0], {
    placeId: "liteapi_chennai_city_01",
    name: "Chennai",
    address: "Tamil Nadu, India",
    types: ["locality", "political"],
    type: "destination",
  });
});

test("destination requests use the destination API and preserve the selected identifier", () => {
  const url = destinationAutocompleteUrl("  Chennai ");
  assert.equal(url, "/api/hotels/destinations?q=Chennai");
  assert.equal(url.includes("/names"), false);

  const [selected] = mapDestinationSuggestions([{
    placeId: "liteapi_chennai_city_01",
    name: "Chennai",
    types: ["locality"],
  }]);
  assert.equal(hasValidDestinationSelection(selected, "Chennai"), true);
  const params = buildHotelSearchParams(selected, {
    checkIn: "2027-01-10",
    checkOut: "2027-01-13",
    adults: 2,
    rooms: 1,
    children: [],
  });
  assert.equal(params.get("placeId"), "liteapi_chennai_city_01");
  assert.equal(params.get("destination"), "Chennai");
});

test("clearing or changing destination text invalidates a previously selected place", () => {
  const selected = {
    placeId: "liteapi_chennai_city_01",
    name: "Chennai",
  };
  assert.equal(hasValidDestinationSelection(selected, "Chennai"), true);
  assert.equal(hasValidDestinationSelection(selected, ""), false);
  assert.equal(hasValidDestinationSelection(selected, "Chennai South"), false);
});

test("destination API errors provide a useful message", () => {
  assert.throws(
    () => readDestinationResponse({ ok: false }, { error: { message: "Try again shortly" } }),
    /Try again shortly/
  );
  assert.deepEqual(
    readDestinationResponse({ ok: true }, { success: true, data: { destinations: [] } }),
    []
  );
  assert.throws(
    () => readDestinationResponse({ ok: true }, { success: true, data: {} }),
    /invalid response/i
  );
  assert.throws(
    () => readDestinationResponse(
      { ok: false, status: 502 },
      { success: false, error: { code: "SUPPLIER_ERROR", message: "Hotel supplier is unavailable" } }
    ),
    /Destination suggestions are temporarily unavailable/i
  );
});
