import "server-only";
import { createClient } from "@supabase/supabase-js";
import { AppError } from "@/lib/utils/errors";

let client;

// Service-role client: bypasses RLS. Server-side only, never import in client components.
export function getSupabaseAdmin() {
  if (client) return client;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new AppError("CONFIG_MISSING", "Server configuration is incomplete", 500);
  }

  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}