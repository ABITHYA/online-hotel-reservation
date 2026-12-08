import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  canRequestRefund,
  mapCustomerComplaintDetail,
  ownsCustomerRecord,
  resolveComplaintStatus,
  resolveRefundDecision,
  validateComplaintInput,
  validateRefundInput,
} from "../src/lib/services/support/support-data.mjs";

test("customer ownership helper fails closed for mismatched and absent identities", () => {
  assert.equal(ownsCustomerRecord({ customer_id: "customer-a" }, "customer-a"), true);
  assert.equal(ownsCustomerRecord({ customer_id: "customer-a" }, "customer-b"), false);
  assert.equal(ownsCustomerRecord({ customer_id: "customer-a" }, null), false);
});

test("complaint input accepts owner-linked IDs only as UUIDs and validates bounded text", () => {
  const valid = validateComplaintInput({ booking_id: "123e4567-e89b-42d3-a456-426614174000", subject: "Room issue", category: "hotel", description: "The room was not ready when we arrived.", priority: "high" });
  assert.equal(valid.ok, true);
  assert.equal(validateComplaintInput({ booking_id: "someone-elses-reference", subject: "Room issue", category: "hotel", description: "The room was not ready when we arrived.", priority: "high" }).ok, false);
});

test("customer complaint response mapping removes internal messages and events", () => {
  const mapped = mapCustomerComplaintDetail({
    id: "case-1", status: "in_progress", description: "Request details",
    messages: [
      { id: "public", body: "We are looking into this", is_internal: false, created_at: "2026-12-01" },
      { id: "private", body: "Risk review", is_internal: true, created_at: "2026-12-01" },
    ],
    events: [
      { event_type: "status_changed", to_status: "in_progress", is_internal: false },
      { event_type: "admin_note", note: "Sensitive internal note", is_internal: true },
    ],
  });
  assert.deepEqual(mapped.messages.map((message) => message.id), ["public"]);
  assert.equal(mapped.events.length, 1);
  assert.equal(JSON.stringify(mapped).includes("Risk review"), false);
  assert.equal(JSON.stringify(mapped).includes("Sensitive internal note"), false);
});

test("complaint status updates accept only the persisted lifecycle", () => {
  assert.deepEqual(resolveComplaintStatus("open", "in_progress"), { ok: true, from: "open", to: "in_progress" });
  assert.equal(resolveComplaintStatus("open", "closed").ok, false);
});

test("refund request validation and captured amount checks reject invalid or excessive amounts", () => {
  assert.equal(validateRefundInput({ booking_reference: "SL-123", reason: "The hotel cancelled the stay", amount: "50.25" }).ok, true);
  assert.equal(validateRefundInput({ booking_reference: "SL-123", reason: "bad", amount: 10 }).ok, false);
  const captured = { status: "paid", amount: 100 };
  assert.equal(canRequestRefund(captured, 100, 0), true);
  assert.equal(canRequestRefund(captured, 60, 50), false);
  assert.equal(canRequestRefund({ status: "created", amount: 100 }, 10, 0), false);
});

test("refund decisions are reasoned, one-time transitions from requested", () => {
  assert.equal(resolveRefundDecision({ status: "requested" }, "approved", "Reviewed supplier cancellation").ok, true);
  assert.equal(resolveRefundDecision({ status: "approved" }, "approved", "Reviewed supplier cancellation").code, "REFUND_NOT_PENDING");
  assert.equal(resolveRefundDecision({ status: "requested" }, "refunded", "Done").code, "INVALID_DECISION");
});

test("database migration fences duplicate requests and refund totals and records every decision", () => {
  const sql = readFileSync(new URL("../docs/sql/phase16_customer_support_refunds.sql", import.meta.url), "utf8");
  assert.match(sql, /refund_requests_active_payment_uk[\s\S]*status in \('requested','approved','processing'\)/i);
  assert.match(sql, /for update/i);
  assert.match(sql, /v_payment\.amount - v_reserved/i);
  assert.match(sql, /insert into public\.refund_events/i);
  assert.match(sql, /is_internal = false[\s\S]*complaint_messages/i);
  const repo = readFileSync(new URL("../src/lib/db/support.repo.js", import.meta.url), "utf8");
  assert.match(repo, /customer_complaints[\s\S]*eq\("customer_id", customerId\)/);
  assert.match(repo, /refund_requests[\s\S]*eq\("customer_id", customerId\)/);
});

test("admin decisions cannot claim provider processing or refund completion", () => {
  assert.equal(resolveRefundDecision({ status: "requested" }, "processing", "Payment provider pending").ok, false);
  assert.equal(resolveRefundDecision({ status: "requested" }, "refunded", "Provider confirmed").ok, false);
  assert.equal(resolveRefundDecision({ status: "requested" }, "failed", "Provider failed").ok, false);
});

test("support admin routes require the existing server admin guard", () => {
  for (const path of ["../src/app/api/admin/complaints/route.js", "../src/app/api/admin/complaints/[id]/route.js", "../src/app/api/admin/refunds/route.js", "../src/app/api/admin/refunds/[id]/route.js"]) {
    const source = readFileSync(new URL(path, import.meta.url), "utf8");
    assert.match(source, /requireAdmin/);
  }
});
