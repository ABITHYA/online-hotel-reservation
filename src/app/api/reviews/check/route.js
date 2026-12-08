import { requireUser } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { AppError } from "@/lib/utils/errors";
import { fail, ok } from "@/lib/utils/response";

export const dynamic = "force-dynamic";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Private check: only report whether the authenticated customer reviewed this booking.
export async function GET(request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(request.url);
    const hotelId = searchParams.get("hotel_id");
    const bookingId = searchParams.get("booking_id");

    if (!hotelId || !UUID_RE.test(hotelId) || !bookingId || !UUID_RE.test(bookingId)) {
      throw new AppError("VALIDATION_ERROR", "Valid hotel and booking IDs are required", 400);
    }

    const { data, error } = await getSupabaseAdmin()
      .from("reviews")
      .select("id")
      .eq("user_id", user.id)
      .eq("hotel_id", hotelId)
      .eq("booking_id", bookingId)
      .maybeSingle();

    if (error) {
      console.error("[review check error]", error.code);
      throw new AppError("DB_ERROR", "Could not check this booking review", 500);
    }

    return ok({ alreadyReviewed: Boolean(data) });
  } catch (error) {
    return fail(error);
  }
}
