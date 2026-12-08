import "server-only";

import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { AppError } from "@/lib/utils/errors";
import { ownsCustomerRecord } from "@/lib/services/support/support-data.mjs";

function fail(error, message) {
  console.error("[db:support]", error.code, error.message);
  if (error.code === "23505") return new AppError("DUPLICATE_REQUEST", "An active request already exists", 409);
  if (error.code === "22023") return new AppError("INVALID_REQUEST", error.message || message, 409);
  if (error.code === "42501") return new AppError("FORBIDDEN", "This request is not allowed", 403);
  if (error.code === "40001") return new AppError("STATE_CHANGED", "The request changed. Refresh and try again.", 409);
  return new AppError("DB_ERROR", message, 500);
}

async function rpc(name, args, message) {
  const { data, error } = await getSupabaseAdmin().rpc(name, args);
  if (error) throw fail(error, message);
  return data ?? null;
}

export async function createCustomerComplaint({ customerId, bookingId, subject, category, description, priority }) {
  return rpc("create_customer_complaint", {
    p_customer_id: customerId, p_booking_id: bookingId, p_subject: subject,
    p_category: category, p_description: description, p_priority: priority,
  }, "Could not create support request");
}

export async function addComplaintMessage({ complaintId, actorId, body, internal = false }) {
  return rpc("add_complaint_message", {
    p_complaint_id: complaintId, p_actor_id: actorId, p_body: body, p_internal: internal,
  }, "Could not add support message");
}

export async function updateComplaintStatus({ complaintId, adminId, status, note }) {
  return rpc("admin_set_complaint_status", {
    p_complaint_id: complaintId, p_admin_id: adminId, p_status: status, p_note: note || null,
  }, "Could not update support request");
}

export async function listCustomerComplaints(customerId) {
  const { data, error } = await getSupabaseAdmin().from("customer_complaints")
    .select("id,booking_id,subject,category,priority,status,created_at,updated_at,booking:bookings(reference,hotel:hotels(name))")
    .eq("customer_id", customerId).order("updated_at", { ascending: false });
  if (error) throw fail(error, "Could not load support requests");
  const ids = (data ?? []).map((row) => row.id);
  const messages = ids.length ? await getSupabaseAdmin().from("complaint_messages")
    .select("id,complaint_id,author_id,body,is_internal,created_at,author:profiles(full_name,role)")
    .in("complaint_id", ids).eq("is_internal", false).order("created_at", { ascending: true }) : { data: [], error: null };
  if (messages.error) throw fail(messages.error, "Could not load support messages");
  return (data ?? []).map((row) => ({ ...row, messages: (messages.data ?? []).filter((message) => message.complaint_id === row.id) }));
}

export async function getCustomerComplaint(complaintId, customerId) {
  const { data, error } = await getSupabaseAdmin().from("customer_complaints")
    .select("id,customer_id,booking_id,subject,category,description,priority,status,created_at,updated_at,booking:bookings(id,reference,status,payment_status,check_in,check_out,amount,currency,room_name,hotel:hotels(name,city,country))")
    .eq("id", complaintId).eq("customer_id", customerId).maybeSingle();
  if (error) throw fail(error, "Could not load support request");
  if (!data || !ownsCustomerRecord(data, customerId)) return null;
  const [messages, events] = await Promise.all([
    getSupabaseAdmin().from("complaint_messages").select("id,author_id,body,created_at,author:profiles(full_name,role)").eq("complaint_id", complaintId).eq("is_internal", false).order("created_at"),
    getSupabaseAdmin().from("complaint_events").select("id,event_type,from_status,to_status,created_at").eq("complaint_id", complaintId).eq("is_internal", false).order("created_at"),
  ]);
  if (messages.error) throw fail(messages.error, "Could not load support messages");
  if (events.error) throw fail(events.error, "Could not load support history");
  return { ...data, messages: messages.data ?? [], events: events.data ?? [] };
}

export async function listAdminComplaints({ offset, limit, status, category, search = "" }) {
  let query = getSupabaseAdmin().from("customer_complaints")
    .select("id,customer_id,booking_id,subject,category,priority,status,created_at,updated_at,customer:profiles!customer_complaints_customer_id_fkey(full_name,email),booking:bookings(reference,hotel:hotels(name))", { count: "exact" })
    .order("updated_at", { ascending: false }).range(offset, offset + limit - 1);
  if (status && status !== "all") query = query.eq("status", status);
  if (category && category !== "all") query = query.eq("category", category);
  if (search) {
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    query = uuid.test(search) ? query.eq("id", search) : query.ilike("subject", `%${search.replace(/[\\%_]/g, "\\$&")}%`);
  }
  const { data, count, error } = await query;
  if (error) throw fail(error, "Could not load support requests");
  return { rows: data ?? [], total: count ?? 0 };
}

export async function getAdminComplaint(complaintId) {
  const { data, error } = await getSupabaseAdmin().from("customer_complaints")
    .select("id,customer_id,booking_id,subject,category,priority,status,description,created_at,updated_at,customer:profiles!customer_complaints_customer_id_fkey(id,full_name,email,phone),booking:bookings(id,reference,status,payment_status,check_in,check_out,amount,currency,room_name,hotel:hotels(name,city,country))")
    .eq("id", complaintId).maybeSingle();
  if (error) throw fail(error, "Could not load support request");
  if (!data) return null;
  const [messages, events] = await Promise.all([
    getSupabaseAdmin().from("complaint_messages").select("id,author_id,body,is_internal,created_at,author:profiles(full_name,role)").eq("complaint_id", complaintId).order("created_at"),
    getSupabaseAdmin().from("complaint_events").select("id,actor_id,event_type,from_status,to_status,note,is_internal,created_at,actor:profiles(full_name,role)").eq("complaint_id", complaintId).order("created_at"),
  ]);
  if (messages.error) throw fail(messages.error, "Could not load support messages");
  if (events.error) throw fail(events.error, "Could not load support history");
  return { ...data, messages: messages.data ?? [], events: events.data ?? [] };
}

export async function createRefundRequest({ customerId, bookingId, paymentId, reason, amount, currency }) {
  return rpc("create_refund_request", {
    p_customer_id: customerId, p_booking_id: bookingId, p_payment_id: paymentId,
    p_reason: reason, p_amount: amount, p_currency: currency,
  }, "Could not create refund request");
}

export async function decideRefundRequest({ refundId, adminId, decision, reason }) {
  return rpc("admin_decide_refund", {
    p_refund_id: refundId, p_admin_id: adminId, p_decision: decision, p_reason: reason,
  }, "Could not update refund request");
}

export async function listCustomerRefundRequests(customerId) {
  const { data, error } = await getSupabaseAdmin().from("refund_requests")
    .select("id,booking_id,reason,amount,currency,status,decision_reason,requested_at,approved_at,processing_at,completed_at,rejected_at,booking:bookings(reference,hotel:hotels(name))")
    .eq("customer_id", customerId).order("requested_at", { ascending: false });
  if (error) throw fail(error, "Could not load refund requests");
  return data ?? [];
}

export async function listAdminRefundRequests({ offset, limit, status, search = "" }) {
  let query = getSupabaseAdmin().from("refund_requests")
    .select("id,customer_id,booking_id,payment_id,reason,amount,currency,status,decision_reason,requested_at,approved_at,processing_at,completed_at,rejected_at,customer:profiles!refund_requests_customer_id_fkey(full_name,email),booking:bookings!inner(reference,hotel:hotels(name))", { count: "exact" })
    .order("requested_at", { ascending: false }).range(offset, offset + limit - 1);
  if (status && status !== "all") query = query.eq("status", status);
  if (search) {
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    query = uuid.test(search) ? query.eq("id", search) : query.ilike("booking.reference", `%${search.replace(/[\\%_]/g, "\\$&")}%`);
  }
  const { data, count, error } = await query;
  if (error) throw fail(error, "Could not load refund requests");
  return { rows: data ?? [], total: count ?? 0 };
}

export async function getAdminRefundRequest(refundId) {
  const { data, error } = await getSupabaseAdmin().from("refund_requests")
    .select("id,customer_id,booking_id,payment_id,reason,amount,currency,status,decision_reason,provider_refund_id,requested_at,approved_at,processing_at,completed_at,rejected_at,customer:profiles!refund_requests_customer_id_fkey(id,full_name,email,phone),booking:bookings(id,reference,status,payment_status,check_in,check_out,amount,currency,refundable_tag,cancellation_policy,room_name,hotel:hotels(name,city,country)),payment:payments(id,status,amount,currency,verified_at)")
    .eq("id", refundId).maybeSingle();
  if (error) throw fail(error, "Could not load refund details");
  if (!data) return null;
  const { data: events, error: eventsError } = await getSupabaseAdmin().from("refund_events")
    .select("id,event_type,from_status,to_status,note,provider_refund_id,created_at,actor:profiles(full_name,role)")
    .eq("refund_request_id", refundId).order("created_at");
  if (eventsError) throw fail(eventsError, "Could not load refund history");
  return { ...data, events: events ?? [] };
}

export async function getCustomerRefundRequest(refundId, customerId) {
  const { data, error } = await getSupabaseAdmin().from("refund_requests")
    .select("id,customer_id,booking_id,reason,amount,currency,status,decision_reason,requested_at,approved_at,processing_at,completed_at,rejected_at,booking:bookings(reference,hotel:hotels(name))")
    .eq("id", refundId).eq("customer_id", customerId).maybeSingle();
  if (error) throw fail(error, "Could not load refund request");
  return ownsCustomerRecord(data, customerId) ? data : null;
}

export async function getSupportDashboardCounts() {
  const supabase = getSupabaseAdmin();
  const [openComplaints, unresolvedComplaints, pendingRefunds, processingRefunds, refunded] = await Promise.all([
    supabase.from("customer_complaints").select("id", { count: "exact", head: true }).eq("status", "open"),
    supabase.from("customer_complaints").select("id", { count: "exact", head: true }).in("status", ["open", "in_progress"]),
    supabase.from("refund_requests").select("id", { count: "exact", head: true }).eq("status", "requested"),
    supabase.from("refund_requests").select("id", { count: "exact", head: true }).eq("status", "processing"),
    supabase.from("refund_requests").select("id", { count: "exact", head: true }).eq("status", "refunded"),
  ]);
  const errors = [openComplaints.error, unresolvedComplaints.error, pendingRefunds.error, processingRefunds.error, refunded.error].filter(Boolean);
  const missing = errors.some((error) => error.code === "42P01" || error.code === "PGRST205");
  if (errors.length && !missing) throw fail(errors[0], "Could not load support metrics");
  return {
    available: errors.length === 0,
    openComplaints: openComplaints.count ?? 0,
    unresolvedComplaints: unresolvedComplaints.count ?? 0,
    pendingRefundRequests: pendingRefunds.count ?? 0,
    processingRefunds: processingRefunds.count ?? 0,
    completedRefunds: refunded.count ?? 0,
  };
}
