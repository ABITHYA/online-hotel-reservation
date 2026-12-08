import "server-only";
import { AppError } from "@/lib/utils/errors";
import { getLiteapiConfig } from "./config";
import { makeLiteapiDiagnosticRequest, redactDiagnosticBody, redactDiagnosticText } from "./diagnostics.mjs";

const DEFAULT_TIMEOUT_MS = 15000;

function buildUrl(base, path, query) {
  if (typeof path !== "string" || !path.startsWith("/") || path.includes("..") || path.includes("://")) {
    throw new AppError("INTERNAL_ERROR", "Invalid supplier path", 500);
  }
  const url = new URL(base + path);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === undefined || value === null || value === "") continue;
    url.searchParams.set(key, String(value));
  }
  return url;
}

// Maps supplier HTTP status codes to safe errors. The raw supplier body stays
// on err.supplier for services to inspect; it is never sent to the client.
function mapStatus(status, body) {
  let err;
  if (status === 401 || status === 403) {
    console.error("[liteapi] authentication rejected", status);
    err = new AppError("SUPPLIER_AUTH", "Hotel supplier configuration error", 502);
  } else if (status === 404) {
    err = new AppError("SUPPLIER_NOT_FOUND", "Hotel supplier could not find the requested data", 404);
  } else if (status === 429) {
    err = new AppError("SUPPLIER_RATE_LIMITED", "Hotel supplier is busy. Please try again shortly", 503);
  } else if (status >= 400 && status < 500) {
    err = new AppError("SUPPLIER_REJECTED", "Hotel supplier rejected the request", 400);
  } else {
    console.error("[liteapi] supplier error", status);
    err = new AppError("SUPPLIER_ERROR", "Hotel supplier is unavailable", 502);
  }
  err.supplier = { status, body };
  return err;
}

/**
 * One call to LiteAPI. Paths are supplied by the caller; none are hardcoded here.
 * No automatic retries: booking calls must never be repeated blindly.
 */
export async function liteapiRequest({
  method = "GET",
  path,
  query,
  body,
  service = "search", // "book" uses LITEAPI_BOOK_BASE_URL, if the docs say booking has its own host
  timeoutMs = DEFAULT_TIMEOUT_MS,
  diagnostics = false,
}) {
  const cfg = getLiteapiConfig();
  const base = service === "book" ? cfg.bookBaseUrl : cfg.baseUrl;
  if (!base) {
    console.error("[liteapi] configuration error", {
      code: "CONFIG_MISSING",
      missingEnvironmentVariables: ["LITEAPI_BOOK_BASE_URL"],
      service,
      mode: cfg.mode,
    });
    throw new AppError("CONFIG_MISSING", "Hotel supplier is not configured", 500);
  }

  const url = buildUrl(base, path, query);
  const diagnosticRequest = diagnostics ? makeLiteapiDiagnosticRequest(url, cfg.apiKey) : null;
  if (diagnosticRequest) {
    console.info(`[liteapi:${diagnostics}] request`, { method, ...diagnosticRequest });
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let res;
  let text;
  try {
    res = await fetch(url, {
      method,
      headers: {
        "X-API-Key": cfg.apiKey,
        accept: "application/json",
        ...(body !== undefined ? { "content-type": "application/json" } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
      cache: "no-store",
    });
    text = await res.text();
  } catch (e) {
    if (diagnosticRequest) {
      console.error(`[liteapi:${diagnostics}] network exception`, {
        request: diagnosticRequest,
        error: redactDiagnosticText(e?.cause?.message || e?.message || e?.name || "Network error"),
      });
    }
    if (e?.name === "AbortError") {
      throw new AppError("SUPPLIER_TIMEOUT", "Hotel supplier took too long to respond", 504);
    }
    console.error("[liteapi] network error", {
      method,
      path,
      name: e?.name,
      code: e?.code,
      causeCode: e?.cause?.code,
    });
    throw new AppError("SUPPLIER_UNREACHABLE", "Could not reach the hotel supplier", 502);
  } finally {
    clearTimeout(timer);
  }

  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (diagnosticRequest) {
    console.info(`[liteapi:${diagnostics}] upstream response`, {
      status: res.status,
      body: redactDiagnosticBody(data ?? text),
    });
  }

  if (!res.ok) throw mapStatus(res.status, data);

  if (data === null) {
    throw new AppError("SUPPLIER_INVALID_RESPONSE", "Hotel supplier returned an unreadable response", 502);
  }
  return data;
}
