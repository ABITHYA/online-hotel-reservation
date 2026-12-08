import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/session";
import { getAdminLayoutAccess } from "@/lib/services/admin/admin-layout.mjs";

const links = [
  ["Overview", "/admin"],
  ["Bookings", "/admin/bookings"],
  ["Customers", "/admin/users"],
  ["Hotels", "/admin/hotels"],
  ["Rooms", "/admin/rooms"],
  ["Reviews", "/admin/reviews"],
  ["Complaints", "/admin/complaints"],
  ["Refunds", "/admin/refunds"],
];

export default async function AdminLayout({ children }) {
  let authorizationError = null;
  try {
    await requireAdmin();
  } catch (error) {
    authorizationError = error;
  }

  const access = getAdminLayoutAccess(authorizationError);
  if (access.state === "login_required") redirect("/admin/login");
  if (access.state === "unauthorized") {
    return (
      <main className="mx-auto flex min-h-[60vh] w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 py-12 text-center">
        <h1 className="font-serif text-3xl font-semibold text-on-surface">Unauthorized Access</h1>
        <p className="mt-3 text-sm text-text-secondary">Your account does not have permission to access the admin area.</p>
        <Link href="/" className="mt-6 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover">Return to Staylane</Link>
      </main>
    );
  }
  if (access.state === "error") {
    return (
      <main className="mx-auto flex min-h-[60vh] w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 py-12 text-center">
        <h1 className="font-serif text-3xl font-semibold text-on-surface">Admin access unavailable</h1>
        <p role="alert" className="mt-3 text-sm text-text-secondary">We could not verify administrator access right now. Please try again later.</p>
      </main>
    );
  }

  return (
    <div className="min-h-[70vh] bg-surface-sand/40">
      <nav aria-label="Admin navigation" className="border-b border-border-muted/60 bg-surface-card">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap gap-2 px-4 py-3 sm:px-6">
          {links.map(([label, href]) => (
            <Link key={href} href={href} className="rounded-lg px-3 py-2 text-sm font-semibold text-on-surface hover:bg-surface-sand focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
              {label}
            </Link>
          ))}
        </div>
      </nav>
      {children}
    </div>
  );
}
