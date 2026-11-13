import { createClient } from "@supabase/supabase-js";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const TABLES = [
  "profiles",
  "hotels",
  "rooms",
  "bookings",
  "booking_events",
  "payments",
  "webhook_events",
  "reviews",
];

export async function GET() {
  // Development-only route
  if (process.env.NODE_ENV === "production") {
    return Response.json({ ok: false, error: "Not found" }, { status: 404 });
  }

  const report = {
    env: {
      NEXT_PUBLIC_SUPABASE_URL: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
      NEXT_PUBLIC_SUPABASE_ANON_KEY: Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
      SUPABASE_SERVICE_ROLE_KEY: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
    },
    admin: {},
    rpc: null,
    anon: {},
  };

  // ---- 1. Service-role client: tables + function ----
  try {
    const admin = getSupabaseAdmin();

    for (const t of TABLES) {
      const { count, error } = await admin
        .from(t)
        .select("*", { count: "exact", head: true });
      report.admin[t] = error
        ? { ok: false, code: error.code ?? "unknown", status: error.status ?? null }
        : { ok: true, rows: count };
    }

    // Non-existent booking id: should succeed and return no rows
    const { data, error } = await admin.rpc("transition_booking", {
      p_id: "00000000-0000-0000-0000-000000000000",
      p_from: ["pending_payment"],
      p_to: "failed",
    });
    report.rpc = error
      ? { ok: false, code: error.code ?? "unknown" }
      : { ok: true, rowsReturned: data?.length ?? 0 };
  } catch (e) {
    report.admin = { ok: false, error: e?.code ?? "CLIENT_INIT_FAILED" };
  }

  // ---- 2. Anon client: confirm RLS protects money tables ----
  try {
    const anon = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      { auth: { persistSession: false, autoRefreshToken: false } }
    );

    // Hotels are public-read
    const hotels = await anon.from("hotels").select("id", { count: "exact", head: true });
    report.anon.read_hotels = hotels.error
      ? { ok: false, code: hotels.error.code }
      : { ok: true };

    // Bookings: anon must see zero rows (RLS), not real data
    const bookings = await anon.from("bookings").select("id").limit(1);
    report.anon.read_bookings = bookings.error
      ? { ok: true, blocked: true, code: bookings.error.code }
      : { ok: bookings.data.length === 0, rowsVisible: bookings.data.length };

    // Bookings: anon insert must be rejected
    const ins = await anon.from("bookings").insert({ reference: "TEST" });
    report.anon.insert_bookings = ins.error
      ? { ok: true, blocked: true, code: ins.error.code }
      : { ok: false, warning: "anon insert was NOT blocked" };
  } catch (e) {
    report.anon = { ok: false, error: "ANON_CLIENT_FAILED" };
  }

  const allAdminOk =
    TABLES.every((t) => report.admin[t]?.ok === true) && report.rpc?.ok === true;
  const anonOk =
    report.anon.read_hotels?.ok === true &&
    report.anon.read_bookings?.ok === true &&
    report.anon.insert_bookings?.ok === true;

  return Response.json({ ok: allAdminOk && anonOk, allAdminOk, anonOk, report });
}