import test from "node:test";
import assert from "node:assert/strict";
import { validateProfileUpdate } from "../src/lib/validation/profile-input.mjs";

test("profile updates trim allowed values and clear an empty phone", () => {
  assert.deepEqual(validateProfileUpdate({ full_name: "  Ada Lovelace  ", phone: "  " }), {
    ok: true,
    updates: { full_name: "Ada Lovelace", phone: null },
  });
});

test("profile WhatsApp consent accepts and persists only explicit booleans", () => {
  assert.deepEqual(validateProfileUpdate({ whatsapp_notifications_enabled: true }), {
    ok: true,
    updates: { whatsapp_notifications_enabled: true },
  });
  assert.deepEqual(validateProfileUpdate({ whatsapp_notifications_enabled: false }), {
    ok: true,
    updates: { whatsapp_notifications_enabled: false },
  });
  assert.equal(validateProfileUpdate({ whatsapp_notifications_enabled: "true" }).ok, false);
  assert.equal(validateProfileUpdate({ whatsapp_notifications_enabled: null }).ok, false);
});

test("profile updates reject client-supplied identity and role fields", () => {
  for (const input of [
    { id: "another-user", full_name: "Ada Lovelace" },
    { role: "admin", phone: "+91 9876543210" },
    { email: "changed@example.com", full_name: "Ada Lovelace" },
  ]) {
    assert.equal(validateProfileUpdate(input).ok, false);
  }
});

test("profile updates reject missing or invalid names", () => {
  for (const input of [null, [], {}, { full_name: "A" }, { full_name: 42 }, { full_name: `A${"b".repeat(100)}` }]) {
    assert.equal(validateProfileUpdate(input).ok, false);
  }
});

test("profile updates reject invalid phone values", () => {
  assert.equal(validateProfileUpdate({ phone: 123 }).ok, false);
  assert.equal(validateProfileUpdate({ phone: `1${"2".repeat(20)}` }).ok, false);
  assert.equal(validateProfileUpdate({ phone: "123\n456" }).ok, false);
  assert.equal(validateProfileUpdate({ phone: "call-me" }).ok, false);
});
