import { liteapiRequest } from "@/lib/services/liteapi/client";
import { getLiteapiConfig } from "@/lib/services/liteapi/config";

export const dynamic = "force-dynamic";

function isoDate(offsetDays) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10); // YYYY-MM-DD, confirmed accepted by the sandbox
}

// Prints the real shape of every array in the response so nothing has to be guessed
function summarize(data) {
  const out = { topLevelKeys: Object.keys(data) };
  const firstItems = {};
  for (const [key, value] of Object.entries(data)) {
    if (Array.isArray(value)) {
      out[`${key}_length`] = value.length;
      if (value.length) firstItems[key] = JSON.stringify(value[0]).slice(0, 3500);
    }
  }
  if (Object.keys(firstItems).length) out.firstItems = firstItems;
  else out.sample = JSON.stringify(data).slice(0, 1500);
  return out;
}

function bad(message) {
  return Response.json({ success: false, error: message }, { status: 400 });
}

export async function GET(request) {
  if (process.env.NODE_ENV === "production") {
    return Response.json({ success: false, error: "Not found" }, { status: 404 });
  }

  const params = new URL(request.url).searchParams;
  const testCase = params.get("case");

  try {
    getLiteapiConfig();

    if (testCase === "places") {
      const q = (params.get("q") || "").trim();
      if (!q || q.length > 100) return bad("q is required (max 100 characters)");

      const data = await liteapiRequest({ path: "/data/places", query: { textQuery: q } });
      return Response.json({ success: true, case: "places", ...summarize(data) });
    }

    if (testCase === "rates") {
      const placeId = (params.get("placeId") || "").trim();
      const currency = (params.get("currency") || "INR").toUpperCase();
      const nationality = (params.get("nationality") || "IN").toUpperCase();
      const adults = Number(params.get("adults") || 2);
      const rooms = Number(params.get("rooms") || 1);
      const children = (params.get("children") || "").split(",").filter(Boolean).map(Number);

      if (!/^[\w-]{5,300}$/.test(placeId)) return bad("placeId is missing or malformed");
      if (!/^[A-Z]{3}$/.test(currency)) return bad("currency must be 3 letters");
      if (!/^[A-Z]{2}$/.test(nationality)) return bad("nationality must be 2 letters");
      if (!Number.isInteger(adults) || adults < 1 || adults > 6) return bad("adults must be 1 to 6");
      if (!Number.isInteger(rooms) || rooms < 1 || rooms > 4) return bad("rooms must be 1 to 4");
      if (children.length > 4 || children.some((a) => !Number.isInteger(a) || a < 0 || a > 17)) {
        return bad("children must be up to 4 comma-separated ages, 0 to 17");
      }

      // HYPOTHESIS: child ages go in a `children` list; the response will confirm or deny it
      const occupancy = { adults, ...(children.length ? { children } : {}) };

      const body = {
        placeId,
        checkin: isoDate(30),
        checkout: isoDate(32),
        currency,
        guestNationality: nationality,
        occupancies: Array.from({ length: rooms }, () => occupancy),
      };

      const data = await liteapiRequest({
        method: "POST",
        path: "/hotels/rates",
        body,
        timeoutMs: 30000,
      });
            if (params.get("view") === "occupancy") {
        const hotel = data.data?.[0];
        const roomType = hotel?.roomTypes?.[0];
        return Response.json({
          success: true,
          case: "rates-occupancy",
          requestedOccupancies: body.occupancies.length,
          hotelId: hotel?.hotelId ?? null,
          roomTypeName: roomType?.name ?? null, // may be null if the name lives on the rate instead
          roomTypeKeys: roomType ? Object.keys(roomType) : null,
          ratesCount: roomType?.rates?.length ?? null,
          rates: (roomType?.rates ?? []).map((r) => ({
            name: r?.name ?? null,
            occupancyNumber: r?.occupancyNumber ?? null,
            adultCount: r?.adultCount ?? null,
            childCount: r?.childCount ?? null,
          })),
          // rate counts for the first 10 offers, to check this isn't a one-off
          offerRateCounts: (hotel?.roomTypes ?? []).slice(0, 10).map((rt) => rt?.rates?.length ?? null),
        });
      }
      return Response.json({ success: true, case: "rates", request: body, ...summarize(data) });
    }

    return bad("case must be 'places' or 'rates'");
  } catch (e) {
    // Dev-only: also show the supplier's own error body so we learn its real shape
    const supplier = e?.supplier
      ? { status: e.supplier.status, body: JSON.stringify(e.supplier.body)?.slice(0, 1500) }
      : undefined;
    return Response.json(
      { success: false, error: { code: e?.code ?? "INTERNAL_ERROR", message: e?.message ?? "error" }, supplier },
      { status: e?.status ?? 500 }
    );
  }
}