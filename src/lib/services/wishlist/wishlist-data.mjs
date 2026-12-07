export const WISHLIST_SELECT =
  "id, hotel_id, created_at, hotel:hotels(id, supplier_hotel_id, name, address, city, country, star_rating, main_image)";

export function ownedWishlistQuery(client, userId) {
  if (typeof userId !== "string" || !userId.trim()) {
    throw new TypeError("An authenticated user ID is required");
  }

  return client
    .from("wishlists")
    .select(WISHLIST_SELECT)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
}

export function ownedWishlistForHotelQuery(client, userId, hotelId) {
  if (typeof userId !== "string" || !userId.trim()) {
    throw new TypeError("An authenticated user ID is required");
  }
  if (typeof hotelId !== "string" || !hotelId.trim()) {
    throw new TypeError("A hotel ID is required");
  }

  return client
    .from("wishlists")
    .select(WISHLIST_SELECT)
    .eq("user_id", userId)
    .eq("hotel_id", hotelId)
    .maybeSingle();
}

export function ownedWishlistDeleteQuery(client, userId, hotelId) {
  if (typeof userId !== "string" || !userId.trim()) {
    throw new TypeError("An authenticated user ID is required");
  }
  if (typeof hotelId !== "string" || !hotelId.trim()) {
    throw new TypeError("A hotel ID is required");
  }

  return client
    .from("wishlists")
    .delete()
    .eq("user_id", userId)
    .eq("hotel_id", hotelId)
    .select("id")
    .maybeSingle();
}

function text(value) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function safeImageUrl(value) {
  const url = text(value);
  return url && /^https?:\/\//i.test(url) ? url : null;
}

export function mapWishlistRow(row) {
  const hotel = Array.isArray(row?.hotel) ? row.hotel[0] : row?.hotel;
  const rating = hotel?.star_rating == null ? null : Number(hotel.star_rating);

  return {
    wishlistId: text(row?.id),
    hotelId: text(row?.hotel_id) ?? text(hotel?.id),
    supplierHotelId: text(hotel?.supplier_hotel_id),
    name: text(hotel?.name) ?? "Hotel details unavailable",
    address: text(hotel?.address),
    city: text(hotel?.city),
    country: text(hotel?.country),
    starRating: Number.isFinite(rating) ? rating : null,
    mainImage: safeImageUrl(hotel?.main_image),
    savedAt: text(row?.created_at),
  };
}

export function mapWishlistRows(rows) {
  return Array.isArray(rows) ? rows.map(mapWishlistRow) : [];
}

// The database unique(user_id, hotel_id) constraint is the concurrency guard.
// A null create result means a duplicate insert raced; read back the owned row.
export async function saveWishlistIdempotently({ findExisting, create }) {
  const existing = await findExisting();
  if (existing) return { row: existing, created: false };

  const inserted = await create();
  if (inserted) return { row: inserted, created: true };

  const raced = await findExisting();
  return { row: raced ?? null, created: false };
}
