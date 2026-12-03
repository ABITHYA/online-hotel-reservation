import "server-only";
import { createClient } from "@supabase/supabase-js";
import { AppError } from "@/lib/utils/errors";

let client;

// Service-role client: bypasses RLS. Server-side only, never import in client components.
export function getSupabaseAdmin() {
  if (client) return client;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const missing = [
    !url && "NEXT_PUBLIC_SUPABASE_URL",
    !key && "SUPABASE_SERVICE_ROLE_KEY",
  ].filter(Boolean);
  if (missing.length) {
    throw new AppError(
      "CONFIG_MISSING",
      `Supabase admin configuration is missing: ${missing.join(", ")}`,
      500
    );
  }

  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}
