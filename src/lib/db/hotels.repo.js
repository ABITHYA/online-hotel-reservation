import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { AppError } from "@/lib/utils/errors";

// Call ONLY with data taken from a real supplier hotel-details response.
export async function upsertHotelSnapshot(h) {
  const { data, error } = await getSupabaseAdmin()
    .from("hotels")
    .upsert(
      {
        supplier: "liteapi",
        supplier_hotel_id: String(h.supplierHotelId),
        name: h.name,
        address: h.address ?? null,
        city: h.city ?? null,
        country: h.country ?? null,
        star_rating: h.starRating ?? null,
        main_image: h.mainImage ?? null,
        details: h.details ?? null,
        last_synced_at: new Date().toISOString(),
      },
      { onConflict: "supplier,supplier_hotel_id" }
    )
    .select()
    .single();

  if (error) throw new AppError("DB_ERROR", "Could not save hotel", 500);
  return data;
}

export async function getHotelBySupplierId(supplierHotelId) {
  const { data, error } = await getSupabaseAdmin()
    .from("hotels")
    .select("*")
    .eq("supplier", "liteapi")
    .eq("supplier_hotel_id", String(supplierHotelId))
    .maybeSingle();

  if (error) throw new AppError("DB_ERROR", "Could not load hotel", 500);
  return data;
}