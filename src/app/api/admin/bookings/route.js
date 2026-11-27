
import { requireAdmin } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { AppError } from "@/lib/utils/errors";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

// GET: Admin can view all bookings
export async function GET() {
  try {
    await requireAdmin();

    const { data, error } = await getSupabaseAdmin()
      .from("bookings")
      .select(`
        id,
        reference,
        user_id,
        hotel_id,
        check_in,
        check_out,
        status,
        payment_status,
        amount,
        currency,
        created_at,
        profiles (
          full_name,
          email
        ),
        hotels (
          name,
          city,
          country
        )
      `)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("[admin bookings GET error]", error);

      throw new AppError(
        "DB_ERROR",
        "Could not load bookings",
        500
      );
    }

    return ok({
      bookings: data || [],
    });
  } catch (e) {
    return fail(e);
  }
}
// PATCH: Admin updates a booking's status
export async function PATCH(request) {
  try {
    await requireAdmin();

    const body = await request.json();

    const { id, status } = body;

    const allowedStatuses = [
      "pending_payment",
      "payment_verified",
      "confirming",
      "confirmed",
      "failed",
      "needs_review",
      "cancelled",
    ];

    if (!id || !allowedStatuses.includes(status)) {
      throw new AppError(
        "VALIDATION_ERROR",
        "Invalid booking ID or status",
        400
      );
    }

    const { data, error } = await getSupabaseAdmin()
      .from("bookings")
      .update({ status })
      .eq("id", id)
      .select("id, reference, status")
      .single();

    if (error) {
      console.error("[admin bookings PATCH error]", error);

      throw new AppError(
        "DB_ERROR",
        "Could not update booking status",
        500
      );
    }

    return ok({
      booking: data,
    });
  } catch (e) {
    return fail(e);
  }
}