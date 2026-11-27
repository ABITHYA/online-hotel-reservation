
import { requireAdmin } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { AppError } from "@/lib/utils/errors";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

// GET: Admin dashboard statistics
export async function GET() {
  try {
    await requireAdmin();

    const db = getSupabaseAdmin();

    const [usersResult, bookingsResult, hotelsResult, reviewsResult] =
      await Promise.all([
        db.from("profiles").select("id", { count: "exact", head: true }),
        db.from("bookings").select("id", { count: "exact", head: true }),
        db.from("hotels").select("id", { count: "exact", head: true }),
        db.from("reviews").select("id", { count: "exact", head: true }),
      ]);

    const results = [
      usersResult,
      bookingsResult,
      hotelsResult,
      reviewsResult,
    ];

    const failedQuery = results.find((result) => result.error);

    if (failedQuery) {
      console.error(
        "[admin dashboard counts error]",
        failedQuery.error
      );

      throw new AppError(
        "DB_ERROR",
        "Could not load dashboard statistics",
        500
      );
    }

    return ok({
      statistics: {
        users: usersResult.count ?? 0,
        bookings: bookingsResult.count ?? 0,
        hotels: hotelsResult.count ?? 0,
        reviews: reviewsResult.count ?? 0,
      },
    });
  } catch (e) {
    return fail(e);
  }
}
