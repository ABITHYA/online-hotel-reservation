import { isAppError } from "@/lib/utils/errors";

export function ok(data, status = 200) {
  return Response.json({ success: true, data }, { status });
}

// Missing or invalid server settings. Their messages name the setting, which
// belongs in the server log, not in front of customers.
const CONFIG_ERROR_CODES = new Set(["CONFIG_MISSING", "CONFIG_INVALID"]);
const CONFIG_ERROR_PUBLIC_MESSAGE = "This service is temporarily unavailable. Please try again shortly.";

// Converts any thrown error into a safe JSON response. Never leaks internals.
export function fail(error) {
  if (isAppError(error)) {
    const configError = CONFIG_ERROR_CODES.has(error.code);
    if (configError) console.error(`[config] ${error.code}: ${error.message}`);
    return Response.json(
      {
        success: false,
        error: {
          code: error.code,
          // Local development keeps the detail so the missing setting is obvious
          message: configError && process.env.NODE_ENV === "production" ? CONFIG_ERROR_PUBLIC_MESSAGE : error.message,
          ...(error.details ? { details: error.details } : {}),
        },
      },
      { status: error.status }
    );
  }

  console.error("[unhandled]", error?.name, error?.code);
  return Response.json(
    { success: false, error: { code: "INTERNAL_ERROR", message: "Something went wrong" } },
    { status: 500 }
  );
}