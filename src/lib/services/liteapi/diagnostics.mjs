const SENSITIVE_FIELD = /api.?key|authorization|secret|token|password|e.?mail|phone|mobile|contact|holder|guest|user(name)?|address|display.?name|^name$|location|latitude|longitude|coordinate/i;

export function redactDiagnosticText(value) {
  return String(value)
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[REDACTED_EMAIL]")
    .replace(/(?<!\w)\+?\d[\d\s().-]{6,}\d(?!\w)/g, "[REDACTED_PHONE]")
    .replace(/\b(?:sand_|sandbox_|prod_|Bearer\s+)\S+/gi, "[REDACTED_SECRET]")
    .slice(0, 2000);
}

export function redactDiagnosticBody(value, fieldName = "", depth = 0) {
  if (SENSITIVE_FIELD.test(fieldName)) return "[REDACTED]";
  if (typeof value === "string") return redactDiagnosticText(value);
  if (value === null || typeof value !== "object") return value;
  if (depth >= 6) return "[TRUNCATED]";
  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => redactDiagnosticBody(item, "", depth + 1));
  }

  return Object.fromEntries(
    Object.entries(value).slice(0, 50).map(([key, item]) => [
      key,
      redactDiagnosticBody(item, key, depth + 1),
    ])
  );
}

export function makeLiteapiDiagnosticRequest(url, apiKeyPresent) {
  const queryParameters = Object.fromEntries(
    [...url.searchParams.entries()].map(([name, value]) => [name, redactDiagnosticText(value)])
  );
  const query = new URLSearchParams(queryParameters).toString();
  const requestUrl = `${url.origin}${url.pathname}${query ? `?${query}` : ""}`;
  return { url: redactDiagnosticText(requestUrl), queryParameters, apiKeyPresent: Boolean(apiKeyPresent) };
}
