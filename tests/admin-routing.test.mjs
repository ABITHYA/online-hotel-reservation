import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const appDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "../src/app");

test("dedicated admin login route stays outside the protected admin layout", () => {
  const adminLoginRoute = resolve(appDirectory, "(public)/admin/login/page.js");
  const nestedAdminLoginRoute = resolve(appDirectory, "admin/login/page.js");
  const adminLayout = resolve(appDirectory, "admin/layout.js");

  assert.equal(existsSync(adminLoginRoute), true);
  assert.equal(existsSync(nestedAdminLoginRoute), false);
  assert.equal(existsSync(adminLayout), true);
});

test("admin route retains the server-side authorization guard and login redirect", () => {
  const layout = readFileSync(resolve(appDirectory, "admin/layout.js"), "utf8");

  assert.match(layout, /await requireAdmin\(\)/);
  assert.match(layout, /redirect\("\/admin\/login"\)/);
});
