import AdminUsersTable from "@/components/admin/AdminUsersTable";
import { getAdminBookings, getAdminUsers } from "@/lib/admin/data";

export default async function AdminUsersPage() {
  const [users, bookings] = await Promise.all([getAdminUsers(), getAdminBookings()]);
  const bookingCounts = new Map();
  bookings.rows.forEach((booking) => bookingCounts.set(booking.user_id, (bookingCounts.get(booking.user_id) || 0) + 1));
  const rows = users.rows.map((user) => ({
    ...user,
    bookingCount: bookings.error ? null : bookingCounts.get(user.id) || 0,
    bookingHistory: bookings.rows.filter((booking) => booking.user_id === user.id).slice(0, 3),
  }));
  return <div className="space-y-6"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9f3c16]">Customers</p><h1 className="mt-2 font-serif text-3xl font-semibold">Users</h1><p className="mt-1 text-sm text-[#706a63]">Profile directory and booking counts. Contact fields are omitted by the current profile contract.</p></div>
    {(users.error || bookings.error) && <p role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">Some user or booking records could not be loaded. Check server configuration and database migrations.</p>}
    {(users.capped || bookings.capped) && <p role="status" className="rounded-xl border border-[#e5e0d8] bg-white p-3 text-xs text-[#706a63]">Booking counts use the latest 500 booking rows; ask the backend team for paginated aggregates to produce complete histories.</p>}
    <AdminUsersTable rows={rows} />
  </div>;
}
