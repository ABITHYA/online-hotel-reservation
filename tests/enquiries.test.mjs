import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  mapCustomerEnquiry,
  normalizeEnquiryStatus,
  scopeCustomerEnquiryQuery,
  validateEnquiryResponse,
} from "../src/lib/services/enquiries/enquiries-data.mjs";
import {
  deliverEnquiryResponseEmail,
  prepareEnquiryResponseEmail,
} from "../src/lib/services/enquiries/enquiry-response-email.mjs";

test("admin response validation trims text and rejects malformed or oversized values", () => {
  assert.deepEqual(validateEnquiryResponse({ response: "  We are looking into this.  " }), { ok: true, response: "We are looking into this." });
  assert.equal(validateEnquiryResponse({ response: "x" }).ok, false);
  assert.equal(validateEnquiryResponse({ response: `x${"a".repeat(5000)}` }).ok, false);
  assert.equal(validateEnquiryResponse({ response: "reply", admin_id: "forged" }).ok, false);
  assert.equal(validateEnquiryResponse({ response: "bad\u0000text" }).ok, false);
});

test("customer enquiry mapping returns message and all replies without private admin or account data", () => {
  const mapped = mapCustomerEnquiry({
    id: "enquiry-1",
    user_id: "private-user-id",
    email: "private@example.test",
    admin_notes: "internal only",
    subject: "Booking help",
    message: "Please help with my booking.",
    status: "in_progress",
    created_at: "2026-12-01T12:00:00Z",
    responses: [
      { id: "reply-2", response_text: "Second update.", created_at: "2026-12-03T12:00:00Z", admin_id: "private-admin" },
      { id: "reply-1", response_text: "We are checking.", created_at: "2026-12-02T12:00:00Z", email_status: "not_configured" },
    ],
  });
  assert.deepEqual(mapped, {
    id: "enquiry-1",
    subject: "Booking help",
    message: "Please help with my booking.",
    createdAt: "2026-12-01T12:00:00Z",
    status: "open",
    responses: [
      { id: "reply-1", message: "We are checking.", createdAt: "2026-12-02T12:00:00Z" },
      { id: "reply-2", message: "Second update.", createdAt: "2026-12-03T12:00:00Z" },
    ],
  });
  assert.equal(Object.hasOwn(mapped, "user_id"), false);
  assert.equal(Object.hasOwn(mapped, "admin_notes"), false);
  assert.equal(Object.hasOwn(mapped.responses[0], "admin_id"), false);
  assert.equal(Object.hasOwn(mapped.responses[0], "email_status"), false);
});

test("customer enquiry query is always scoped to the authenticated owner ID", () => {
  const calls = [];
  const query = { eq(column, value) { calls.push([column, value]); return this; } };
  assert.equal(scopeCustomerEnquiryQuery(query, "customer-1"), query);
  assert.deepEqual(calls, [["user_id", "customer-1"]]);
  assert.throws(() => scopeCustomerEnquiryQuery(query, ""), /verified customer ID/);
});

test("legacy enquiry statuses map to the supported customer/admin status set", () => {
  assert.equal(normalizeEnquiryStatus("new"), "open");
  assert.equal(normalizeEnquiryStatus("in_progress"), "open");
  assert.equal(normalizeEnquiryStatus("awaiting_customer"), "awaiting_customer");
  assert.equal(normalizeEnquiryStatus("resolved"), "resolved");
});

test("Phase 19 RLS grants customers reads only for their own enquiries and replies", () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const migration = fs.readFileSync(path.resolve(here, "../docs/sql/phase19_enquiry_responses.sql"), "utf8");
  assert.match(migration, /alter table public\.enquiry_responses enable row level security/i);
  assert.match(migration, /create policy enquiries_customer_select_own[\s\S]*?using \(user_id = \(select auth\.uid\(\)\)\)/i);
  assert.match(migration, /create policy enquiry_responses_customer_select_own[\s\S]*?e\.user_id = \(select auth\.uid\(\)\)/i);
  assert.match(migration, /grant select \(id, enquiry_id, response_text, created_at\)[\s\S]*?to authenticated/i);
  assert.doesNotMatch(migration, /grant select \([^)]*admin_notes[^)]*\)\s+on table public\.enquiries to authenticated/i);
});

test("response email escapes user content and uses only a valid configured sender", async () => {
  const email = prepareEnquiryResponseEmail({
    enquiry: { id: "enquiry-1", subject: "<script>subject</script>", email: "customer@example.test" },
    response: { id: "reply-1", response: "<script>alert(1)</script>" },
    from: "Staylane Support <support@example.test>",
  });
  assert.ok(email);
  assert.match(email.html, /&lt;script&gt;/);
  assert.doesNotMatch(email.html, /<script>/);
  assert.equal(email.to, "customer@example.test");
  assert.equal(prepareEnquiryResponseEmail({ enquiry: { id: "x", subject: "Hello", email: "bad" }, response: "Text", from: "bad" }), null);

  const delivered = await deliverEnquiryResponseEmail(email, async (_payload, options) => {
    assert.equal(options.idempotencyKey, "enquiry-response/enquiry-1/reply-1");
    return { data: { id: "resend-id" }, error: null };
  });
  assert.deepEqual(delivered, { status: "sent", emailId: "resend-id" });
  assert.deepEqual(await deliverEnquiryResponseEmail(email, async () => ({ data: null, error: new Error("failed") })), { status: "failed", emailId: null });
  assert.deepEqual(await deliverEnquiryResponseEmail(email, async () => { throw new Error("network"); }), { status: "unknown", emailId: null });
  assert.deepEqual(await deliverEnquiryResponseEmail(null, null), { status: "not_configured", emailId: null });
});
