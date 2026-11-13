import { AppError } from "@/lib/utils/errors";

// Rejects browser requests coming from another origin (basic CSRF protection).
// Requests with no Origin header (curl, PowerShell, server-to-server) are allowed.
export function assertSameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return;
  if (origin !== new URL(request.url).origin) {
    throw new AppError("FORBIDDEN_ORIGIN", "Request origin not allowed", 403);
  }
}

// Parses a JSON object body; anything else is rejected.
export async function parseJson(request) {
  try {
    const body = await request.json();
    if (body === null || typeof body !== "object" || Array.isArray(body)) throw new Error();
    return body;
  } catch {
    throw new AppError("INVALID_JSON", "Request body must be a JSON object", 400);
  }
}