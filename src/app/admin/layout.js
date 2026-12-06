import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/session";

const links = [
  ["Overview", "/admin"],
  ["Users", "/admin/users"],
  ["Bookings", "/admin/bookings"],
  ["Reviews", "/admin/reviews"],
];

export default async function AdminLayout({ children }) {
  try {
    await requireAdmin();
  } catch (error) {
    redirect(error?.status === 401 ? "/login?next=%2Fadmin" : "/");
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
