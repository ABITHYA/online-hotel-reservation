import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getCustomerDashboardRedirect } from "@/lib/services/dashboard/customer-dashboard.mjs";

export const dynamic = "force-dynamic";

export default async function CustomerDashboardLayout({ children }) {
  const user = await getCurrentUser();
  const redirectTo = getCustomerDashboardRedirect(user);
  if (redirectTo) redirect(redirectTo);

  return children;
}
