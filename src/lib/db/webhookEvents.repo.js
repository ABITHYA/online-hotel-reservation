import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { AppError } from "@/lib/utils/errors";

const T = "webhook_events";

function fail(error) {
  console.error("[db:webhook_events]", error.code, error.message);
  return new AppError("DB_ERROR", "Database error", 500);
}

/**
 * Records a webhook delivery. Returns { isNew: true } if it should be processed.
 * Repeated deliveries return { isNew: false }, except events that previously
 * failed, which are retried.
 */
export async function recordWebhookEvent({ eventId, event }) {
  const db = getSupabaseAdmin();
  const { error } = await db.from(T).insert({ provider: "razorpay", event_id: eventId, event });
  if (!error) return { isNew: true };
  if (error.code !== "23505") throw fail(error);

  const { data: existing, error: e2 } = await db
    .from(T)
    .select("status")
    .eq("provider", "razorpay")
    .eq("event_id", eventId)
    .single();
  if (e2) throw fail(e2);

  if (existing.status === "failed") {
    // Atomically claim the retry so concurrent deliveries don't both process it
    const { data: claimed } = await db
      .from(T)
      .update({ status: "received", error: null })
      .eq("provider", "razorpay")
      .eq("event_id", eventId)
      .eq("status", "failed")
      .select("id");
    return { isNew: claimed?.length > 0 };
  }
  return { isNew: false };
}

export async function markWebhookProcessed(eventId) {
  const { error } = await getSupabaseAdmin()
    .from(T)
    .update({ status: "processed", processed_at: new Date().toISOString() })
    .eq("provider", "razorpay")
    .eq("event_id", eventId);
  if (error) throw fail(error);
}

export async function markWebhookFailed(eventId, message) {
  const { error } = await getSupabaseAdmin()
    .from(T)
    .update({ status: "failed", error: String(message).slice(0, 300) })
    .eq("provider", "razorpay")
    .eq("event_id", eventId);
  if (error) throw fail(error);
}