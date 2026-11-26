"use client";

import { useState } from "react";

export default function ContactSection({
  profile,
  onVerifyEmail,
  onVerifyPhone,
  onSave,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    email: profile?.email || "",
    phone: profile?.phone || "+91 98765 43210",
    backupEmail: profile?.backupEmail || "",
    country: profile?.country || "India",
    city: profile?.city || "Jaipur",
    address: profile?.address || "",
    gstin: profile?.gstin || "",
  });

  const handleCancel = () => {
    setFormData({
      email: profile?.email || "",
      phone: profile?.phone || "+91 98765 43210",
      backupEmail: profile?.backupEmail || "",
      country: profile?.country || "India",
      city: profile?.city || "Jaipur",
      address: profile?.address || "",
      gstin: profile?.gstin || "",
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
          <h3 className="font-serif text-xl font-semibold text-on-surface">Contact & Tax Invoicing</h3>
          <p className="text-xs text-text-secondary mt-0.5">
            Where we dispatch verified booking confirmations, door codes, and Indian GST invoices.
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Email */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
              Primary Email
            </label>
            {profile?.emailVerified ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-secondary bg-badge-green-subtle px-2 py-0.5 rounded-full">
                <span className="material-symbols-outlined text-[13px]">verified</span>
                <span>Verified</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onVerifyEmail(formData.email)}
                className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
              >
                Verify Email
              </button>
            )}
          </div>

          {isEditing ? (
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="h-11 px-3 bg-surface-sand/50 rounded-xl text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary focus:bg-surface-card border border-border-muted/50"
            />
          ) : (
            <p className="text-sm font-semibold text-on-surface py-1">{formData.email}</p>
          )}
        </div>

        {/* Mobile Phone */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
              Mobile Phone (WhatsApp & SMS)
            </label>
            {profile?.phoneVerified ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-secondary bg-badge-green-subtle px-2 py-0.5 rounded-full">
                <span className="material-symbols-outlined text-[13px]">verified</span>
                <span>Verified</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onVerifyPhone(formData.phone)}
                className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
              >
                Verify Phone
              </button>
            )}
          </div>

          {isEditing ? (
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="h-11 px-3 bg-surface-sand/50 rounded-xl text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary focus:bg-surface-card border border-border-muted/50"
            />
          ) : (
            <p className="text-sm font-semibold text-on-surface py-1">
              {profile?.phoneMasked || formData.phone}
            </p>
          )}
        </div>

        {/* Backup Email */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
            Backup Email (Optional)
          </label>
          {isEditing ? (
            <input
              type="email"
              value={formData.backupEmail}
              onChange={(e) => setFormData({ ...formData, backupEmail: e.target.value })}
              placeholder="e.g. personal@gmail.com"
              className="h-11 px-3 bg-surface-sand/50 rounded-xl text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary focus:bg-surface-card border border-border-muted/50"
            />
          ) : (
            <p className="text-sm font-medium text-on-surface py-1">
              {formData.backupEmail || "None added"}
            </p>
          )}
        </div>

        {/* Indian GSTIN for Business Travel */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
              GSTIN (Tax Invoice for Business)
            </label>
            <span className="text-[10px] text-text-secondary">India Tax Claim</span>
          </div>

          {isEditing ? (
            <input
              type="text"
              value={formData.gstin}
              onChange={(e) => setFormData({ ...formData, gstin: e.target.value.toUpperCase() })}
              placeholder="e.g. 08AABCN1234F1Z9"
              className="h-11 px-3 bg-surface-sand/50 rounded-xl text-sm font-mono text-on-surface outline-none focus:ring-2 focus:ring-primary focus:bg-surface-card border border-border-muted/50 uppercase"
            />
          ) : (
            <p className="text-sm font-mono font-medium text-on-surface py-1">
              {formData.gstin || "Not provided"}
            </p>
          )}
        </div>

        {/* Home / Billing Address */}
        <div className="flex flex-col gap-1.5 md:col-span-2">
          <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
            Residential / Billing Address
          </label>
          {isEditing ? (
            <textarea
              rows={2}
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              className="p-3 bg-surface-sand/50 rounded-xl text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary focus:bg-surface-card border border-border-muted/50"
            />
          ) : (
            <p className="text-sm text-on-surface py-1">
              {formData.address || "402, Civil Lines, Jaipur, Rajasthan 302006, India"}
            </p>
          )}
          <span className="text-[10px] text-text-secondary flex items-center gap-1">
            <span className="material-symbols-outlined text-[13px] text-secondary">lock</span>
            Only used to auto-generate tax receipts and official arrival vouchers.
          </span>
        </div>
      </div>
    </div>
  );
}

