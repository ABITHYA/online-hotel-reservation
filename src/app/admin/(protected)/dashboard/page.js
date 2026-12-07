import Link from "next/link";
import { getAdminDashboardData } from "@/lib/admin/data";
import { formatINR } from "@/lib/utils/currency";

const number = (value) => value == null ? "—" : new Intl.NumberFormat("en-IN").format(value);
const statusLabel = (value) => String(value || "unknown").replaceAll("_", " ");

function Metric({ label, value, note, icon }) {
  return <article className="rounded-2xl border border-[#e5e0d8] bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"><div className="flex items-center justify-between"><span className="text-sm font-medium text-[#69635c]">{label}</span><span aria-hidden="true" className="material-symbols-outlined rounded-xl bg-[#fbf0eb] p-2 text-[#9f3c16]">{icon}</span></div><p className="mt-4 text-2xl font-semibold tracking-tight">{value}</p><p className="mt-1 text-xs text-[#847d74]">{note}</p></article>;
}

function Trend({ rows, field, title, formatter = number, color = "#a44420" }) {
  const max = Math.max(1, ...rows.map((row) => Number(row[field] || 0)));
  return <section className="rounded-2xl border border-[#e5e0d8] bg-white p-5 shadow-sm"><div className="flex items-start justify-between"><div><h2 className="font-serif text-lg font-semibold">{title}</h2><p className="mt-1 text-xs text-[#847d74]">From recorded booking rows · six months</p></div><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} /></div>
    {rows.every((row) => !row[field]) ? <p className="mt-8 rounded-xl bg-[#f7f4f0] p-5 text-center text-sm text-[#736c64]">No recorded data for this period.</p> : <div className="mt-6 flex h-44 items-end gap-2 sm:gap-4">{rows.map((row) => { const value = Number(row[field] || 0); return <div key={row.label} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"><span className="max-w-full truncate text-[10px] text-[#746d65]">{formatter(value)}</span><div className="w-full max-w-12 rounded-t-md" title={`${row.label}: ${formatter(value)}`} style={{ height: `${Math.max(3, value / max * 100)}%`, backgroundColor: color, opacity: value ? 1 : .18 }} /><span className="text-xs text-[#746d65]">{row.label}</span></div>; })}</div>}
  </section>;
}

export default async function AdminOverviewPage() {
  const data = await getAdminDashboardData();
  const unavailable = "Unavailable";
  const cityCounts = new Map();
  data.popularHotels.forEach(({ hotel, count }) => { if (hotel.city) cityCounts.set(hotel.city, (cityCounts.get(hotel.city) || 0) + count); });
  const popularDestinations = [...cityCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

  return <div className="space-y-7">
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9f3c16]">Staylane operations</p><h1 className="mt-2 font-serif text-3xl font-semibold">Overview</h1><p className="mt-1 text-sm text-[#706a63]">Live totals from the Staylane database. No sample analytics are shown.</p></div><Link href="/admin/reports" className="rounded-xl border border-[#ded8cf] bg-white px-4 py-2.5 text-sm font-semibold hover:bg-[#f8f6f3]">View reports →</Link></div>
    {(Object.values(data.errors).some(Boolean)) && <div role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">Some admin data could not be loaded. Check Supabase server configuration and confirm the related tables are available.</div>}
    {data.rowsTruncated && <div role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">Analytics use the latest 5,000 booking records; historical totals may be incomplete.</div>}
    {data.nonInrPaidCount > 0 && <div role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">{data.nonInrPaidCount} paid booking record(s) use other currencies. They are excluded from revenue totals without conversion.</div>}

    <section aria-label="Booking and platform totals" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Metric label="Total bookings" value={number(data.totals.bookings)} note="All booking records" icon="luggage" />
      <Metric label="Registered users" value={number(data.totals.users)} note="Profiles in the user table" icon="group" />
      <Metric label="Hotels listed" value={number(data.totals.hotels)} note="Cached hotel records" icon="hotel" />
      <Metric label="Paid revenue" value={data.revenue == null ? unavailable : formatINR(data.revenue, "INR") || unavailable} note={data.revenue == null ? "Full revenue total unavailable" : "Paid booking amounts"} icon="currency_rupee" />
    </section>

    <section className="grid gap-4 sm:grid-cols-3"><Metric label="Pending payment" value={number(data.statusCounts.pending_payment)} note="Current booking status" icon="hourglass_top" /><Metric label="Confirmed" value={number(data.statusCounts.confirmed)} note="Supplier confirmed" icon="check_circle" /><Metric label="Cancelled" value={number(data.statusCounts.cancelled)} note="Recorded cancellations" icon="event_busy" /></section>

    <section className="grid gap-4 xl:grid-cols-2"><Trend rows={data.trend} field="bookings" title="Booking trend" /><Trend rows={data.trend} field="revenue" title="Paid revenue trend" formatter={(value) => formatINR(value, "INR") || "Unavailable"} color="#417252" /></section>

    <section className="grid gap-5 xl:grid-cols-[1.4fr_0.8fr]">
      <div className="overflow-hidden rounded-2xl border border-[#e5e0d8] bg-white shadow-sm"><div className="flex items-center justify-between border-b border-[#eeeae4] px-5 py-4"><div><h2 className="font-serif text-lg font-semibold">Recent bookings</h2><p className="text-xs text-[#847d74]">Latest records from the booking table</p></div><Link href="/admin/bookings" className="text-xs font-semibold text-[#9f3c16]">All bookings →</Link></div>
        {data.recentBookings.length ? <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead className="bg-[#faf9f7] text-xs uppercase text-[#777168]"><tr><th className="px-5 py-3">Reference</th><th className="px-5 py-3">Stay</th><th className="px-5 py-3">Dates</th><th className="px-5 py-3">Total</th><th className="px-5 py-3">Status</th></tr></thead><tbody>{data.recentBookings.map((booking) => <tr key={booking.id} className="border-t border-[#f0ede8]"><td className="px-5 py-3 font-semibold">{booking.reference}</td><td className="px-5 py-3">{booking.hotel?.name || "Hotel unavailable"}</td><td className="px-5 py-3 text-xs text-[#69635c]">{booking.check_in} – {booking.check_out}</td><td className="px-5 py-3">{formatINR(booking.amount, booking.currency) || "Unavailable"}</td><td className="px-5 py-3 capitalize">{statusLabel(booking.status)}</td></tr>)}</tbody></table></div> : <p className="p-8 text-center text-sm text-[#777168]">{data.errors.bookings ? "Booking data is not available." : "No bookings have been recorded yet."}</p>}</div>
      <div className="rounded-2xl border border-[#e5e0d8] bg-white p-5 shadow-sm"><h2 className="font-serif text-lg font-semibold">Popular destinations</h2><p className="mt-1 text-xs text-[#847d74]">Based on stored bookings and hotel city data</p>{popularDestinations.length ? <ul className="mt-4 divide-y divide-[#f0ede8]">{popularDestinations.map(([city, count], index) => <li key={city} className="flex items-center justify-between py-3"><span className="flex items-center gap-3"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#f4f0ea] text-xs font-semibold">{index + 1}</span><span className="font-medium">{city}</span></span><span className="text-xs text-[#756e66]">{number(count)} bookings</span></li>)}</ul> : <p className="mt-5 rounded-xl bg-[#f7f4f0] p-4 text-sm text-[#736c64]">Destination analytics appear when booking and hotel records are available.</p>}
        <h3 className="mt-6 border-t border-[#eeeae4] pt-5 text-sm font-semibold">Most booked hotels</h3>{data.popularHotels.length ? <ul className="mt-2 space-y-2">{data.popularHotels.map(({ hotel, count }) => <li key={hotel.id} className="flex justify-between gap-3 text-sm"><span className="truncate">{hotel.name}</span><span className="shrink-0 text-[#756e66]">{number(count)}</span></li>)}</ul> : <p className="mt-2 text-sm text-[#756e66]">No linked hotel bookings yet.</p>}</div>
    </section>
  </div>;
}
