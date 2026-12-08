import { requireUser } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { assertSameOrigin, parseJson } from "@/lib/security/request";
import { validateProfileUpdate } from "@/lib/validation/profile-input.mjs";
import { AppError } from "@/lib/utils/errors";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

const PROFILE_COLUMNS = "email, full_name, phone, whatsapp_notifications_enabled, role, created_at, updated_at";

export async function GET() {
  try {
    const user = await requireUser();
    const { data, error } = await getSupabaseAdmin()
      .from("profiles")
      .select(PROFILE_COLUMNS)
      .eq("id", user.id)
      .maybeSingle();

    if (error) throw new AppError("DB_ERROR", "Could not load profile", 500);
    return ok({ profile: data ?? null });
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const body = await parseJson(request);
    const validation = validateProfileUpdate(body);

    if (!validation.ok) {
      throw new AppError("VALIDATION_ERROR", validation.message, 400);
    }

    const { data, error } = await getSupabaseAdmin()
      .from("profiles")
      .update({ ...validation.updates, updated_at: new Date().toISOString() })
      .eq("id", user.id)
      .select(PROFILE_COLUMNS)
      .maybeSingle();

    if (error) throw new AppError("DB_ERROR", "Could not update profile", 500);
    if (!data) throw new AppError("PROFILE_NOT_FOUND", "Profile not found", 404);

    return ok({ profile: data, message: "Profile updated successfully" });
  } catch (error) {
    return fail(error);
  }
}
