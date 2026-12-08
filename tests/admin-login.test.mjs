import test from "node:test";
import assert from "node:assert/strict";
import { getAdminLoginOutcome } from "../src/lib/services/auth/admin-login.mjs";

const successfulLogin = { ok: true, payload: { success: true } };

test("admin login allows a profile verified as admin", () => {
  const outcome = getAdminLoginOutcome(successfulLogin, {
    ok: true,
    payload: { success: true, data: { profile: { role: "admin" } } },
  });
  assert.deepEqual(outcome, { state: "admin" });
});

test("admin login denies an authenticated customer", () => {
  const outcome = getAdminLoginOutcome(successfulLogin, {
    ok: true,
    payload: { success: true, data: { profile: { role: "customer" } } },
  });
  assert.equal(outcome.state, "unauthorized");
  assert.match(outcome.message, /Unauthorized Access/);
});

test("admin login fails closed when the profile cannot be verified", () => {
  const outcome = getAdminLoginOutcome(successfulLogin, {
    ok: false,
    payload: { success: false },
  });
  assert.equal(outcome.state, "error");
});

test("admin login reports invalid credentials without requesting a profile", () => {
  const outcome = getAdminLoginOutcome({
    ok: false,
    payload: { success: false, error: { message: "Invalid login credentials" } },
  }, null);
  assert.deepEqual(outcome, { state: "error", message: "Invalid login credentials" });
});
