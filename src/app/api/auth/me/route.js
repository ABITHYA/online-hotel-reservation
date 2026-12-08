import { requireUser } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { AppError } from "@/lib/utils/errors";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();

    // Only ever reads the caller's own row (id comes from the validated session)
    const { data, error } = await getSupabaseAdmin()
      .from("profiles")
        .select("full_name, whatsapp_notifications_enabled, role, created_at")
      .eq("id", user.id)
      .maybeSingle();
    if (error) throw new AppError("DB_ERROR", "Could not load profile", 500);

    return ok({ user, profile: data }); // profile === null means the signup trigger did not run
  } catch (e) {
    return fail(e);
  }
}
