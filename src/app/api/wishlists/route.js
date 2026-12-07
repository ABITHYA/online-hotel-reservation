import { requireUser } from "@/lib/auth/session";
import { getHotelBySupplierId, upsertHotelSnapshot } from "@/lib/db/hotels.repo";
import {
  createWishlistForUser,
  deleteWishlistForUserAndHotel,
  getWishlistForUserAndHotel,
  listWishlistsForUser,
} from "@/lib/db/wishlists.repo";
import { getHotelDetails } from "@/lib/services/liteapi/hotels";
import {
  mapWishlistRow,
  mapWishlistRows,
  saveWishlistIdempotently,
} from "@/lib/services/wishlist/wishlist-data.mjs";
import { assertSameOrigin, parseJson } from "@/lib/security/request";
import { getClientIp, rateLimit } from "@/lib/security/rateLimit";
import { validateHotelId } from "@/lib/validation/hotel";
import { AppError } from "@/lib/utils/errors";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

function enforceMutationLimit(userId) {
  const result = rateLimit({
    key: `wishlist-mutation:${userId}`,
    limit: 60,
    windowMs: 60_000,
  });
  if (!result.allowed) {
    throw new AppError("RATE_LIMITED", "Too many wishlist changes. Please wait a moment", 429, {
      retryAfterSeconds: result.retryAfter,
    });
  }
}

async function getOrPersistHotel(supplierHotelId, userId, request) {
  const storedHotel = await getHotelBySupplierId(supplierHotelId);
  if (storedHotel) return storedHotel;

  const resolutionLimit = rateLimit({
    key: `wishlist-hotel-resolve:${userId}:${getClientIp(request)}`,
    limit: 20,
    windowMs: 60_000,
  });
  if (!resolutionLimit.allowed) {
    throw new AppError("RATE_LIMITED", "Too many new hotels saved. Please wait a moment", 429, {
      retryAfterSeconds: resolutionLimit.retryAfter,
    });
  }

  // Search cards carry supplier IDs. Resolve missing local hotel rows from the
  // server-side supplier response before creating the local FK-backed wishlist.
  const details = await getHotelDetails(supplierHotelId);
  return upsertHotelSnapshot({
    supplierHotelId: details.hotelId,
    name: details.name,
    address: details.address,
    city: details.city,
    country: details.country,
    starRating: details.stars,
    mainImage: details.mainPhoto,
    details: null,
  });
}

export async function GET() {
  try {
    const user = await requireUser();
    const rows = await listWishlistsForUser(user.id);
    return ok({ wishlists: mapWishlistRows(rows) });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    enforceMutationLimit(user.id);

    const body = await parseJson(request);
    const supplierHotelId = validateHotelId(body.supplierHotelId);
    const hotel = await getOrPersistHotel(supplierHotelId, user.id, request);

    const result = await saveWishlistIdempotently({
      findExisting: () => getWishlistForUserAndHotel(user.id, hotel.id),
      create: () => createWishlistForUser(user.id, hotel.id),
    });

    if (!result.row) {
      throw new AppError("DB_ERROR", "Could not confirm the saved hotel", 500);
    }

    return ok(
      { wishlist: mapWishlistRow(result.row), created: result.created },
      result.created ? 201 : 200
    );
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    enforceMutationLimit(user.id);

    const body = await parseJson(request);
    const supplierHotelId = validateHotelId(body.supplierHotelId);
    const hotel = await getHotelBySupplierId(supplierHotelId);
    if (!hotel) return ok({ removed: false });

    const removed = await deleteWishlistForUserAndHotel(user.id, hotel.id);
    return ok({ removed: Boolean(removed) });
  } catch (error) {
    return fail(error);
  }
}
