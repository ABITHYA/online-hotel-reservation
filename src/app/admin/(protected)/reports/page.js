import { getAdminReportData } from "@/lib/admin/data";
import { formatINR } from "@/lib/utils/currency";

function Bars({ title, note, rows, valueKey, color, format }) {
  const max = Math.max(1, ...rows.map((row) => Number(row[valueKey] || 0)));
  return <section className="rounded-2xl border border-[#e5e0d8] bg-white p-5 shadow-sm"><h2 className="font-serif text-lg font-semibold">{title}</h2><p className="mt-1 text-xs text-[#847d74]">{note}</p>
    {rows.length && rows.some((row) => Number(row[valueKey])) ? <div className="mt-5 flex h-56 items-end gap-2 overflow-x-auto">{rows.map((row, index) => { const value = Number(row[valueKey] || 0); return <div key={`${row.label || row.name}-${index}`} className="flex h-full min-w-12 flex-1 flex-col items-center justify-end gap-2"><span className="max-w-24 truncate text-[10px] text-[#746d65]">{format(value)}</span><div className="w-full max-w-14 rounded-t-md" title={`${row.label || row.name}: ${format(value)}`} style={{ height: `${Math.max(3, value / max * 100)}%`, backgroundColor: color, opacity: value ? 1 : .18 }} /><span className="max-w-full truncate text-xs text-[#746d65]">{row.label || row.name}</span></div>; })}</div> : <p className="mt-5 rounded-xl bg-[#f7f4f0] p-5 text-center text-sm text-[#736c64]">No recorded values for this report.</p>}
  </section>;
}

export default async function AdminReportsPage() {
  const data = await getAdminReportData();
  return <div className="space-y-6"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9f3c16]">Insights</p><h1 className="mt-2 font-serif text-3xl font-semibold">Reports</h1><p className="mt-1 text-sm text-[#706a63]">Aggregated from stored booking rows. Revenue includes paid records in the website currency; records in other currencies are excluded without conversion.</p></div>
    {data.error && <p role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">Report data is incomplete because booking or hotel records could not be loaded.</p>}
    {data.capped && <p role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">Reports are based on the latest 5,000 bookings and may omit older records.</p>}
    <div className="grid gap-5 xl:grid-cols-2"><Bars title="Monthly bookings" note="Bookings grouped by creation month" rows={data.months} valueKey="bookings" color="#a44420" format={(value) => new Intl.NumberFormat("en-IN").format(value)} /><Bars title="Paid revenue by month" note="Other currency values are excluded without conversion" rows={data.months} valueKey="paidInr" color="#417252" format={(value) => formatINR(value, "INR") || "Unavailable"} /></div>
    <div className="grid gap-5 xl:grid-cols-2"><Bars title="Booking status distribution" note="Counts within the loaded booking records" rows={data.statuses.map((row) => ({ ...row, label: row.name.replaceAll("_", " ") }))} valueKey="value" color="#8d684c" format={(value) => new Intl.NumberFormat("en-IN").format(value)} /><Bars title="Most booked hotels" note="Hotels linked to stored booking rows" rows={data.popularHotels} valueKey="count" color="#607e6a" format={(value) => `${new Intl.NumberFormat("en-IN").format(value)} bookings`} /><Bars title="Popular destinations" note="Destination counts joined through stored hotel snapshots" rows={data.popularDestinations} valueKey="count" color="#8d684c" format={(value) => `${new Intl.NumberFormat("en-IN").format(value)} bookings`} /></div>
  </div>;
}
