"use client";

import { useState } from "react";

export default function PreferencesSection({ profile, onSave }) {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    preferredCurrency: profile?.preferredCurrency || "INR (₹)",
    preferredLanguage: profile?.preferredLanguage || "English (India)",
    dietaryPreference: profile?.dietaryPreference || "Vegetarian",
    accessibilityNeeds: profile?.accessibilityNeeds || "None",
    roomPreferences: profile?.roomPreferences || [
      "High floor",
      "Quiet courtyard",
      "Heritage King Bed",
      "Non-smoking",
    ],
  });

  const availableRoomPrefs = [
    "High floor",
    "Quiet courtyard",
    "Heritage King Bed",
    "Non-smoking",
    "Early check-in",
    "Feather-free pillows",
    "Near elevator",
    "Extra towels",
  ];

  const dietaryOptions = [
    "Vegetarian",
    "Pure Vegetarian (Jain)",
    "Vegan",
    "Halal",
    "Gluten-free",
    "No preference",
  ];

  const toggleRoomPref = (pref) => {
    if (formData.roomPreferences.includes(pref)) {
      setFormData({
        ...formData,
        roomPreferences: formData.roomPreferences.filter((p) => p !== pref),
      });
    } else {
      setFormData({
        ...formData,
        roomPreferences: [...formData.roomPreferences, pref],
      });
    }
  };

  const handleCancel = () => {
    setFormData({
      preferredCurrency: profile?.preferredCurrency || "INR (₹)",
      preferredLanguage: profile?.preferredLanguage || "English (India)",
      dietaryPreference: profile?.dietaryPreference || "Vegetarian",
      accessibilityNeeds: profile?.accessibilityNeeds || "None",
      roomPreferences: profile?.roomPreferences || [
        "High floor",
        "Quiet courtyard",
        "Heritage King Bed",
        "Non-smoking",
      ],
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
          <h3 className="font-serif text-xl font-semibold text-on-surface">Stay & Hospitality Preferences</h3>
          <p className="text-xs text-text-secondary mt-0.5">
            Pre-communicated to your host prior to arrival for a tailored experience.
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
        {/* Currency & Language */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
            Display Currency
          </label>
          {isEditing ? (
            <select
              value={formData.preferredCurrency}
              onChange={(e) => setFormData({ ...formData, preferredCurrency: e.target.value })}
              className="h-11 px-3 bg-surface-sand/50 rounded-xl text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary border border-border-muted/50"
            >
              <option value="INR (₹)">INR (₹) · Indian Rupee</option>
              <option value="USD ($)">USD ($) · US Dollar</option>
              <option value="EUR (€)">EUR (€) · Euro</option>
              <option value="AED (د.إ)">AED (د.إ) · UAE Dirham</option>
            </select>
          ) : (
            <div className="flex items-center gap-2 py-1">
              <span className="font-semibold text-sm text-on-surface">{formData.preferredCurrency}</span>
              <span className="text-[10px] bg-badge-green-subtle text-secondary font-bold px-2 py-0.5 rounded-full">
                Primary
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
            Preferred Language
          </label>
          {isEditing ? (
            <select
              value={formData.preferredLanguage}
              onChange={(e) => setFormData({ ...formData, preferredLanguage: e.target.value })}
              className="h-11 px-3 bg-surface-sand/50 rounded-xl text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary border border-border-muted/50"
            >
              <option value="English (India)">English (India)</option>
              <option value="Hindi (हिन्दी)">Hindi (हिन्दी)</option>
              <option value="English (US)">English (US)</option>
            </select>
          ) : (
            <p className="text-sm font-semibold text-on-surface py-1">{formData.preferredLanguage}</p>
          )}
        </div>

        {/* Dietary Requirements */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
            Dietary & Breakfast Needs
          </label>
          {isEditing ? (
            <select
              value={formData.dietaryPreference}
              onChange={(e) => setFormData({ ...formData, dietaryPreference: e.target.value })}
              className="h-11 px-3 bg-surface-sand/50 rounded-xl text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary border border-border-muted/50"
            >
              {dietaryOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          ) : (
            <div className="flex items-center gap-2 py-1">
              <span className="material-symbols-outlined text-secondary text-[18px]">restaurant</span>
              <span className="text-sm font-semibold text-on-surface">{formData.dietaryPreference}</span>
            </div>
          )}
        </div>

        {/* Accessibility */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
            Accessibility Needs
          </label>
          {isEditing ? (
            <input
              type="text"
              value={formData.accessibilityNeeds}
              onChange={(e) => setFormData({ ...formData, accessibilityNeeds: e.target.value })}
              placeholder="e.g. Ground floor / Step-free access"
              className="h-11 px-3 bg-surface-sand/50 rounded-xl text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary border border-border-muted/50"
            />
          ) : (
            <p className="text-sm font-medium text-on-surface py-1">
              {formData.accessibilityNeeds || "None specified"}
            </p>
          )}
        </div>

        {/* Room Comfort Preferences Pills */}
        <div className="flex flex-col gap-2 md:col-span-2 pt-2">
          <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
            Room Atmosphere & Quietness Preferences
          </label>

          <div className="flex flex-wrap gap-2 pt-1">
            {isEditing
              ? availableRoomPrefs.map((pref) => {
                  const active = formData.roomPreferences.includes(pref);
                  return (
                    <button
                      key={pref}
                      type="button"
                      onClick={() => toggleRoomPref(pref)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                        active
                          ? "bg-primary text-white shadow-sm"
                          : "bg-surface-sand text-on-surface hover:bg-surface-container"
                      }`}
                    >
                      {active && <span className="material-symbols-outlined text-[14px]">check</span>}
                      <span>{pref}</span>
                    </button>
                  );
                })
              : formData.roomPreferences.map((pref) => (
                  <span
                    key={pref}
                    className="px-3.5 py-1.5 rounded-full bg-surface-sand text-on-surface text-xs font-medium border border-border-muted/40"
                  >
                    {pref}
                  </span>
                ))}
          </div>
        </div>
      </div>
    </div>
  );
}

