"use client";

export default function ProfileHeader({
  profile,
  activeTab,
  onTabChange,
  completionPercent = 85,
}) {
  const tabs = [
    { id: "details", label: "Profile & Identity", icon: "person" },
    { id: "verification", label: "Identity Verification", icon: "verified_user", badge: profile?.verification?.status === "verified" ? "Verified" : "Action" },
    { id: "bookings", label: "Bookings & Trips", icon: "luggage", badge: "1 Upcoming" },
    { id: "security", label: "Security & 2FA", icon: "lock" },
    { id: "payments", label: "Payment & UPI", icon: "account_balance" },
    { id: "loyalty", label: "Staylane Points", icon: "workspace_premium" },
  ];

  return (
    <div className="bg-surface-card rounded-3xl p-6 md:p-8 shadow-sm border border-border-muted/60 flex flex-col gap-6">
      {/* Top Identity & Loyalty Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          {/* Avatar with Verified Ring */}
          <div className="relative">
            <div className="w-20 h-20 md:w-24 md:h-24 rounded-full overflow-hidden ring-4 ring-surface-sand shadow-sm bg-surface-sand shrink-0">
              <img
                src={profile?.avatarUrl}
                alt={profile?.displayName}
                className="w-full h-full object-cover"
              />
            </div>
            {profile?.verification?.status === "verified" && (
              <span
                className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-secondary text-white flex items-center justify-center ring-2 ring-white shadow-sm"
                title="Verified Staylane Identity"
              >
                <span className="material-symbols-outlined text-[16px]">verified</span>
              </span>
            )}
          </div>

          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-serif text-2xl md:text-3xl font-semibold text-on-surface tracking-tight">
                {profile?.firstName} {profile?.lastName}
              </h1>

              {profile?.verification?.status === "verified" && (
                <span className="inline-flex items-center gap-1 bg-badge-green-subtle text-secondary px-2.5 py-0.5 rounded-full text-xs font-bold">
                  <span className="material-symbols-outlined text-[14px]">shield</span>
                  <span>Verified Identity</span>
                </span>
              )}
            </div>

            <p className="text-xs text-text-secondary flex items-center gap-2">
              <span>{profile?.city}, {profile?.country}</span>
              <span>·</span>
              <span className="text-primary font-semibold">{profile?.loyalty?.tier || "Gold Patron"}</span>
            </p>

            <p className="text-[11px] text-text-secondary mt-0.5">
              Member since Oct 2023 · Contact: {profile?.phoneMasked}
            </p>
          </div>
        </div>

        {/* Profile Completion Card */}
        <div className="bg-surface-sand/60 p-4 rounded-2xl border border-border-muted/40 flex flex-col gap-2 min-w-[260px]">
          <div className="flex justify-between items-center text-xs">
            <span className="font-semibold text-on-surface">Profile Strength</span>
            <span className="font-bold text-primary">{completionPercent}% Complete</span>
          </div>

          <div className="w-full h-2 bg-surface-card rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-500"
              style={{ width: `${completionPercent}%` }}
            />
          </div>

          <p className="text-[10px] text-text-secondary">
            {completionPercent < 100
              ? "Complete verification to unlock instant bookings at luxury Indian palaces."
              : "All identity checks completed. Full access granted."}
          </p>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pt-2 border-t border-border-muted/50 -mb-2">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap flex items-center gap-2 transition-all cursor-pointer ${
                isActive
                  ? "bg-primary text-white shadow-sm font-bold"
                  : "bg-surface-sand/70 hover:bg-surface-sand text-text-secondary hover:text-on-surface"
              }`}
            >
              <span className="material-symbols-outlined text-[17px]">{tab.icon}</span>
              <span>{tab.label}</span>
              {tab.badge && (
                <span
                  className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full leading-tight ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-badge-green-subtle text-secondary"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

