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
              <span className="text-sm font-medium text-on-surface">Curated in English (US) · Mexico & Global Stays</span>
            </div>
            <p className="text-xs text-text-secondary">
              All nightly prices display upfront pricing inclusive of state VAT, municipal lodging taxes, and cleaning fees.
            </p>
          </div>

          <div className="flex items-center md:justify-end gap-3">
            <div className="inline-flex bg-surface-card p-1 rounded-xl shadow-sm border border-border-muted/60">
              <button className="px-3 py-1 rounded text-xs font-semibold bg-primary text-on-primary" type="button">
                USD $
              </button>
              <button className="px-3 py-1 rounded text-xs text-text-secondary hover:text-on-surface" type="button">
                EUR €
              </button>
              <button className="px-3 py-1 rounded text-xs text-text-secondary hover:text-on-surface" type="button">
                MXN $
              </button>
            </div>
          </div>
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
                  <div className="text-sm font-semibold text-on-surface">On-duty Concierge</div>
                  <div className="text-xs text-secondary font-medium">Elena · Active now</div>
                </div>
              </div>
              <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] bg-badge-green-subtle text-secondary font-semibold">
                ~2m response
              </span>
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              Questions about room acoustics, courtyard views, pet policies, or arrival times? Reach our human team.
            </p>
            <a
              className="w-full h-10 bg-surface-sand hover:bg-surface-container active:scale-[0.99] text-on-surface text-xs font-semibold rounded-xl flex items-center justify-center gap-2 transition-all"
              href="https://wa.me/"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="material-symbols-outlined text-[16px] text-secondary">send</span>
              <span>Open WhatsApp Concierge</span>
            </a>
          </div>

          {/* Trust Badge 1 */}
          <div className="bg-surface-card/70 rounded-2xl p-5 border border-border-muted/50 flex flex-col justify-between gap-3">
            <div className="flex items-center gap-2 text-secondary">
              <span className="material-symbols-outlined text-[22px]">nest_eco_leaf</span>
              <span className="text-xs font-bold uppercase tracking-wider">1% Carbon Matched</span>
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              We match every stay booking's estimated carbon footprint with verified regional conservation and rewilding reserves.
            </p>
            <div className="text-[11px] text-secondary font-semibold">Verified Environmental Partner</div>
          </div>

          {/* Trust Badge 2 */}
          <div className="bg-surface-card/70 rounded-2xl p-5 border border-border-muted/50 flex flex-col justify-between gap-3">
            <div className="flex items-center gap-2 text-primary">
              <span className="material-symbols-outlined text-[22px]">lock_reset</span>
              <span className="text-xs font-bold uppercase tracking-wider">48h Free Reschedule</span>
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              Plans change. Move dates with zero penalty fees on all participating Staylane verified boutique properties.
            </p>
            <div className="text-[11px] text-primary font-semibold">Escrow-backed Guarantee</div>
          </div>
        </div>

        {/* Legal & Manifesto */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 pt-4 border-t border-border-muted/60 text-xs text-text-secondary">
          <div className="flex items-center gap-2">
            <span className="font-serif font-semibold text-on-surface">Staylane Journal & Stays</span>
            <span>· Independent lodging registry & curation since 2022</span>
          </div>
          <div className="flex items-center gap-6">
            <Link href="/hotels" className="hover:text-primary transition-colors">Browse Oaxaca</Link>
            <Link href="/hotels/casa-santo-domingo" className="hover:text-primary transition-colors">Casa Santo Domingo</Link>
            <Link href="/checkout" className="hover:text-primary transition-colors">Checkout</Link>
            <a href="#" className="hover:text-primary transition-colors">Privacy</a>
            <a href="#" className="hover:text-primary transition-colors">Terms</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
