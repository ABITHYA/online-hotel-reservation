import Link from "next/link";

export default function Footer() {
  return <footer className="mt-0 border-t border-border-muted bg-[#06251f] text-white">
    <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:grid-cols-2 lg:grid-cols-4 md:px-8">
      <div><Link href="/" className="font-serif text-2xl">Staylane</Link><p className="mt-3 max-w-xs text-sm leading-6 text-white/70">Thoughtful stays and clear booking details for your next trip.</p></div>
      <div><h2 className="text-xs font-semibold uppercase tracking-widest text-[#e4c878]">Explore</h2><ul className="mt-4 space-y-3 text-sm text-white/80"><li><Link href="/#destinations" className="hover:text-white">Destinations</Link></li><li><Link href="/#collections" className="hover:text-white">Collections</Link></li><li><Link href="/hotels" className="hover:text-white">Search hotels</Link></li><li><Link href="/dashboard" className="hover:text-white">My bookings</Link></li><li><Link href="/profile" className="hover:text-white">Profile</Link></li></ul></div>
      <div><h2 className="text-xs font-semibold uppercase tracking-widest text-[#e4c878]">Customer support</h2><address className="mt-4 space-y-2 text-sm not-italic leading-6 text-white/80"><p><a className="hover:text-white" href="mailto:support@staylane.com">support@staylane.com</a></p><p><a className="hover:text-white" href="tel:+919876543210">+91 98765 43210</a></p><p>Staylane Customer Support, India</p><p>Monday–Saturday, 9:00 AM–6:00 PM IST</p></address></div>
      <div><h2 className="text-xs font-semibold uppercase tracking-widest text-[#e4c878]">Before you book</h2><p className="mt-4 text-sm leading-6 text-white/70">Live rates and availability are rechecked before your booking is confirmed.</p><a href="mailto:support@staylane.com?subject=Staylane%20booking%20question" className="mt-4 inline-flex min-h-11 items-center rounded-full border border-white/40 px-4 text-sm hover:bg-white/10">Contact support</a></div>
    </div>
    <div className="border-t border-white/10"><div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-5 text-xs text-white/60 sm:flex-row sm:justify-between md:px-8"><span>© {new Date().getFullYear()} Staylane</span><span>Prices and availability are confirmed during booking.</span></div></div>
  </footer>;
}
