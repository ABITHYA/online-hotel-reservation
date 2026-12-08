import assert from "node:assert/strict";
import test from "node:test";

import { resolveLiteapiConfiguration } from "../src/lib/services/liteapi/configuration.mjs";

test("missing LiteAPI key is rejected without a credential value in the error", () => {
  assert.throws(
    () => resolveLiteapiConfiguration({}, "production"),
    (error) => error.code === "CONFIG_MISSING" && error.message === "Hotel supplier is not configured"
  );
});

test("sandbox configuration is accepted with a sandbox key", () => {
  const config = resolveLiteapiConfiguration({ LITEAPI_API_KEY: "sand_test-key" }, "development");

  assert.equal(config.mode, "sandbox");
  assert.equal(config.baseUrl, "https://api.liteapi.travel/v3.0");
  assert.equal(config.bookBaseUrl, null);
});

test("production configuration requires an explicit production mode", () => {
  assert.throws(
    () => resolveLiteapiConfiguration({ LITEAPI_API_KEY: "synthetic-key" }, "production"),
    (error) => error.code === "CONFIG_MISSING" && /LITEAPI_MODE/.test(error.message)
  );
});

test("sandbox mode cannot silently be used by a production deployment", () => {
  assert.throws(
    () => resolveLiteapiConfiguration({ LITEAPI_API_KEY: "sand_test-key", LITEAPI_MODE: "sandbox" }, "production"),
    (error) => error.code === "CONFIG_INVALID"
  );
});

test("Vercel Preview can use an explicit sandbox configuration with production NODE_ENV", () => {
  const config = resolveLiteapiConfiguration({
    LITEAPI_API_KEY: "sand_preview-key",
    LITEAPI_MODE: "sandbox",
    VERCEL_ENV: "preview",
  }, "production");

  assert.equal(config.mode, "sandbox");
});

test("explicit production configuration is accepted only in production runtime", () => {
  const config = resolveLiteapiConfiguration({
    LITEAPI_API_KEY: "synthetic-production-key",
    LITEAPI_MODE: "production",
    LITEAPI_BASE_URL: "https://api.liteapi.travel/v3.0",
    LITEAPI_BOOK_BASE_URL: "https://book.liteapi.travel/v3.0",
  }, "production");

  assert.equal(config.mode, "production");
  assert.equal(config.bookBaseUrl, "https://book.liteapi.travel/v3.0");
  assert.throws(
    () => resolveLiteapiConfiguration({ LITEAPI_API_KEY: "synthetic-key", LITEAPI_MODE: "production" }, "development"),
    (error) => error.code === "CONFIG_INVALID"
  );
});

test("invalid supplier URLs are rejected", () => {
  assert.throws(
    () => resolveLiteapiConfiguration({ LITEAPI_API_KEY: "sand_test-key", LITEAPI_BASE_URL: "http://example.com" }, "development"),
    (error) => error.code === "CONFIG_INVALID"
  );
});
