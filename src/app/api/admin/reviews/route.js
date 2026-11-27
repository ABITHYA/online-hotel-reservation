
import { requireAdmin } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { assertSameOrigin, parseJson } from "@/lib/security/request";
import { AppError } from "@/lib/utils/errors";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

// GET: Admin can view all reviews
export async function GET() {
  try {
    await requireAdmin();

    const { data, error } = await getSupabaseAdmin()
      .from("reviews")
      .select(`
        id,
        booking_id,
        hotel_id,
        user_id,
        rating,
        title,
        body,
        status,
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
      console.error("[admin reviews GET error]", error);
      throw new AppError(
        "DB_ERROR",
        "Could not load reviews",
        500
      );
    }

    return ok({ reviews: data || [] });
  } catch (e) {
    return fail(e);
  }
}

// PATCH: Admin can hide or publish a review
export async function PATCH(request) {
  try {
    assertSameOrigin(request);
    await requireAdmin();

    const body = await parseJson(request);

    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (
      typeof body.review_id !== "string" ||
      !uuidRegex.test(body.review_id)
    ) {
      throw new AppError(
        "VALIDATION_ERROR",
        "Valid review ID is required",
        400
      );
    }

    if (!["published", "hidden"].includes(body.status)) {
      throw new AppError(
        "VALIDATION_ERROR",
        "Status must be published or hidden",
        400
      );
    }

    const { data, error } = await getSupabaseAdmin()
      .from("reviews")
      .update({ status: body.status })
      .eq("id", body.review_id)
      .select("id, status")
      .single();

    if (error) {
      console.error("[admin reviews PATCH error]", error);

      if (error.code === "PGRST116") {
        throw new AppError(
          "REVIEW_NOT_FOUND",
          "Review not found",
          404
        );
      }

      throw new AppError(
        "DB_ERROR",
        "Could not update review",
        500
      );
    }

    return ok({
      review: data,
      message:
        body.status === "hidden"
          ? "Review hidden successfully"
          : "Review published successfully",
    });
  } catch (e) {
    return fail(e);
  }
}
