
import { requireAdmin } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { AppError } from "@/lib/utils/errors";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

// GET: Admin can view registered users
export async function GET() {
  try {
    await requireAdmin();

    const { data, error } = await getSupabaseAdmin()
      .from("profiles")
      .select("id, email, full_name, phone, role, created_at")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("[admin users GET error]", error);

      throw new AppError(
        "DB_ERROR",
        "Could not load users",
        500
      );
    }

    return ok({
      users: data || [],
    });
  } catch (e) {
    return fail(e);
  }
}
