import assert from "node:assert/strict";
import test from "node:test";

// In-memory model for the SQL RPC claim contract. Database concurrency and SQL
// execution still require applying the migration to a disposable PostgreSQL DB.
function eventClaims() {
  const rows = new Map();
  return {
    rows,
    claim({ provider = "razorpay", eventId, token, now, leaseMs = 300_000, event = {} }) {
      const key = `${provider}:${eventId}`;
      const row = rows.get(key);
      if (!row) {
        rows.set(key, { status: "received", token, claimedAt: now, createdAt: now, event });
        return "claimed";
      }
      if (row.status === "processed") return "processed";
      const expired = row.status === "received" && (
        (row.claimedAt != null && now - row.claimedAt >= leaseMs) ||
        (row.claimedAt == null && now - row.createdAt >= 600_000)
      );
      if (row.status === "failed" || expired) {
        Object.assign(row, { status: "received", token, claimedAt: now });
        return "claimed";
      }
      return "busy";
    },
    complete(eventId, token) {
      const row = rows.get(`razorpay:${eventId}`);
      if (!row || row.status !== "received" || row.token !== token) return false;
      Object.assign(row, { status: "processed", token: null, claimedAt: null });
      return true;
    },
  };
}

test("concurrent deliveries produce one active claim", async () => {
  const claims = eventClaims();
  const results = await Promise.all([
    Promise.resolve().then(() => claims.claim({ eventId: "evt-1", token: "a", now: 1_000 })),
    Promise.resolve().then(() => claims.claim({ eventId: "evt-1", token: "b", now: 1_000 })),
  ]);
  assert.deepEqual(results.sort(), ["busy", "claimed"]);
});

test("an expired received claim can be reclaimed", () => {
  const claims = eventClaims();
  claims.claim({ eventId: "evt-2", token: "old", now: 1_000 });
  assert.equal(claims.claim({ eventId: "evt-2", token: "new", now: 302_000 }), "claimed");
});

test("failed events can be retried with a new claim", () => {
  const claims = eventClaims();
  claims.claim({ eventId: "evt-3", token: "first", now: 1_000 });
  Object.assign(claims.rows.get("razorpay:evt-3"), { status: "failed", token: null, claimedAt: null });
  assert.equal(claims.claim({ eventId: "evt-3", token: "retry", now: 2_000 }), "claimed");
});

test("retry preserves the original payload when a duplicate delivery differs", () => {
  const claims = eventClaims();
  const payloadA = { event: "payment.captured", payment: { id: "pay-original" } };
  const payloadB = { event: "payment.captured", payment: { id: "pay-retry" } };
  claims.claim({ eventId: "evt-payload", token: "first", now: 1_000, event: payloadA });
  Object.assign(claims.rows.get("razorpay:evt-payload"), { status: "failed", token: null, claimedAt: null });

  assert.equal(claims.claim({ eventId: "evt-payload", token: "retry", now: 2_000, event: payloadB }), "claimed");
  assert.deepEqual(claims.rows.get("razorpay:evt-payload").event, payloadA);
});

test("processed events are duplicates and never reclaimed", () => {
  const claims = eventClaims();
  claims.claim({ eventId: "evt-4", token: "first", now: 1_000 });
  assert.equal(claims.complete("evt-4", "first"), true);
  assert.equal(claims.claim({ eventId: "evt-4", token: "second", now: 999_999 }), "processed");
});

test("legacy received rows use created_at and the conservative ten-minute age", () => {
  const claims = eventClaims();
  claims.rows.set("razorpay:evt-5", { status: "received", token: null, claimedAt: null, createdAt: 1_000 });
  assert.equal(claims.claim({ eventId: "evt-5", token: "early", now: 600_999 }), "busy");
  assert.equal(claims.claim({ eventId: "evt-5", token: "late", now: 601_000 }), "claimed");
});

test("a stale worker cannot complete after another token reclaims the event", () => {
  const claims = eventClaims();
  claims.claim({ eventId: "evt-6", token: "old", now: 1_000 });
  claims.claim({ eventId: "evt-6", token: "new", now: 302_000 });
  assert.equal(claims.complete("evt-6", "old"), false);
  assert.equal(claims.complete("evt-6", "new"), true);
});
