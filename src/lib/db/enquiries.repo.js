import "server-only";

import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AppError } from "@/lib/utils/errors";
import { scopeCustomerEnquiryQuery } from "@/lib/services/enquiries/enquiries-data.mjs";

const FIELDS = "id,name,email,phone,subject,enquiry_type,booking_id,message,status,admin_notes,created_at,updated_at";
const CUSTOMER_SUBMISSION_FIELDS = "id,user_id,name,email,phone,subject,enquiry_type,booking_id,message,status,created_at,updated_at";
const CUSTOMER_FIELDS = "id,subject,message,status,created_at,responses:enquiry_responses(id,response_text,created_at)";
const ADMIN_DETAIL_FIELDS = `${FIELDS},user_id,customer:profiles(email),responses:enquiry_responses(id,admin_id,response_text,email_status,email_error_code,email_sent_at,created_at)`;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function check(error, message) {
  if (!error) return;
  console.error("[db:enquiries]", error.code, error.message);
  const detail = String(error.message ?? "").toLowerCase();
  if (detail.includes("enquiry_responses") || detail.includes("user_id") || detail.includes("add_enquiry_response")) {
    throw new AppError("ENQUIRY_RESPONSES_MIGRATION_REQUIRED", "Enquiry response support is not set up yet. Apply the Phase 19 database migration.", 503);
  }
  if (error.code === "42P01" || error.code === "PGRST205") {
    throw new AppError("ENQUIRIES_MIGRATION_REQUIRED", "Enquiries are not set up yet. Apply the Phase 15 database migration.", 503);
  }
  throw new AppError("DB_ERROR", message, 500);
}

export async function createEnquiry(input, { authenticatedCustomer = false } = {}) {
  const client = authenticatedCustomer ? await createSupabaseServerClient() : getSupabaseAdmin();
  const row = authenticatedCustomer ? input : { ...input, status: "open", admin_notes: "" };
  const selection = authenticatedCustomer ? CUSTOMER_SUBMISSION_FIELDS : FIELDS;
  const { data, error } = await client
    .from("enquiries")
    .insert(row)
    .select(selection)
    .single();
  check(error, "Could not save your enquiry");
  return data;
}

export async function listCustomerEnquiries(userId) {
  const client = await createSupabaseServerClient();
  const query = client.from("enquiries").select(CUSTOMER_FIELDS);
  const { data, error } = await scopeCustomerEnquiryQuery(query, userId).order("created_at", { ascending: false });
  check(error, "Could not load your enquiries");
  return Array.isArray(data) ? data : [];
}

export async function getAdminEnquiryCounts() {
  const client = getSupabaseAdmin();
  const [total, fresh, progress, resolved] = await Promise.all([
    client.from("enquiries").select("id", { count: "exact", head: true }),
    client.from("enquiries").select("id", { count: "exact", head: true }).in("status", ["new", "open"]),
    client.from("enquiries").select("id", { count: "exact", head: true }).in("status", ["in_progress", "awaiting_customer"]),
    client.from("enquiries").select("id", { count: "exact", head: true }).eq("status", "resolved"),
  ]);
  for (const result of [total, fresh, progress, resolved]) check(result.error, "Could not load enquiry counts");
  return { total: total.count ?? 0, new: fresh.count ?? 0, inProgress: progress.count ?? 0, resolved: resolved.count ?? 0 };
}

export async function listAdminEnquiries({ page, limit, status = null, search = "" }) {
  const offset = (page - 1) * limit;
  let query = getSupabaseAdmin().from("enquiries").select(FIELDS, { count: "exact" });
  if (status === "open") query = query.in("status", ["open", "new", "in_progress"]);
  else if (status) query = query.eq("status", status);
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
  const { data, error } = await getSupabaseAdmin().from("enquiries").select(ADMIN_DETAIL_FIELDS).eq("id", id).maybeSingle();
  check(error, "Could not load enquiry");
  return data;
}

export async function addAdminEnquiryResponse({ enquiryId, adminId, response }) {
  const { data, error } = await getSupabaseAdmin().rpc("add_enquiry_response", {
    p_enquiry_id: enquiryId,
    p_admin_id: adminId,
    p_response: response,
  });
  check(error, "Could not save the enquiry response");
  return Array.isArray(data) ? data[0] ?? null : data ?? null;
}

export async function updateEnquiryResponseDelivery(responseId, { status, emailId = null }) {
  const { data, error } = await getSupabaseAdmin()
    .from("enquiry_responses")
    .update({
      email_status: status,
      email_provider_id: emailId,
      email_error_code: status === "failed" ? "DELIVERY_FAILED" : status === "unknown" ? "DELIVERY_UNKNOWN" : null,
      email_sent_at: status === "sent" ? new Date().toISOString() : null,
    })
    .eq("id", responseId)
    .eq("email_status", "pending")
    .select("id,email_status,email_sent_at")
    .maybeSingle();
  check(error, "Could not update response email status");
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
