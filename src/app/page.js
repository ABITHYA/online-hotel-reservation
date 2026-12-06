import Link from "next/link";
import HeroSearch from "@/components/home/HeroSearch";
import Footer from "@/components/layout/Footer";

const destinations = [
  { name: "Goa", country: "India", note: "Coastal villages and unhurried days", image: "photo-1512343879784-a960bf40e7f2" },
  { name: "Manali", country: "India", note: "Mountain air and Himalayan views", image: "photo-1626621341517-bbf3d9990a23" },
  { name: "Jaipur", country: "India", note: "Palace architecture and layered history", image: "photo-1599661046827-dacff0c0f09a" },
];

export default function Home() {
  return <div className="flex w-full flex-col">
    <section className="relative isolate flex min-h-[600px] items-center bg-[#14251f] md:min-h-[610px]">
      <img src="https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=2200&q=85" alt="Luxury resort pool surrounded by tropical greenery" fetchPriority="high" className="absolute inset-0 -z-20 h-full w-full object-cover object-center" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#14251f]/85 via-[#14251f]/55 to-[#14251f]/15" />
      <div className="mx-auto w-full max-w-7xl px-5 pb-24 pt-16 md:px-8 md:pb-28">
        <div className="max-w-[680px] text-white">
          <p className="mb-5 text-xs font-semibold uppercase tracking-[.2em] text-white/85">A more considered way to travel</p>
          <h1 className="font-serif text-[42px] font-medium leading-[1.06] tracking-[-.025em] sm:text-5xl md:text-[64px]">Discover<br className="hidden sm:block" /> Extraordinary Stays</h1>
          <p className="mt-5 max-w-xl font-serif text-lg italic leading-7 text-white/90 md:text-xl">Curated luxury hotels for the discerning traveler.</p>
        </div>
        <div className="mt-10"><HeroSearch /></div>
        <p className="mt-4 flex items-center gap-2 text-xs text-white/85"><span className="material-symbols-outlined text-[17px]">verified_user</span>Availability and final pricing are confirmed before you book.</p>
      </div>
    </section>

    <section className="mx-auto w-full max-w-7xl px-5 py-16 md:px-8 md:py-20">
      <div className="mb-8 flex items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[.16em] text-primary">Find your somewhere</p><h2 className="mt-2 font-serif text-3xl font-medium text-on-surface md:text-4xl">Featured Destinations</h2><p className="mt-2 font-serif text-base italic text-text-secondary">Explore handpicked destinations with exceptional stays.</p></div><Link href="/hotels" className="hidden text-sm font-semibold text-primary hover:underline sm:inline">Explore all stays <span aria-hidden="true">→</span></Link></div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{destinations.map((destination) => <Link key={destination.name} href={`/hotels?destination=${encodeURIComponent(destination.name)}`} aria-label={`Find hotels in ${destination.name}`} className="group overflow-hidden rounded-2xl border border-border-muted bg-white">
        <div className="relative aspect-[4/3] overflow-hidden bg-surface-sand"><img src={`https://images.unsplash.com/${destination.image}?auto=format&fit=crop&w=1000&q=80`} alt={`${destination.name}, ${destination.country}`} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.025]" /></div>
        <div className="p-5"><p className="text-xs font-medium uppercase tracking-[.1em] text-text-secondary">{destination.country}</p><h3 className="mt-1 font-serif text-2xl font-medium text-on-surface">{destination.name}</h3><p className="mt-2 text-sm text-text-secondary">{destination.note}</p><span className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary">Explore the destination <span aria-hidden="true">→</span></span></div>
      </Link>)}</div>
      <Link href="/hotels" className="mt-6 inline-flex min-h-11 items-center text-sm font-semibold text-primary sm:hidden">Explore all stays <span className="ml-2" aria-hidden="true">→</span></Link>
    </section>

    <section id="story" className="border-y border-border-muted bg-[#f0ede5]">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 md:grid-cols-2 md:px-8 md:py-20">
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl"><img src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85" alt="Quiet hotel courtyard framed by greenery" loading="lazy" className="h-full w-full object-cover" /></div>
        <div className="max-w-xl"><p className="text-xs font-semibold uppercase tracking-[.16em] text-primary">The Staylane approach</p><h2 className="mt-3 font-serif text-3xl font-medium leading-tight text-on-surface md:text-4xl">A stay should feel like part of the story.</h2><p className="mt-5 text-base leading-7 text-text-secondary">We make it easier to discover a place, understand the details, and choose with confidence. Compare the room, rate, and cancellation terms before moving ahead.</p><Link href="/hotels" className="mt-7 inline-flex min-h-12 items-center rounded-full bg-primary px-6 text-sm font-semibold text-white hover:bg-primary-hover">Explore stays</Link></div>
      </div>
    </section>
    <section className="mx-auto grid w-full max-w-7xl gap-4 px-5 py-14 sm:grid-cols-3 md:px-8 md:py-16">
      {[ ["travel_explore", "Find a place that fits", "Search verified live inventory for your destination and dates."], ["receipt_long", "Understand the rate", "Review available room details, payment terms, and cancellation policies."], ["support_agent", "Know what happens next", "See booking and payment status as the booking flow confirms it." ] ].map(([icon, title, body]) => <article key={title} className="rounded-2xl border border-border-muted bg-white p-6"><span className="material-symbols-outlined text-[26px] text-primary">{icon}</span><h2 className="mt-4 font-serif text-xl font-medium text-on-surface">{title}</h2><p className="mt-2 text-sm leading-6 text-text-secondary">{body}</p></article>)}
    </section>
    <Footer />
  </div>;
}
