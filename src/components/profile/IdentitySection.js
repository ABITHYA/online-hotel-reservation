"use client";

import { useState } from "react";

export default function IdentitySection({ profile, onSave }) {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    firstName: profile?.firstName || "",
    lastName: profile?.lastName || "",
    displayName: profile?.displayName || "",
    dob: profile?.dob || "2002-04-18",
    gender: profile?.gender || "Woman",
    avatarUrl: profile?.avatarUrl || "",
  });

  // Calculate age from DOB
  const calculateAge = (dobString) => {
    if (!dobString) return null;
    const birth = new Date(dobString);
    const now = new Date();
    let age = now.getFullYear() - birth.getFullYear();
    const m = now.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  const currentAge = calculateAge(formData.dob);

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setFormData((prev) => ({ ...prev, avatarUrl: url }));
    }
  };

  const handleCancel = () => {
    setFormData({
      firstName: profile?.firstName || "",
      lastName: profile?.lastName || "",
      displayName: profile?.displayName || "",
      dob: profile?.dob || "2002-04-18",
      gender: profile?.gender || "Woman",
      avatarUrl: profile?.avatarUrl || "",
    });
    setIsEditing(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (onSave) onSave(formData);
    setIsEditing(false);
  };

  return (
    <div className="bg-surface-card rounded-3xl p-6 md:p-8 shadow-sm border border-border-muted/60 flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-border-muted/50">
        <div>
          <h3 className="font-serif text-xl font-semibold text-on-surface">Personal Identity</h3>
          <p className="text-xs text-text-secondary mt-0.5">
            Your name as it appears on your official travel passport or Aadhaar card.
          </p>
        </div>

        {!isEditing ? (
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="px-4 py-2 rounded-xl bg-surface-sand hover:bg-surface-container text-primary font-semibold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">edit</span>
            <span>Edit</span>
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCancel}
              className="px-3.5 py-1.5 rounded-xl text-text-secondary hover:text-on-surface text-xs font-semibold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="px-4 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-sm transition-all cursor-pointer"
            >
              Save
            </button>
          </div>
        )}
      </div>

      {/* Avatar & Basic Identity */}
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
        {/* Profile Avatar with Upload */}
        <div className="relative group shrink-0">
          <div className="w-24 h-24 rounded-full overflow-hidden ring-4 ring-surface-sand shadow-inner bg-surface-sand">
            <img
              src={formData.avatarUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80"}
              alt="Profile Avatar"
              className="w-full h-full object-cover"
            />
          </div>
          {isEditing && (
            <label className="absolute inset-0 rounded-full bg-black/40 flex flex-col items-center justify-center text-white text-[10px] font-semibold opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
              <span className="material-symbols-outlined text-[20px]">photo_camera</span>
              <span>Change</span>
              <input type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
            </label>
          )}
        </div>

        {/* Identity Fields Grid */}
        <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* First Name */}
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
              First Name
            </label>
            {isEditing ? (
              <input
                type="text"
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                className="h-11 px-3 bg-surface-sand/50 rounded-xl text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary focus:bg-surface-card border border-border-muted/50"
              />
            ) : (
              <p className="text-sm font-semibold text-on-surface py-1">
                {formData.firstName || "Not provided"}
              </p>
            )}
          </div>

          {/* Last Name */}
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
              Last Name
            </label>
            {isEditing ? (
              <input
                type="text"
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                className="h-11 px-3 bg-surface-sand/50 rounded-xl text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary focus:bg-surface-card border border-border-muted/50"
              />
            ) : (
              <p className="text-sm font-semibold text-on-surface py-1">
                {formData.lastName || "Not provided"}
              </p>
            )}
          </div>

          {/* Display Name */}
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
              Display Name (Public on reviews)
            </label>
            {isEditing ? (
              <input
                type="text"
                value={formData.displayName}
                onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                className="h-11 px-3 bg-surface-sand/50 rounded-xl text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary focus:bg-surface-card border border-border-muted/50"
              />
            ) : (
              <p className="text-sm font-semibold text-on-surface py-1">
                {formData.displayName || `${formData.firstName} ${formData.lastName?.[0] || ""}.`}
              </p>
            )}
          </div>

          {/* Date of Birth & Derived Age */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
                Date of Birth
              </label>
              {currentAge && (
                <span className="text-[11px] font-bold text-primary bg-primary-subtle px-2 py-0.2 rounded-md">
                  {currentAge} yrs old
                </span>
              )}
            </div>

            {isEditing ? (
              <input
                type="date"
                value={formData.dob}
                onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                className="h-11 px-3 bg-surface-sand/50 rounded-xl text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary focus:bg-surface-card border border-border-muted/50"
              />
            ) : (
              <p className="text-sm font-semibold text-on-surface py-1">
                {new Date(formData.dob).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}{" "}
                <span className="text-text-secondary font-normal">({currentAge} years)</span>
              </p>
            )}
            <span className="text-[10px] text-text-secondary flex items-center gap-1">
              <span className="material-symbols-outlined text-[13px] text-secondary">lock</span>
              Only you and verified hosts during check-in see your DOB.
            </span>
          </div>

          {/* Gender */}
          <div className="flex flex-col gap-1 sm:col-span-2">
            <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
              Gender (Optional)
            </label>
            {isEditing ? (
              <div className="flex flex-wrap gap-2 pt-1">
                {["Woman", "Man", "Non-binary", "Prefer not to say"].map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setFormData({ ...formData, gender: g })}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      formData.gender === g
                        ? "bg-primary text-white shadow-sm"
                        : "bg-surface-sand text-on-surface hover:bg-surface-container"
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-sm font-semibold text-on-surface py-1">
                {formData.gender || "Prefer not to say"}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

