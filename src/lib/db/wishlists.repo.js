import "server-only";

import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { AppError } from "@/lib/utils/errors";
import {
  ownedWishlistDeleteQuery,
  ownedWishlistForHotelQuery,
  ownedWishlistQuery,
  WISHLIST_SELECT,
} from "@/lib/services/wishlist/wishlist-data.mjs";

function dbError(error, message) {
  console.error("[db:wishlists]", error.code, error.message);
  return new AppError("DB_ERROR", message, 500);
}

export async function listWishlistsForUser(userId) {
  const { data, error } = await ownedWishlistQuery(getSupabaseAdmin(), userId);
  if (error) throw dbError(error, "Could not load saved hotels");
  return Array.isArray(data) ? data : [];
}

export async function getWishlistForUserAndHotel(userId, hotelId) {
  const { data, error } = await ownedWishlistForHotelQuery(
    getSupabaseAdmin(),
    userId,
    hotelId
  );
  if (error) throw dbError(error, "Could not check saved hotel");
  return data ?? null;
}

export async function createWishlistForUser(userId, hotelId) {
  const { data, error } = await getSupabaseAdmin()
    .from("wishlists")
    .insert({ user_id: userId, hotel_id: hotelId })
    .select(WISHLIST_SELECT)
    .single();

  if (error?.code === "23505") return null;
  if (error) throw dbError(error, "Could not save hotel");
  return data;
}

export async function deleteWishlistForUserAndHotel(userId, hotelId) {
  const { data, error } = await ownedWishlistDeleteQuery(
    getSupabaseAdmin(),
    userId,
    hotelId
  );
  if (error) throw dbError(error, "Could not remove saved hotel");
  return data ?? null;
}
