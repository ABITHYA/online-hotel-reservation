"use client";

import { useState } from "react";

export default function SavedTravelersSection({ travelers = [], onSaveTravelers }) {
  const [list, setList] = useState(travelers);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTraveler, setEditingTraveler] = useState(null);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    relationship: "Family",
    dob: "",
    passportNumber: "",
  });

  const handleOpenAdd = () => {
    setEditingTraveler(null);
    setFormData({
      firstName: "",
      lastName: "",
      relationship: "Family",
      dob: "",
      passportNumber: "",
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (t) => {
    setEditingTraveler(t);
    setFormData({
      firstName: t.firstName,
      lastName: t.lastName,
      relationship: t.relationship || "Family",
      dob: t.dob || "",
      passportNumber: t.passportNumber || "",
    });
    setModalOpen(true);
  };

  const handleDelete = (id) => {
    const updated = list.filter((t) => t.id !== id);
    setList(updated);
    if (onSaveTravelers) onSaveTravelers(updated);
  };

  const handleSaveModal = (e) => {
    e.preventDefault();
    if (!formData.firstName || !formData.lastName) return;

    let updated;
    if (editingTraveler) {
      updated = list.map((t) =>
        t.id === editingTraveler.id ? { ...t, ...formData } : t
      );
    } else {
      const newTrav = {
        id: `trav_${Date.now()}`,
        ...formData,
      };
      updated = [...list, newTrav];
    }

    setList(updated);
    if (onSaveTravelers) onSaveTravelers(updated);
    setModalOpen(false);
  };

  return (
    <>
      <div className="bg-surface-card rounded-3xl p-6 md:p-8 shadow-sm border border-border-muted/60 flex flex-col gap-6">
        <div className="flex items-center justify-between pb-4 border-b border-border-muted/50">
          <div>
            <h3 className="font-serif text-xl font-semibold text-on-surface">Saved Co-Travelers</h3>
            <p className="text-xs text-text-secondary mt-0.5">
              Add family or frequent companions to auto-fill guest details and room allocations during checkout.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenAdd}
            className="px-4 py-2 bg-primary hover:bg-primary-hover active:scale-[0.98] text-white font-semibold text-xs rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[16px]">person_add</span>
            <span>Add Traveler</span>
          </button>
        </div>

        {list.length === 0 ? (
          <div className="p-8 text-center bg-surface-sand/40 rounded-2xl border border-dashed border-border-muted flex flex-col items-center gap-2">
            <span className="material-symbols-outlined text-4xl text-text-secondary">group_add</span>
            <p className="text-xs font-semibold text-on-surface">No co-travelers saved yet</p>
            <p className="text-[11px] text-text-secondary max-w-xs">
              Save your spouse, family members, or friends to pre-fill their check-in details with one click.
            </p>
            <button
              onClick={handleOpenAdd}
              type="button"
              className="mt-2 text-xs font-semibold text-primary hover:underline cursor-pointer"
            >
              + Add first co-traveler
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {list.map((t) => (
              <div
                key={t.id}
                className="bg-surface-sand/50 hover:bg-surface-sand rounded-2xl p-4 border border-border-muted/50 flex items-start justify-between gap-3 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-surface-card text-primary font-serif font-bold text-sm flex items-center justify-center shadow-sm">
                    {t.firstName[0]}
                    {t.lastName[0]}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold text-sm text-on-surface">
                        {t.firstName} {t.lastName}
                      </h4>
                      <span className="text-[10px] bg-badge-amber-subtle text-tertiary px-2 py-0.2 rounded-full font-semibold">
                        {t.relationship}
                      </span>
                    </div>

                    <p className="text-xs text-text-secondary mt-0.5">
                      DOB:{" "}
                      {t.dob
                        ? new Date(t.dob).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })
                        : "Not specified"}
                      {t.passportNumber && ` · Pass: ${t.passportNumber}`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(t)}
                    className="p-1.5 rounded-lg text-text-secondary hover:text-on-surface hover:bg-surface-card transition-colors cursor-pointer"
                    title="Edit Traveler"
                  >
                    <span className="material-symbols-outlined text-[16px]">edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(t.id)}
                    className="p-1.5 rounded-lg text-text-secondary hover:text-red-600 hover:bg-surface-card transition-colors cursor-pointer"
                    title="Delete Traveler"
                  >
                    <span className="material-symbols-outlined text-[16px]">delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Traveler Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div
            className="w-full max-w-md bg-surface-card rounded-3xl shadow-2xl p-6 sm:p-8 flex flex-col gap-5 relative border border-border-muted/60"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setModalOpen(false)}
              type="button"
              className="absolute top-5 right-5 w-8 h-8 rounded-full flex items-center justify-center text-text-secondary hover:text-on-surface hover:bg-surface-sand transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>

            <div>
              <h3 className="font-serif text-xl font-semibold text-on-surface">
                {editingTraveler ? "Edit Co-Traveler" : "Add Co-Traveler"}
              </h3>
              <p className="text-xs text-text-secondary mt-0.5">
                Details will be saved for easy 1-click booking assignment.
              </p>
            </div>

            <form onSubmit={handleSaveModal} className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
                    First Name
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    className="h-11 px-3 bg-surface-sand/50 rounded-xl text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary border border-border-muted/50"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
                    Last Name
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    className="h-11 px-3 bg-surface-sand/50 rounded-xl text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary border border-border-muted/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
                    Relationship
                  </label>
                  <select
                    value={formData.relationship}
                    onChange={(e) => setFormData({ ...formData, relationship: e.target.value })}
                    className="h-11 px-3 bg-surface-sand/50 rounded-xl text-xs font-semibold text-on-surface outline-none focus:ring-2 focus:ring-primary border border-border-muted/50"
                  >
                    <option value="Spouse">Spouse</option>
                    <option value="Partner">Partner</option>
                    <option value="Sister">Sister</option>
                    <option value="Brother">Brother</option>
                    <option value="Child">Child</option>
                    <option value="Friend">Friend</option>
                    <option value="Colleague">Colleague</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
                    Date of Birth
                  </label>
                  <input
                    type="date"
                    value={formData.dob}
                    onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                    className="h-11 px-3 bg-surface-sand/50 rounded-xl text-xs font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary border border-border-muted/50"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
                  Passport Number (Optional for international stays)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Z1234567"
                  value={formData.passportNumber}
                  onChange={(e) => setFormData({ ...formData, passportNumber: e.target.value.toUpperCase() })}
                  className="h-11 px-3 bg-surface-sand/50 rounded-xl text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary border border-border-muted/50 uppercase"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-text-secondary hover:text-on-surface cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-xl shadow-sm transition-all cursor-pointer"
                >
                  {editingTraveler ? "Save Changes" : "Save Traveler"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

