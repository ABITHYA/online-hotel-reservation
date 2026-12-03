import AdminBookingsTable from "@/components/admin/AdminBookingsTable";
import { getAdminBookings } from "@/lib/admin/data";

export default async function AdminBookingsPage() {
  const data = await getAdminBookings();
  return <div className="space-y-6"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9f3c16]">Operations</p><h1 className="mt-2 font-serif text-3xl font-semibold">Bookings</h1><p className="mt-1 text-sm text-[#706a63]">Review recorded booking and payment statuses. Status changes, cancellation, and refunds are not enabled here.</p></div>
    {data.error && <p role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">Booking or hotel data could not be loaded. Confirm Supabase configuration and database migrations.</p>}
    {data.capped && <p role="status" className="rounded-xl border border-[#e5e0d8] bg-white p-3 text-xs text-[#706a63]">Showing the latest 500 rows. Refine with search and status filters.</p>}
    <AdminBookingsTable rows={data.rows} />
  </div>;
}
