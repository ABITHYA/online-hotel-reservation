import "server-only";

import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { AppError } from "@/lib/utils/errors";

const T = "booking_supplier_payloads";

export async function insertBookingSupplierPayload(row) {
  const { data, error } = await getSupabaseAdmin()
    .from(T)
    .insert(row)
    .select()
    .single();

  if (error) {
    console.error("[db:booking_supplier_payloads]", error.code);
    throw new AppError("DB_ERROR", "Could not save supplier booking response", 500);
  }

  return data;
}

export async function getLatestBookingSupplierPayload(bookingId, kind) {
  const { data, error } = await getSupabaseAdmin()
    .from(T)
    .select("payload")
    .eq("booking_id", bookingId)
    .eq("kind", kind)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("[db:booking_supplier_payloads]", error.code);
    throw new AppError("DB_ERROR", "Could not load supplier booking details", 500);
  }

  return data?.payload ?? null;
}
