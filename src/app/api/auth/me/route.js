import { requireUser } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();

    // Only ever reads the caller's own row (id comes from the validated session)
    let profile = null;
    let profileError = "";
    try {
      const { data, error } = await getSupabaseAdmin()
        .from("profiles")
        .select("full_name, phone, role, created_at")
        .eq("id", user.id)
        .maybeSingle();
      if (error) throw error;
      profile = data;
    } catch (error) {
      console.error("[auth:me] profile lookup failed", error?.code || error?.name || "unknown");
      profileError = "Your account is signed in, but profile details could not be loaded.";
    }

    return ok({ user, profile, profileError }); // profile === null may mean the signup trigger did not run
  } catch (e) {
    return fail(e);
  }
}
