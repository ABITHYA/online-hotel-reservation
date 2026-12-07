
import { requireUser } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { assertSameOrigin, parseJson } from "@/lib/security/request";
import { AppError } from "@/lib/utils/errors";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

// GET: Retrieve the customer's saved hotels
export async function GET() {
  try {
    const user = await requireUser();

    const { data, error } = await getSupabaseAdmin()
      .from("wishlists")
      .select(`
        id,
        user_id,
        hotel_id,
        created_at,
        hotels (
          id,
          name,
          description,
          city,
          country,
          image_url,
          rating,
          price_per_night,
          main_image
        )
      `)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("[wishlist GET error]", error);
      throw new AppError("DB_ERROR", "Could not load wishlist", 500);
    }

    return ok({ wishlist: data || [] });
  } catch (e) {
    return fail(e);
  }
}

// POST: Add a hotel to the customer's wishlist
export async function POST(request) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const body = await parseJson(request);

    if (
      typeof body.hotel_id !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.hotel_id)
    ) {
      throw new AppError("VALIDATION_ERROR", "Valid hotel ID is required", 400);
    }

    const db = getSupabaseAdmin();

    const { data: hotel, error: hotelError } = await db
      .from("hotels")
      .select("id")
      .eq("id", body.hotel_id)
      .eq("status", "active")
      .maybeSingle();

    if (hotelError) {
      console.error("[wishlist hotel check error]", hotelError);
      throw new AppError("DB_ERROR", "Could not verify hotel", 500);
    }

    if (!hotel) {
      throw new AppError("HOTEL_NOT_FOUND", "Hotel not found or inactive", 404);
    }

    const { data, error } = await db
      .from("wishlists")
      .upsert(
        { user_id: user.id, hotel_id: body.hotel_id },
        { onConflict: "user_id,hotel_id" }
      )
      .select()
      .single();

    if (error) {
      console.error("[wishlist POST error]", error);
      throw new AppError("DB_ERROR", "Could not save hotel", 500);
    }

    return ok({ wishlist: data, message: "Hotel added to wishlist" });
  } catch (e) {
    return fail(e);
  }
}

// DELETE: Remove a hotel from the customer's wishlist
export async function DELETE(request) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const body = await parseJson(request);

    if (
      typeof body.hotel_id !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.hotel_id)
    ) {
      throw new AppError("VALIDATION_ERROR", "Valid hotel ID is required", 400);
    }

    const { error } = await getSupabaseAdmin()
      .from("wishlists")
      .delete()
      .eq("user_id", user.id)
      .eq("hotel_id", body.hotel_id);

    if (error) {
      console.error("[wishlist DELETE error]", error);
      throw new AppError("DB_ERROR", "Could not remove hotel", 500);
    }

    return ok({ message: "Hotel removed from wishlist" });
  } catch (e) {
    return fail(e);
  }
}
