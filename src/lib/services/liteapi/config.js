import "server-only";
import { AppError } from "@/lib/utils/errors";

const DEFAULT_BASE_URL = "https://api.liteapi.travel/v3.0";
// Prebook and book calls go to LiteAPI's separate booking host. Defaulted like
// the search host, so an environment without LITEAPI_BOOK_BASE_URL can still book.
const DEFAULT_BOOK_BASE_URL = "https://book.liteapi.travel/v3.0";

function cleanBase(value, name) {
  if (!value) return null;
  let url;
  try {
    url = new URL(value.trim());
  } catch {
    throw new AppError("CONFIG_INVALID", `${name} is not a valid URL`, 500);
  }
  // Only ever talk to LiteAPI over HTTPS
  if (url.protocol !== "https:" || !url.hostname.endsWith("liteapi.travel")) {
    throw new AppError("CONFIG_INVALID", `${name} must be an https liteapi.travel URL`, 500);
  }
  return url.toString().replace(/\/+$/, "");
}

export function getLiteapiConfig() {
  const apiKey = process.env.LITEAPI_API_KEY?.trim();
  const mode = (process.env.LITEAPI_MODE || "sandbox").trim().toLowerCase();

  if (!apiKey) {
    throw new AppError("CONFIG_MISSING", "LITEAPI_API_KEY is not set", 500);
  }
  if (mode !== "sandbox" && mode !== "production") {
    throw new AppError("CONFIG_INVALID", "LITEAPI_MODE must be sandbox or production", 500);
  }
  // Guard against accidentally using a live key during development
  if (mode === "sandbox" && !apiKey.startsWith("sand_")) {
    throw new AppError(
      "CONFIG_INVALID",
      "LITEAPI_MODE is sandbox but the key does not look like a sandbox key",
      500
    );
  }
  if (mode === "production" && process.env.NODE_ENV !== "production") {
    throw new AppError("CONFIG_INVALID", "Production supplier mode is blocked outside production", 500);
  }

  return {
    apiKey,
    mode,
    baseUrl: cleanBase(process.env.LITEAPI_BASE_URL, "LITEAPI_BASE_URL") ?? DEFAULT_BASE_URL,
    bookBaseUrl: cleanBase(process.env.LITEAPI_BOOK_BASE_URL, "LITEAPI_BOOK_BASE_URL") ?? DEFAULT_BOOK_BASE_URL,
  };
}