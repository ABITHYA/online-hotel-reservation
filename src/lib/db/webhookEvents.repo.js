import "server-only";
import crypto from "node:crypto";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { AppError } from "@/lib/utils/errors";

const T = "webhook_events";

function fail(error) {
  console.error("[db:webhook_events]", error.code, error.message);
  return new AppError("DB_ERROR", "Database error", 500);
}

/** Atomically claims a new, failed, or expired webhook delivery. */
export async function claimWebhookEvent({ eventId, event, token = crypto.randomUUID(), leaseSeconds = 300 }) {
  const { data, error } = await getSupabaseAdmin().rpc("claim_webhook_event", {
    p_provider: "razorpay",
    p_event_id: eventId,
    p_event: event,
    p_processing_token: token,
    p_lease_seconds: leaseSeconds,
  });
  if (error) throw fail(error);
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row.claim_state !== "string") throw new AppError("DB_ERROR", "Could not claim webhook event", 500);
  return { ...row, token };
}

export async function markWebhookProcessed(eventId, token) {
  const { data, error } = await getSupabaseAdmin().rpc("complete_webhook_event", {
    p_provider: "razorpay",
    p_event_id: eventId,
    p_processing_token: token,
  });
  if (error) throw fail(error);
  return data === true;
}

export async function markWebhookFailed(eventId, token, message) {
  const { data, error } = await getSupabaseAdmin().rpc("fail_webhook_event", {
    p_provider: "razorpay",
    p_event_id: eventId,
    p_processing_token: token,
    p_error: String(message).slice(0, 300),
  });
  if (error) throw fail(error);
  return data === true;
}
