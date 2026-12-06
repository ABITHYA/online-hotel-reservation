import { createBrowserClient } from "@supabase/ssr";

// For login/signup in the UI (Nandini/Nusrat). Uses the public anon key only.
export function createSupabaseBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const missing = [
    !url && "NEXT_PUBLIC_SUPABASE_URL",
    !anon && "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  ].filter(Boolean);
  if (missing.length) {
    throw new Error(`Supabase browser configuration is missing: ${missing.join(", ")}`);
  }
  return createBrowserClient(url, anon);
}
