
import { requireUser } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { assertSameOrigin, parseJson } from "@/lib/security/request";
import { AppError } from "@/lib/utils/errors";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

// GET: Retrieve the logged-in customer's profile
export async function GET() {
  try {
    const user = await requireUser();

    const { data, error } = await getSupabaseAdmin()
      .from("profiles")
      .select("id, email, full_name, phone, role, created_at, updated_at")
      .eq("id", user.id)
      .maybeSingle();

    if (error) {
      throw new AppError("DB_ERROR", "Could not load profile", 500);
    }

    if (!data) {
      throw new AppError("PROFILE_NOT_FOUND", "Profile not found", 404);
    }

    return ok({ profile: data });
  } catch (e) {
    return fail(e);
  }
}

// PATCH: Update the logged-in customer's profile
export async function PATCH(request) {
  try {
    assertSameOrigin(request);

    const user = await requireUser();
    const body = await parseJson(request);

    const fullName =
      typeof body.full_name === "string"
        ? body.full_name.trim()
        : undefined;

    const phone =
      typeof body.phone === "string"
        ? body.phone.trim()
        : body.phone;

    const updates = {};

    if (fullName !== undefined) {
      if (fullName.length < 2 || fullName.length > 100) {
        throw new AppError(
          "VALIDATION_ERROR",
          "Full name must be between 2 and 100 characters",
          400
        );
      }
      updates.full_name = fullName;
    }

    if (phone !== undefined) {
      if (
        phone !== null &&
        (typeof phone !== "string" || phone.length > 20)
      ) {
        throw new AppError(
          "VALIDATION_ERROR",
          "Please enter a valid phone number",
          400
        );
      }

      updates.phone = phone || null;
    }

    if (Object.keys(updates).length === 0) {
      throw new AppError(
        "VALIDATION_ERROR",
        "Provide a full_name or phone to update",
        400
      );
    }

    updates.updated_at = new Date().toISOString();

    const { data, error } = await getSupabaseAdmin()
      .from("profiles")
      .update(updates)
      .eq("id", user.id)
      .select("id, email, full_name, phone, role, created_at, updated_at")
      .single();

    if (error) {
      throw new AppError("DB_ERROR", "Could not update profile", 500);
    }

    return ok({ profile: data, message: "Profile updated successfully" });
  } catch (e) {
    return fail(e);
  }
}
