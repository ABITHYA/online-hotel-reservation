import "server-only";

import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { AppError } from "@/lib/utils/errors";

const FIELDS = "id,name,email,phone,subject,enquiry_type,booking_id,message,status,admin_notes,created_at,updated_at";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function check(error, message) {
  if (!error) return;
  console.error("[db:enquiries]", error.code, error.message);
  if (error.code === "42P01" || error.code === "PGRST205") {
    throw new AppError("ENQUIRIES_MIGRATION_REQUIRED", "Enquiries are not set up yet. Apply the Phase 15 database migration.", 503);
  }
  throw new AppError("DB_ERROR", message, 500);
}

export async function createEnquiry(input) {
  const { data, error } = await getSupabaseAdmin()
    .from("enquiries")
    .insert({ ...input, status: "new", admin_notes: "" })
    .select(FIELDS)
    .single();
  check(error, "Could not save your enquiry");
  return data;
}

export async function getAdminEnquiryCounts() {
  const client = getSupabaseAdmin();
  const [total, fresh, progress, resolved] = await Promise.all([
    client.from("enquiries").select("id", { count: "exact", head: true }),
    client.from("enquiries").select("id", { count: "exact", head: true }).eq("status", "new"),
    client.from("enquiries").select("id", { count: "exact", head: true }).eq("status", "in_progress"),
    client.from("enquiries").select("id", { count: "exact", head: true }).eq("status", "resolved"),
  ]);
  for (const result of [total, fresh, progress, resolved]) check(result.error, "Could not load enquiry counts");
  return { total: total.count ?? 0, new: fresh.count ?? 0, inProgress: progress.count ?? 0, resolved: resolved.count ?? 0 };
}

export async function listAdminEnquiries({ page, limit, status = null, search = "" }) {
  const offset = (page - 1) * limit;
  let query = getSupabaseAdmin().from("enquiries").select(FIELDS, { count: "exact" });
  if (status) query = query.eq("status", status);
  if (search) {
    const safe = search.replace(/[^\p{L}\p{N}\s@.+-]/gu, " ").replace(/\s+/g, " ").trim();
    const searchTerms = [`name.ilike.%${safe}%`, `email.ilike.%${safe}%`];
    if (UUID_RE.test(search)) searchTerms.push(`id.eq.${search}`);
    query = query.or(searchTerms.join(","));
  }
  const { data, count, error } = await query.order("created_at", { ascending: false }).range(offset, offset + limit - 1);
  check(error, "Could not load enquiries");
  return { rows: data ?? [], total: count ?? 0 };
}

export async function getAdminEnquiry(id) {
  const { data, error } = await getSupabaseAdmin().from("enquiries").select(FIELDS).eq("id", id).maybeSingle();
  check(error, "Could not load enquiry");
  return data;
}

export async function updateAdminEnquiry(id, { status, adminNotes }) {
  const { data, error } = await getSupabaseAdmin()
    .from("enquiries")
    .update({ status, admin_notes: adminNotes, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select(FIELDS)
    .maybeSingle();
  check(error, "Could not update enquiry");
  return data;
}
