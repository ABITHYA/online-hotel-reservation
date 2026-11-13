import { isAppError } from "@/lib/utils/errors";

export function ok(data, status = 200) {
  return Response.json({ success: true, data }, { status });
}

// Converts any thrown error into a safe JSON response. Never leaks internals.
export function fail(error) {
  if (isAppError(error)) {
    return Response.json(
      {
        success: false,
        error: {
          code: error.code,
          message: error.message,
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