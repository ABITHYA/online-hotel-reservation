"use client";

import { useState } from "react";

export default function SecuritySection({ security, onShowToast }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(security?.twoFactorEnabled ?? true);
  const [twoFactorMethod, setTwoFactorMethod] = useState(security?.twoFactorMethod || "SMS");
  const [devices, setDevices] = useState(security?.activeSessions || []);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmationText, setDeleteConfirmationText] = useState("");

  // Password strength calculation
  const getPasswordStrength = (pass) => {
    if (!pass) return { score: 0, label: "None", color: "bg-surface-sand" };
    let score = 0;
    if (pass.length >= 8) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;

    if (score <= 1) return { score: 1, label: "Weak", color: "bg-red-500", text: "text-red-500" };
    if (score === 2) return { score: 2, label: "Fair", color: "bg-amber-500", text: "text-amber-500" };
    if (score >= 3) return { score: 3, label: "Strong", color: "bg-emerald-600", text: "text-emerald-600" };
    return { score: 0, label: "None", color: "bg-surface-sand" };
  };

  const strength = getPasswordStrength(newPassword);

  const handleUpdatePassword = (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      if (onShowToast) onShowToast("New passwords do not match!");
      return;
    }
    if (strength.score < 2) {
      if (onShowToast) onShowToast("Please choose a stronger password (min 8 chars, numbers & symbols).");
      return;
    }

    if (onShowToast) onShowToast("Password updated successfully! Active sessions refreshed.");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  };

  const handleRevokeDevice = (id) => {
    setDevices(devices.filter((d) => d.id !== id));
    if (onShowToast) onShowToast("Device logged out.");
  };

  const handleDeleteAccount = () => {
    if (deleteConfirmationText.toLowerCase() === "delete my account") {
      setShowDeleteModal(false);
      if (onShowToast) onShowToast("Account deletion scheduled. All personal data will be purged.");
    }
  };

  return (
    <>
      <div className="bg-surface-card rounded-3xl p-6 md:p-8 shadow-sm border border-border-muted/60 flex flex-col gap-8">
        <div>
          <h3 className="font-serif text-xl font-semibold text-on-surface">Account Security & Credentials</h3>
          <p className="text-xs text-text-secondary mt-0.5">
            Manage your credentials, multi-factor authentication, and authenticated devices.
          </p>
        </div>

        {/* Change Password Form */}
        <div className="flex flex-col gap-4 pb-6 border-b border-border-muted/50">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[20px]">lock_reset</span>
            <h4 className="font-semibold text-sm text-on-surface">Change Password</h4>
          </div>

          <form onSubmit={handleUpdatePassword} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
                Current Password
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
                className="h-11 px-3 bg-surface-sand/50 rounded-xl text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary border border-border-muted/50"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between items-center">
                <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
                  New Password
                </label>
                {newPassword && (
                  <span className={`text-[10px] font-bold ${strength.text}`}>{strength.label}</span>
                )}
              </div>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 8 chars, 1 number"
                className="h-11 px-3 bg-surface-sand/50 rounded-xl text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary border border-border-muted/50"
              />
              {/* Strength Meter Bar */}
              <div className="h-1.5 w-full bg-surface-sand rounded-full overflow-hidden mt-1 flex gap-1">
                <div
                  className={`h-full flex-1 rounded-full ${
                    strength.score >= 1 ? strength.color : "bg-surface-sand"
                  }`}
                />
                <div
                  className={`h-full flex-1 rounded-full ${
                    strength.score >= 2 ? strength.color : "bg-surface-sand"
                  }`}
                />
                <div
                  className={`h-full flex-1 rounded-full ${
                    strength.score >= 3 ? strength.color : "bg-surface-sand"
                  }`}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="h-11 px-3 bg-surface-sand/50 rounded-xl text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary border border-border-muted/50"
              />
            </div>

            <div className="md:col-span-3 flex justify-end">
              <button
                type="submit"
                disabled={!currentPassword || !newPassword || !confirmPassword}
                className="px-5 py-2.5 bg-primary hover:bg-primary-hover active:scale-[0.98] text-white text-xs font-semibold rounded-xl shadow-sm transition-all disabled:opacity-50 cursor-pointer"
              >
                Update Password
              </button>
            </div>
          </form>
        </div>

        {/* Two-Factor Authentication (2FA) */}
        <div className="flex flex-col gap-4 pb-6 border-b border-border-muted/50">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-badge-green-subtle text-secondary flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]">phonelink_lock</span>
              </div>
              <div>
                <h4 className="font-semibold text-sm text-on-surface">Two-Factor Authentication (2FA)</h4>
                <p className="text-xs text-text-secondary">
                  Adds an extra layer of protection requiring an OTP whenever you sign in from an unknown device.
                </p>
              </div>
            </div>

            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={twoFactorEnabled}
                onChange={() => {
                  setTwoFactorEnabled(!twoFactorEnabled);
                  if (onShowToast) onShowToast(`2FA ${!twoFactorEnabled ? "enabled" : "disabled"}.`);
                }}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-surface-sand peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-secondary"></div>
            </label>
          </div>

          {twoFactorEnabled && (
            <div className="p-4 bg-surface-sand/60 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[18px]">verified</span>
                <span>Active method: SMS to registered Indian mobile (+91 98•• ••• 210)</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => alert("Authenticator App configuration (Google Authenticator / Authy) QR code generated.")}
                  className="font-semibold text-primary hover:underline cursor-pointer"
                >
                  Switch to Authenticator App
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Where You're Logged In (Devices) */}
        <div className="flex flex-col gap-4 pb-6 border-b border-border-muted/50">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-semibold text-sm text-on-surface">Where You&apos;re Logged In</h4>
              <p className="text-xs text-text-secondary mt-0.5">
                Active sessions across your devices. Sign out of any sessions you do not recognize.
              </p>
            </div>

            {devices.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  setDevices(devices.filter((d) => d.isCurrent));
                  if (onShowToast) onShowToast("Signed out of all other sessions.");
                }}
                className="text-xs font-semibold text-primary hover:underline cursor-pointer shrink-0"
              >
                Log out of all other devices
              </button>
            )}
          </div>

          <div className="space-y-3">
            {devices.map((session) => (
              <div
                key={session.id}
                className="p-4 bg-surface-sand/50 rounded-2xl border border-border-muted/40 flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[24px] text-text-secondary">
                    {session.device.includes("Mobile") || session.device.includes("iPhone")
                      ? "smartphone"
                      : "laptop_mac"}
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-on-surface">{session.device}</p>
                      {session.isCurrent && (
                        <span className="bg-badge-green-subtle text-secondary font-bold text-[10px] px-2 py-0.2 rounded-full">
                          Current Device
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-text-secondary mt-0.5">
                      {session.location} · {session.lastActive}
                    </p>
                  </div>
                </div>

                {!session.isCurrent && (
                  <button
                    type="button"
                    onClick={() => handleRevokeDevice(session.id)}
                    className="text-xs font-medium text-red-600 hover:underline cursor-pointer"
                  >
                    Log out
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Delete Account (Buried Danger Zone) */}
        <div className="flex items-center justify-between pt-2">
          <div>
            <h4 className="font-semibold text-sm text-red-600">Delete Account</h4>
            <p className="text-xs text-text-secondary mt-0.5">
              Permanently remove your Staylane profile, points, and saved co-traveler records.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            className="px-4 py-2 border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold rounded-xl transition-colors cursor-pointer shrink-0"
          >
            Delete Account...
          </button>
        </div>
      </div>

      {/* Delete Account Confirmation Dialog */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div
            className="w-full max-w-md bg-surface-card rounded-3xl shadow-2xl p-6 sm:p-8 flex flex-col gap-5 border border-red-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 text-red-600">
              <span className="material-symbols-outlined text-3xl">warning</span>
              <h3 className="font-serif text-xl font-semibold">Delete Staylane Account</h3>
            </div>

            <p className="text-xs text-text-secondary leading-relaxed">
              This action is permanent. You will lose your <strong>12,450 Staylane Points</strong>, your verified trust badge, and historical invoice records.
            </p>

            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-semibold text-text-secondary">
                Type <strong>delete my account</strong> to confirm:
              </label>
              <input
                type="text"
                value={deleteConfirmationText}
                onChange={(e) => setDeleteConfirmationText(e.target.value)}
                placeholder="delete my account"
                className="h-11 px-3 bg-red-50/50 rounded-xl text-sm border border-red-200 outline-none focus:ring-2 focus:ring-red-400"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 text-xs font-semibold text-text-secondary hover:text-on-surface cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={deleteConfirmationText.toLowerCase() !== "delete my account"}
                className="px-5 py-2.5 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs font-semibold rounded-xl shadow-sm transition-all cursor-pointer"
              >
                Permanently Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

