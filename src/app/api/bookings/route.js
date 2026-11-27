
import { requireUser } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { AppError } from "@/lib/utils/errors";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // Verify that the customer is logged in
    const user = await requireUser();

    // Fetch only this customer's bookings
    const { data, error } = await getSupabaseAdmin()
      .from("bookings")
      .select(`
        id,
        reference,
        hotel_id,
        room_id,
        room_name,
        room_details,
        check_in,
        check_out,
        adults,
        children_ages,
        rooms_count,
        amount,
        currency,
        status,
        payment_status,
        created_at,
        updated_at
      `)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

   if (error) {
  console.error("[bookings query error]", error);

  throw new AppError(
    "DB_ERROR",
    "Could not load booking history",
    500
  );
}

    const today = new Date().toISOString().slice(0, 10);

    const bookings = data || [];

    // Bookings whose checkout date has not passed
    const upcomingBookings = bookings.filter(
      (booking) => booking.check_out >= today
    );

    // Bookings whose checkout date has passed
    const pastBookings = bookings.filter(
      (booking) => booking.check_out < today
    );

    return ok({
      bookings,
      summary: {
        total: bookings.length,
        upcoming: upcomingBookings.length,
        past: pastBookings.length
      },
      upcomingBookings,
      pastBookings
    });

  } catch (e) {
    return fail(e);
  }
}
