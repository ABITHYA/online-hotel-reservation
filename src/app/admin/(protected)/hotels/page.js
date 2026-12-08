import AdminHotelCatalog from "@/components/admin/AdminHotelCatalog";

export default function AdminHotelsPage() {
  return <div className="space-y-6"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9f3c16]">Inventory</p><h1 className="mt-2 font-serif text-3xl font-semibold">Hotel listings</h1><p className="mt-1 text-sm text-[#706a63]">Cached supplier hotel snapshots. This view is read-only because hotel create, edit, and visibility APIs are not present.</p></div>
    <AdminHotelCatalog />
  </div>;
}
