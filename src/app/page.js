import Link from "next/link";
import HeroSearch from "@/components/home/HeroSearch";
import ContactForm from "@/components/home/ContactForm";
import Footer from "@/components/layout/Footer";


const destinations = [
  ["Goa", "Sunlit beaches, Portuguese lanes, and slow coastal mornings.", "photo-1512343879784-a960bf40e7f2"],
  ["Manali", "Pine forests, mountain air, and Himalayan horizons.", "photo-1626621341517-bbf3d9990a23"],
  ["Shimla", "Colonial charm, cedar trails, and cool hill station days.", "photo-1597074866923-dc0589150358"],
  ["Jaipur", "Rose-hued palaces, lively bazaars, and royal heritage.", "photo-1599661046827-dacff0c0f09a"],
  ["Delhi", "A capital of storied monuments, markets, and modern dining.", "photo-1587474260584-136574528ed5"],
  ["Mumbai", "Sea-facing promenades, art deco streets, and big-city energy.", "photo-1570168007204-dfb528c6958f"],
  ["Udaipur", "Lakeside sunsets, historic havelis, and quiet courtyards.", "photo-1595658658481-d53d3f999875"],
  ["Agra", "Mughal landmarks and memorable sunrise views.", "photo-1564507592333-c60657eea523"],
  ["Amritsar", "Warm hospitality, celebrated food, and living traditions.", "photo-1517427677506-ade074eb1432"],
  ["Chandigarh", "Garden city calm, considered architecture, and easy weekends.", "photo-1614687345016-9183348d8f35"],
  ["Srinagar", "Shikara rides, mountain reflections, and gardens in bloom.", "photo-1595815771614-ade9d652a65d"],
  ["Rishikesh", "River views, foothill walks, and a restorative pace.", "photo-1581793745862-99fde7fa73d2"],
];

const collections = [
  ["Luxury Stays", "Discover elevated stays in Udaipur, with live rooms and rates from our hotel partners.", "Udaipur", "photo-1611892440504-42a792e24d32", "diamond"],
  ["Beach Escapes", "Start with Goa and browse the accommodation currently available for your dates.", "Goa", "photo-1519046904884-53103b34b206", "beach_access"],
  ["Mountain Retreats", "Explore live stays in Manali, framed by the Himalayas.", "Manali", "photo-1518005020951-eccb494ad742", "landscape"],
  ["Romantic Getaways", "Find a change of scene in lakeside Udaipur; compare actual hotel options.", "Udaipur", "photo-1519741497674-611481863552", "favorite"],
  ["Family Friendly Hotels", "Browse live hotel options in Jaipur for your family trip.", "Jaipur", "photo-1566073771259-6a8506099945", "family_restroom"],
  ["Budget Friendly Stays", "Compare available stays in Delhi and choose the rate that suits you.", "Delhi", "photo-1566073771259-6a8506099945", "savings"],
  ["Business Hotels", "Search Mumbai inventory and review the room and rate details before booking.", "Mumbai", "photo-1497366754035-f200968a6e72", "business_center"],
  ["Weekend Getaways", "Make a short escape to Rishikesh and see what is available for your dates.", "Rishikesh", "photo-1445019980597-93fa8acb246c", "weekend"],
];

function HotelSearchLink({ destination, children, className }) {
  return <Link href={`/hotels?destination=${encodeURIComponent(destination)}`} className={className}>{children}</Link>;
}


export default function Home() {
  return <div className="flex w-full flex-col">
    <section className="relative isolate flex min-h-[600px] items-center bg-[#14251f] md:min-h-[610px]">
      <img src="https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=2200&q=85" alt="Resort pool surrounded by tropical greenery" fetchPriority="high" className="absolute inset-0 -z-20 h-full w-full object-cover object-center" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#14251f]/85 via-[#14251f]/55 to-[#14251f]/15" />
      <div className="mx-auto w-full max-w-7xl px-5 pb-24 pt-16 md:px-8 md:pb-28">
        <div className="max-w-[680px] text-white"><p className="mb-5 text-xs font-semibold uppercase tracking-[.2em] text-white/85">A more considered way to travel</p><h1 className="font-serif text-[42px] font-medium leading-[1.06] tracking-[-.025em] sm:text-5xl md:text-[64px]">Discover<br className="hidden sm:block" /> Extraordinary Stays</h1><p className="mt-5 max-w-xl font-serif text-lg italic leading-7 text-white/90 md:text-xl">Find a place that makes the journey feel like yours.</p></div>
        <div className="mt-10"><HeroSearch /></div>
        <p className="mt-4 flex items-center gap-2 text-xs text-white/85"><span className="material-symbols-outlined text-[17px]">verified_user</span>Availability and final pricing are confirmed before you book.</p>
      </div>
    </section>

    <section id="destinations" className="scroll-mt-20 mx-auto w-full max-w-7xl px-5 py-16 md:px-8 md:py-20">
      <div className="mb-8 flex items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[.16em] text-primary">Find your somewhere</p><h2 className="mt-2 font-serif text-3xl font-medium text-on-surface md:text-4xl">Explore India</h2><p className="mt-2 font-serif text-base italic text-text-secondary">Choose a destination to search real hotel availability.</p></div><Link href="/hotels" className="hidden text-sm font-semibold text-primary hover:underline sm:inline">Search all stays →</Link></div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{destinations.map(([name, note, image]) => <article key={name} className="group overflow-hidden rounded-2xl border border-border-muted bg-white transition-shadow hover:shadow-lg">
        <div className="relative aspect-[4/3] overflow-hidden bg-surface-sand"><img src={`https://images.unsplash.com/${image}?auto=format&fit=crop&w=1000&q=80`} alt={`${name}, India`} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.035]" /></div>
        <div className="p-5"><p className="text-xs font-medium uppercase tracking-[.1em] text-text-secondary">India</p><h3 className="mt-1 font-serif text-2xl font-medium text-on-surface">{name}</h3><p className="mt-2 min-h-10 text-sm leading-5 text-text-secondary">{note}</p><HotelSearchLink destination={name} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover">Explore Hotels <span aria-hidden="true">→</span></HotelSearchLink></div>
      </article>)}</div>
    </section>

    <section id="collections" className="scroll-mt-20 border-y border-border-muted bg-[#f0ede5]">
      <div className="mx-auto max-w-7xl px-5 py-16 md:px-8 md:py-20"><div className="mb-8"><p className="text-xs font-semibold uppercase tracking-[.16em] text-primary">A stay for every kind of trip</p><h2 className="mt-2 font-serif text-3xl font-medium text-on-surface md:text-4xl">Explore hotel collections</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-text-secondary">Choose a travel theme to start a destination search. Hotel results, prices, and availability come from our live booking search.</p></div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{collections.map(([title, description, destination, image, icon]) => <article key={title} className="overflow-hidden rounded-2xl border border-border-muted bg-white transition-shadow hover:shadow-lg"><div className="relative aspect-[16/10] overflow-hidden"><img src={`https://images.unsplash.com/${image}?auto=format&fit=crop&w=800&q=80`} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"/><span className="material-symbols-outlined absolute left-4 top-4 rounded-full bg-white/90 p-2 text-primary">{icon}</span></div><div className="p-5"><h3 className="font-serif text-xl font-medium text-on-surface">{title}</h3><p className="mt-2 min-h-[4.5rem] text-sm leading-6 text-text-secondary">{description}</p><HotelSearchLink destination={destination} className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline">Explore Collection <span aria-hidden="true">→</span></HotelSearchLink></div></article>)}</div>
      </div>
    </section>

    <section className="border-b border-border-muted bg-white"><div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 md:grid-cols-2 md:px-8 md:py-20"><div className="relative aspect-[4/3] overflow-hidden rounded-2xl"><img src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85" alt="Quiet hotel courtyard framed by greenery" loading="lazy" className="h-full w-full object-cover" /></div><div className="max-w-xl"><p className="text-xs font-semibold uppercase tracking-[.16em] text-primary">The Staylane approach</p><h2 className="mt-3 font-serif text-3xl font-medium leading-tight text-on-surface md:text-4xl">A stay should feel like part of the story.</h2><p className="mt-5 text-base leading-7 text-text-secondary">We make it easier to discover a place, understand the details, and choose with confidence. Compare room options, live rates, and cancellation terms before moving ahead.</p><Link href="/hotels" className="mt-7 inline-flex min-h-12 items-center rounded-full bg-primary px-6 text-sm font-semibold text-white hover:bg-primary-hover">Explore stays</Link></div></div></section>

    <section className="mx-auto grid w-full max-w-7xl gap-4 px-5 py-14 sm:grid-cols-3 md:px-8 md:py-16">{[["travel_explore", "Find a place that fits", "Search live hotel inventory for your destination and dates."], ["receipt_long", "Understand the rate", "Review room details, payment terms, and cancellation policies."], ["support_agent", "Help when you need it", "Reach our support team by email or phone during support hours."]].map(([icon,title,body]) => <article key={title} className="rounded-2xl border border-border-muted bg-white p-6"><span className="material-symbols-outlined text-[26px] text-primary">{icon}</span><h2 className="mt-4 font-serif text-xl font-medium text-on-surface">{title}</h2><p className="mt-2 text-sm leading-6 text-text-secondary">{body}</p></article>)}</section>


      {/* Editorial pathways without suggesting static inventory or rates */}
      <section className="py-8 bg-surface-sand/40 border-y border-border-muted/50">
        <div className="max-w-7xl mx-auto px-4 md:px-8 flex flex-col gap-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <span className="text-xs text-primary uppercase tracking-wider font-semibold">Find your kind of stay</span>
              <h2 className="font-serif text-2xl md:text-3xl font-semibold text-on-surface">Start with the feeling, then explore live availability</h2>
              <p className="text-sm text-text-secondary mt-1">Search results, room options and prices come from current supplier inventory for your dates.</p>
            </div>
            <a href="#stay-search" className="hidden text-xs md:text-sm font-semibold text-primary hover:underline sm:flex items-center gap-1">
              <span>Start a search</span><span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </a>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: "castle", title: "Heritage & character", text: "Look for distinctive architecture and a sense of place in live search results." },
              { icon: "water_lux", title: "A slower escape", text: "Explore available stays for the dates and destination you choose." },
              { icon: "location_city", title: "A city of your own", text: "Compare real properties, room terms and supplier rates before you book." },
            ].map((item) => (
              <a key={item.title} href="#stay-search" className="group flex min-h-48 flex-col justify-between rounded-2xl border border-border-muted/50 bg-surface-card p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                <span className="material-symbols-outlined flex h-11 w-11 items-center justify-center rounded-full bg-primary-subtle text-[23px] text-primary" aria-hidden="true">{item.icon}</span>
                <div className="mt-5">
                  <h3 className="font-serif text-lg font-semibold text-on-surface transition-colors group-hover:text-primary">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-text-secondary">{item.text}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary">Search live stays <span className="material-symbols-outlined text-base" aria-hidden="true">arrow_forward</span></span>
              </a>
            ))}
          </div>
        </div>
      </section>
      {/* The Staylane Standard Strip */}
      <section className="px-4 md:px-8 py-14 max-w-7xl mx-auto w-full flex flex-col gap-8">
        <div className="flex flex-col gap-1 max-w-xl">
          <span className="text-xs text-text-secondary uppercase tracking-wider font-semibold">
            The Staylane Standard
          </span>
          <h2 className="font-serif text-2xl md:text-3xl font-semibold text-on-surface">
            Travel details you can check before booking
          </h2>
          <p className="text-sm text-text-secondary">
            Compare live supplier information, review the selected room terms and complete payment through the secured booking flow.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-surface-sand/80 rounded-2xl p-6 flex flex-col gap-4 border border-border-muted/40">
            <div className="w-12 h-12 rounded-full bg-surface-card flex items-center justify-center text-primary shadow-sm shrink-0">
              <span className="material-symbols-outlined text-[24px]">payments</span>
            </div>
            <div className="flex flex-col gap-1.5">
              <h3 className="font-serif text-lg font-semibold text-on-surface">
                Review the full rate
              </h3>
              <p className="text-xs text-text-secondary leading-relaxed">
                Rate totals, currency and any supplied tax details are shown from the selected offer. Check the cancellation and payment terms before continuing.
              </p>
            </div>
          </div>

          <div className="bg-surface-sand/80 rounded-2xl p-6 flex flex-col gap-4 border border-border-muted/40">
            <div className="w-12 h-12 rounded-full bg-surface-card flex items-center justify-center text-secondary shadow-sm shrink-0">
              <span className="material-symbols-outlined text-[24px]">chair</span>
            </div>
            <div className="flex flex-col gap-1.5">
              <h3 className="font-serif text-lg font-semibold text-on-surface">
                Choose from live inventory
              </h3>
              <p className="text-xs text-text-secondary leading-relaxed">
                Hotel details and availability are loaded from the supplier for your destination and travel dates.
              </p>
            </div>
          </div>

          <div className="bg-surface-sand/80 rounded-2xl p-6 flex flex-col gap-4 border border-border-muted/40">
            <div className="w-12 h-12 rounded-full bg-surface-card flex items-center justify-center text-tertiary shadow-sm shrink-0">
              <span className="material-symbols-outlined text-[24px]">support_agent</span>
            </div>
            <div className="flex flex-col gap-1.5">
              <h3 className="font-serif text-lg font-semibold text-on-surface">
                Protected booking flow
              </h3>
              <p className="text-xs text-text-secondary leading-relaxed">
                Payment is verified by the server before a supplier booking is attempted. Uncertain supplier outcomes are held for review.
              </p>
            </div>
          </div>
        </div>
      </section>

    <section id="contact" className="scroll-mt-20 border-y border-border-muted bg-[#f0ede5]"><div className="mx-auto max-w-7xl px-5 py-16 md:px-8 md:py-20"><div className="mb-8"><p className="text-xs font-semibold uppercase tracking-[.16em] text-primary">We’re here to help</p><h2 className="mt-2 font-serif text-3xl font-medium text-on-surface md:text-4xl">Contact Staylane</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-text-secondary">Questions about finding a stay or managing a booking? Send us a message or reach out directly.</p></div>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(300px,.8fr)]"><ContactForm/><aside className="space-y-6"><div className="rounded-2xl border border-border-muted bg-white p-6"><h3 className="font-serif text-xl font-medium">Customer support</h3><address className="mt-4 space-y-3 text-sm not-italic leading-6 text-text-secondary"><p><span className="block text-xs font-semibold uppercase tracking-wider text-on-surface">Email</span><a className="text-primary hover:underline" href="mailto:support@staylane.com">support@staylane.com</a></p><p><span className="block text-xs font-semibold uppercase tracking-wider text-on-surface">Phone</span><a className="text-primary hover:underline" href="tel:+919876543210">+91 98765 43210</a></p><p><span className="block text-xs font-semibold uppercase tracking-wider text-on-surface">Address</span>Staylane Customer Support, India</p><p><span className="block text-xs font-semibold uppercase tracking-wider text-on-surface">Support hours</span>Monday–Saturday, 9:00 AM–6:00 PM IST</p></address></div>
        <div className="rounded-2xl border border-border-muted bg-white p-6"><h3 className="font-serif text-xl font-medium">Frequently asked questions</h3><div className="mt-4 divide-y divide-border-muted">{[["When is my booking confirmed?", "Your booking is confirmed after the supplier booking and payment steps complete. Check your dashboard for the latest status."], ["Are prices and rooms guaranteed?", "Rates and availability are checked live and can change. The final room terms and price are shown before you complete booking."], ["How can I change or cancel a booking?", "Cancellation terms depend on the selected rate. Review its policy in your booking details, or contact support for help."], ["Where can I see my booking history?", "Sign in and open My Bookings to view your booking history and current statuses."]].map(([question, answer]) => <details key={question} className="group py-4 first:pt-0 last:pb-0"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-on-surface"><span>{question}</span><span className="material-symbols-outlined text-[20px] text-primary transition-transform group-open:rotate-180">expand_more</span></summary><p className="mt-3 text-sm leading-6 text-text-secondary">{answer}</p></details>)}</div></div></aside></div>
    </div></section>
    <Footer />
  </div>;

}
