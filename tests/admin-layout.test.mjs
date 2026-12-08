import assert from "node:assert/strict";
import test from "node:test";
import { getAdminLayoutAccess } from "../src/lib/services/admin/admin-layout.mjs";

test("unauthenticated users are directed to the admin login", () => {
  assert.deepEqual(
    getAdminLayoutAccess({ code: "UNAUTHENTICATED", status: 401 }),
    { state: "login_required" }
  );
});

test("authenticated customers receive the unauthorized state", () => {
  assert.deepEqual(
    getAdminLayoutAccess({ code: "FORBIDDEN", status: 403 }),
    { state: "unauthorized" }
  );
});

test("Supabase and profile failures render an error state", () => {
  assert.deepEqual(
    getAdminLayoutAccess({ code: "CONFIG_MISSING", status: 500 }),
    { state: "error" }
  );
  assert.deepEqual(
    getAdminLayoutAccess({ code: "DB_ERROR", status: 500 }),
    { state: "error" }
  );
});

test("a successfully authorized admin can render the dashboard", () => {
  assert.deepEqual(getAdminLayoutAccess(null), { state: "authorized" });
});
