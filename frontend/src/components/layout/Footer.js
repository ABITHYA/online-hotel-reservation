import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-16 pt-12 pb-8 px-4 md:px-8 bg-surface-sand rounded-t-3xl border-t border-border-muted/60">
      <div className="mx-auto max-w-7xl flex flex-col gap-10">
        {/* Top Preference & Concierge Bar */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center justify-between pb-8 border-b border-border-muted/60">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-text-secondary">language</span>
              <span className="text-sm font-medium text-on-surface">English (India) - Stays across India</span>
            </div>
            <p className="text-xs text-text-secondary">
              Room prices and applicable terms are provided by the supplier for your selected dates.
            </p>
          </div>

          <div className="flex items-center md:justify-end gap-3"><span className="inline-flex px-4 py-2 rounded-xl bg-surface-card border border-border-muted/60 text-sm font-semibold text-on-surface">Prices shown in ₹ INR</span></div>
        </div>

        {/* Concierge Quick Contact & Trust Badges */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Concierge Box */}
          <div className="bg-surface-card rounded-2xl p-5 shadow-sm border border-border-muted/50 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-badge-green-subtle flex items-center justify-center text-secondary">
                  <span className="material-symbols-outlined text-[20px]">chat</span>
                </div>
                <div>
                  <div className="text-sm font-semibold text-on-surface">Manage your stays</div>
                  <div className="text-xs text-secondary font-medium">Booking details in your profile</div>
                </div>
              </div>
              <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] bg-badge-green-subtle text-secondary font-semibold">
                Staylane account
              </span>
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              Review your upcoming and previous stays, traveller information, and account preferences.
            </p>
            <Link
              className="w-full h-10 bg-surface-sand hover:bg-surface-container active:scale-[0.99] text-on-surface text-xs font-semibold rounded-xl flex items-center justify-center gap-2 transition-all"
              href="/profile"
            >
              <span className="material-symbols-outlined text-[16px] text-secondary">person</span>
              <span>Open my profile</span>
            </Link>
          </div>

          {/* Trust Badge 1 */}
          <div className="bg-surface-card/70 rounded-2xl p-5 border border-border-muted/50 flex flex-col justify-between gap-3">
            <div className="flex items-center gap-2 text-secondary">
              <span className="material-symbols-outlined text-[22px]">nest_eco_leaf</span>
              <span className="text-xs font-bold uppercase tracking-wider">Distinctive stays</span>
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              Browse heritage hotels and boutique properties, with location, room, and rate details shown before booking.
            </p>
            <div className="text-[11px] text-secondary font-semibold">Explore available properties</div>
          </div>

          {/* Trust Badge 2 */}
          <div className="bg-surface-card/70 rounded-2xl p-5 border border-border-muted/50 flex flex-col justify-between gap-3">
            <div className="flex items-center gap-2 text-primary">
              <span className="material-symbols-outlined text-[22px]">lock_reset</span>
              <span className="text-xs font-bold uppercase tracking-wider">Clear booking terms</span>
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              Room availability, taxes, and cancellation conditions can vary. Review the selected room terms before you reserve.
            </p>
            <div className="text-[11px] text-primary font-semibold">Terms shown during booking</div>
          </div>
        </div>

        {/* Legal & Manifesto */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 pt-4 border-t border-border-muted/60 text-xs text-text-secondary">
          <div className="flex items-center gap-2">
            <span className="font-serif font-semibold text-on-surface">Staylane Journal & Stays</span>
            <span>· Search stays and review supplier details before booking</span>
          </div>
          <div className="flex items-center gap-6">
            <Link href="/hotels" className="hover:text-primary transition-colors">Browse stays</Link>
            <Link href="/profile" className="hover:text-primary transition-colors">My account</Link>
            <Link href="/auth/signup" className="hover:text-primary transition-colors">Sign in or register</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
