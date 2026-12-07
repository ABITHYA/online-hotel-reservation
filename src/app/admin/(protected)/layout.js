import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/session";
import AdminShell from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function ProtectedAdminLayout({ children }) {
  let admin;
  try {
    admin = await requireAdmin();
  } catch (error) {
    if (error?.status === 401) redirect("/admin/login");
    redirect("/");
  }
  return <AdminShell email={admin.email}>{children}</AdminShell>;
}
