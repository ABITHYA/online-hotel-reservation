
import { signOfferToken, verifyOfferToken } from "@/lib/security/offerToken";
import { toSnapshot, classifyOffer } from "@/lib/services/liteapi/offerSnapshot";
import { assertSameOrigin, parseJson } from "@/lib/security/request";
import { AppError } from "@/lib/utils/errors";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

const notFound = () =>
  Response.json(
    { success: false, error: { code: "NOT_FOUND", message: "Not found" } },
    { status: 404 }
  );

// A normalized offer like the ones rates.js produces
function offer({
  id = "O1",
  name = "Classic Room",
  total = 1000,
  ssp = 1150,
  tax = 100,
  tag = "NRFN",
  policies = [],
  rooms = 1,
  board = "RO",
  adults = 2,
  children = [],
  currency = "INR",
} = {}) {
  return {
    offerId: id,
    rooms: Array.from({ length: rooms }, (_, i) => ({
      occupancyNumber: i + 1,
      name,
      boardType: board,
      boardName: "Room Only",
      adults,
      childrenAges: children,
      cancellation: { refundableTag: tag, policies },
    })),
    price: {
      supplierTotal: { amount: total, currency },
      suggestedSellingPrice: { amount: ssp, currency },
      taxesPayableAtHotel: tax === null ? null : { amount: tax, currency },
    },
    payment: { types: ["NUITEE_PAY"], schedule: "now" },
  };
}

const policy = (cancelTime) => ({
  cancelTime,
  amount: 1000,
  currency: "INR",
  type: "amount",
  timezone: "GMT+0",
});

function codeOf(fn) {
  try {
    fn();
    return "NO_ERROR";
  } catch (e) {
    return e?.code ?? "UNKNOWN";
  }
}

export async function GET() {
  if (process.env.NODE_ENV === "production") return notFound();

  const results = [];
  const check = (name, pass, detail = null) =>
    results.push({ name, pass: Boolean(pass), detail });

  try {
    // ---------- token tests ----------
    const payload = {
      kind: "listed",
      hotelId: "lp1",
      snapshot: toSnapshot(offer()),
    };
    const token = signOfferToken(payload, { ttlSeconds: 60 });
    const [v, body, sig] = token.split(".");
    const flip = (s) =>
      s.slice(0, -1) + (s.endsWith("A") ? "B" : "A");

    const back = verifyOfferToken(token);
    check(
      "token: round trip returns the same data",
      back.hotelId === "lp1" &&
        back.snapshot.offerId === "O1" &&
        back.exp > back.iat
    );

    check(
      "token: tampered body is rejected",
      codeOf(() => verifyOfferToken([v, flip(body), sig].join("."))) ===
        "INVALID_OFFER_TOKEN"
    );

    check(
      "token: tampered signature is rejected",
      codeOf(() => verifyOfferToken([v, body, flip(sig)].join("."))) ===
        "INVALID_OFFER_TOKEN"
    );

    const edited = JSON.parse(
      Buffer.from(body, "base64url").toString("utf8")
    );
    edited.snapshot.price.supplierTotal.amount = 1;
    const forged = Buffer.from(JSON.stringify(edited)).toString("base64url");

    check(
      "token: a forged price with the old signature is rejected",
      codeOf(() => verifyOfferToken([v, forged, sig].join("."))) ===
        "INVALID_OFFER_TOKEN"
    );

    const old = signOfferToken(payload, {
      ttlSeconds: 60,
      now: Date.now() - 3600000,
    });

    check(
      "token: expired token is rejected",
      codeOf(() => verifyOfferToken(old)) === "OFFER_EXPIRED"
    );

    check(
      "token: malformed values are rejected",
      ["", "abc", "v1.a.b", "v2.x.y", undefined, 42].every(
        (t) =>
          codeOf(() => verifyOfferToken(t)) === "INVALID_OFFER_TOKEN"
      )
    );

    check(
      "token: the secret is not inside the token",
      !Buffer.from(body, "base64url")
        .toString("utf8")
        .includes(process.env.OFFER_TOKEN_SECRET)
    );

    // ---------- matcher tests ----------
    const exp = (o) => toSnapshot(o);
    let r;

    r = classifyOffer(exp(offer()), [offer({ id: "N1" })]);
    check(
      "match: identical offer is valid",
      r.status === "valid" &&
        r.changes.length === 0 &&
        r.match.offerId === "N1"
    );

    r = classifyOffer(exp(offer()), [offer({ id: "N1", total: 1100 })]);
    check(
      "match: price increase is changed, with the difference",
      r.status === "changed" &&
        JSON.stringify(r.changes) === '["price"]' &&
        r.priceDifference.amount === 100 &&
        r.priceDifference.percent === 10,
      r.priceDifference
    );

    r = classifyOffer(exp(offer()), [
      offer({ name: "Deluxe Room" }),
    ]);
    check(
      "match: a different room name is unavailable",
      r.status === "unavailable" && r.match === null
    );

    r = classifyOffer(exp(offer({ tag: "NRFN" })), [
      offer({ tag: "RFN" }),
    ]);
    check(
      "match: a different refundable tag is unavailable",
      r.status === "unavailable"
    );

    r = classifyOffer(
      exp(offer({ total: 1200 })),
      [
        offer({ id: "A", total: 1000 }),
        offer({ id: "B", total: 1200 }),
      ]
    );
    check(
      "match: duplicates, exact price wins and is valid",
      r.status === "valid" && r.match.offerId === "B"
    );

    r = classifyOffer(
      exp(offer({ total: 1150 })),
      [
        offer({ id: "A", total: 1000 }),
        offer({ id: "B", total: 1200 }),
      ]
    );
    check(
      "match: duplicates, nearest price is chosen and is changed",
      r.status === "changed" && r.match.offerId === "B"
    );

    r = classifyOffer(
      exp(
        offer({
          tag: "RFN",
          policies: [policy("2026-12-15 04:29:00")],
        })
      ),
      [
        offer({
          tag: "RFN",
          policies: [policy("2026-12-14 04:29:00")],
        }),
      ]
    );
    check(
      "match: a new cancellation deadline is changed",
      r.status === "changed" &&
        r.changes.includes("cancellationDeadline"),
      r.changes
    );

    r = classifyOffer(exp(offer({ tax: 100 })), [
      offer({ tax: 150 }),
    ]);
    check(
      "match: taxes payable at the hotel changing is changed",
      r.status === "changed" &&
        JSON.stringify(r.changes) === '["taxesPayableAtHotel"]'
    );

    r = classifyOffer(exp(offer({ rooms: 2 })), [
      offer({ rooms: 2 }),
    ]);
    check(
      "match: two identical rooms are valid",
      r.status === "valid"
    );

    r = classifyOffer(exp(offer({ rooms: 2 })), [
      offer({ rooms: 1 }),
    ]);
    check(
      "match: a different number of rooms is unavailable",
      r.status === "unavailable"
    );

    r = classifyOffer(exp(offer()), [
      offer({ currency: "USD" }),
    ]);
    check(
      "match: a different currency is changed, with no difference computed",
      r.status === "changed" &&
        r.changes.includes("price") &&
        r.priceDifference === null
    );

    r = classifyOffer(
      exp(offer({ children: [8, 5] })),
      [offer({ children: [5, 8] })]
    );
    check(
      "match: children ages are compared in any order",
      r.status === "valid"
    );

    r = classifyOffer(exp(offer()), [
      offer({ id: "N1" }),
      offer({ id: "N2" }),
    ]);
    check(
      "match: true duplicates are valid and the first is used",
      r.status === "valid" && r.match.offerId === "N1"
    );

    r = classifyOffer(exp(offer({ board: "RO" })), [
      offer({ board: "BB" }),
    ]);
    check(
      "match: a different board is unavailable",
      r.status === "unavailable"
    );
  } catch (e) {
    return fail(e);
  }

  const failed = results.filter((t) => !t.pass);

  return ok({
    allPassed: failed.length === 0,
    total: results.length,
    passed: results.length - failed.length,
    failed: failed.length,
    failedTests: failed,
  });
}

// Dev only: returns a copy of a REAL token with one change, so the live validate endpoint can be tested
export async function POST(request) {
  if (process.env.NODE_ENV === "production") return notFound();

  try {
    assertSameOrigin(request);
    const input = await parseJson(request);
    const payload = verifyOfferToken(input.token);
    const mutate = input.mutate;
    const snapshot = payload.snapshot;

    if (mutate === "price_up" || mutate === "price_down") {
      const factor = mutate === "price_up" ? 1.1 : 0.9;
      snapshot.price.supplierTotal.amount =
        Math.round(snapshot.price.supplierTotal.amount * factor * 100) / 100;
    } else if (mutate === "name") {
      snapshot.rooms[0].name = `${snapshot.rooms[0].name} (test)`;
    } else if (mutate !== "expire") {
      throw new AppError(
        "VALIDATION_ERROR",
        "mutate must be price_up, price_down, name or expire",
        400
      );
    }

    const token = signOfferToken(
      payload,
      mutate === "expire"
        ? { ttlSeconds: 60, now: Date.now() - 3600000 }
        : { ttlSeconds: 300 }
    );

    return ok({ mutate, token });
  } catch (e) {
    return fail(e);
  }
}
