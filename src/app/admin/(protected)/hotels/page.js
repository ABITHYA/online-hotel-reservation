import AdminHotelsTable from "@/components/admin/AdminHotelsTable";
import { getAdminHotels } from "@/lib/admin/data";

export default async function AdminHotelsPage() {
  const data = await getAdminHotels();
  return <div className="space-y-6"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9f3c16]">Inventory</p><h1 className="mt-2 font-serif text-3xl font-semibold">Hotel listings</h1><p className="mt-1 text-sm text-[#706a63]">Cached supplier hotel snapshots. This view is read-only because hotel create, edit, and visibility APIs are not present.</p></div>
    {data.error && <p role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">Hotel data could not be loaded. Check Supabase configuration and confirm the hotel snapshot table exists.</p>}
    {data.capped && <p role="status" className="rounded-xl border border-[#e5e0d8] bg-white p-3 text-xs text-[#706a63]">Showing the first 1,000 records. The backend needs a paginated hotel list endpoint for larger catalogues.</p>}
    <AdminHotelsTable rows={data.rows} />
  </div>;
}
