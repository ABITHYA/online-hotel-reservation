import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { AppError } from "@/lib/utils/errors";

// getUser() validates the token with Supabase Auth (unlike getSession()).
export async function getCurrentUser() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) return null;
  return { id: data.user.id, email: data.user.email };
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new AppError("UNAUTHENTICATED", "Please sign in to continue", 401);
  return user;
}

// Role is read from the profiles table, never from client-editable metadata.
export async function requireAdmin() {
  const user = await requireUser();
  const { data, error } = await getSupabaseAdmin()
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (error) throw new AppError("DB_ERROR", "Could not verify permissions", 500);
  if (data?.role !== "admin") throw new AppError("FORBIDDEN", "Not allowed", 403);
  return user;
}