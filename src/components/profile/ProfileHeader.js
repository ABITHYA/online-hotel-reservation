"use client";

export default function ProfileHeader({
  profile,
  activeTab,
  onTabChange,
}) {
  const name = typeof profile?.full_name === "string" ? profile.full_name.trim() : "";
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "U";
  const tabs = [
    { id: "details", label: "Profile & Identity", icon: "person" },
    { id: "bookings", label: "Bookings & Trips", icon: "luggage" },
    { id: "security", label: "Security", icon: "lock" },
  ];

  return (
    <div className="bg-surface-card rounded-3xl p-6 md:p-8 shadow-sm border border-border-muted/60 flex flex-col gap-6">
      {/* Identity summary uses only the saved profile name and email. */}
      <div className="flex flex-col md:flex-row md:items-center gap-6">
        <div className="flex items-center gap-5">
          <div aria-hidden="true" className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-surface-sand font-serif text-2xl font-bold text-primary ring-4 ring-surface-sand shadow-sm md:h-24 md:w-24">{initials}</div>

          <div className="flex flex-col gap-1 min-w-0">
            <h1 className="font-serif text-2xl font-semibold tracking-tight text-on-surface md:text-3xl">{name || "Profile"}</h1>
            {profile?.email && <p className="text-xs text-text-secondary">{profile.email}</p>}
          </div>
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
