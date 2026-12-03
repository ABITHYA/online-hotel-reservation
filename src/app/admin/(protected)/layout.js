import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/session";
import AdminShell from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }) {
  let admin;
  try {
    admin = await requireAdmin();
  } catch (error) {
    if (error?.code === "UNAUTHENTICATED") redirect("/admin/login");
    if (error?.code === "FORBIDDEN") redirect("/");
    if (error?.code === "CONFIG_MISSING") {
      return (
        <main className="mx-auto w-full max-w-2xl px-5 py-16">
          <section className="rounded-2xl border border-amber-300 bg-amber-50 p-6 text-amber-950">
            <p className="text-xs font-semibold uppercase tracking-[0.16em]">Admin setup required</p>
            <h1 className="mt-2 text-2xl font-semibold">Supabase configuration is incomplete</h1>
            <p className="mt-3 text-sm">{error.message}</p>
            <p className="mt-3 text-sm">Add the missing values to the project root .env.local file using .env.example as a template, then restart the Next.js server. Find the project URL and anon/publishable key in Supabase Project Settings → API. Keep the service role key server-only.</p>
          </section>
        </main>
      );
    }
    throw error;
  }

  return <AdminShell email={admin.email}>{children}</AdminShell>;
}
