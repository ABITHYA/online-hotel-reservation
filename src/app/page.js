"use client";

import { Suspense, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import HeroSearch from "@/components/home/HeroSearch";
import Footer from "@/components/layout/Footer";
import { INDIAN_DESTINATION_GROUPS } from "@/lib/data/destinations";
import { useUser } from "@/context/UserContext";

export default function Home() {
  const router = useRouter();
  const destinationRequestId = useRef(0);
  const { profile } = useUser();
  return <div className="flex w-full flex-col">
    {profile?.firstName && <section className="border-b border-border-muted/50 bg-surface-sand/80 px-4 py-3 md:px-8"><div className="mx-auto flex max-w-7xl items-center justify-between gap-3 text-xs"><p className="text-on-surface">Welcome back, <strong>{profile.firstName} {profile.lastName}</strong></p><Link href="/profile" className="font-semibold text-primary hover:underline">Manage your account</Link></div></section>}

    <section className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 pb-10 pt-8 md:px-8 md:pt-12">
      <div className="flex flex-wrap items-center gap-2"><span className="inline-flex items-center gap-2 rounded-full bg-badge-green-subtle px-3 py-1 text-xs font-semibold text-secondary"><span className="h-1.5 w-1.5 rounded-full bg-secondary"/>Indian stays, searched live</span><span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">Staylane</span></div>
      <div className="max-w-3xl"><h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-on-surface sm:text-4xl md:text-6xl">Find your next stay across India.</h1><p className="mt-4 max-w-2xl text-base leading-relaxed text-text-secondary sm:text-lg">Search hotels, resorts, heritage properties, and more. Choose dates to compare live availability and room prices.</p></div>
      <Suspense fallback={<div className="min-h-28 rounded-2xl bg-surface-card" aria-label="Loading search form" />}><HeroSearch /></Suspense>
    </section>

    <section className="border-y border-border-muted/50 bg-surface-sand/40 py-10 md:py-14" aria-labelledby="indian-destinations-heading">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 md:px-8">
        <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Explore by destination</p><h2 id="indian-destinations-heading" className="mt-2 font-serif text-2xl font-semibold text-on-surface md:text-3xl">Indian stays for different kinds of trips</h2><p className="mt-2 max-w-2xl text-sm text-text-secondary">Choose a destination to look it up with LiteAPI and open current hotel availability.</p></div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{INDIAN_DESTINATION_GROUPS.map((group) => <article key={group.title} className="rounded-2xl border border-border-muted/50 bg-surface-card p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-border-muted hover:shadow-md"><div className="flex items-start gap-3"><span aria-hidden="true" className="material-symbols-outlined rounded-xl bg-primary-subtle p-2 text-primary">{group.icon}</span><div><h3 className="font-serif text-lg font-semibold text-on-surface">{group.title}</h3><p className="mt-1 text-xs text-text-secondary">{group.intro}</p></div></div><div className="mt-5 flex flex-wrap gap-2">{group.destinations.map((destination) => <Link key={destination} href={`/?destination=${encodeURIComponent(destination)}#hotel-search`} onClick={(event) => { event.preventDefault(); destinationRequestId.current += 1; const request = `${Date.now()}-${destinationRequestId.current}`; router.push(`/?destination=${encodeURIComponent(destination)}&destinationRequest=${encodeURIComponent(request)}#hotel-search`); }} className="inline-flex items-center gap-1.5 rounded-full border border-border-muted bg-white px-3 py-2 text-xs font-semibold text-on-surface transition-colors hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">{destination}<span className="rounded-full bg-surface-sand px-1.5 py-0.5 text-[10px] text-text-secondary">Search live</span></Link>)}</div></article>)}</div>
      </div>
    </section>

    <section className="mx-auto grid w-full max-w-7xl gap-4 px-4 py-10 md:grid-cols-3 md:px-8 md:py-14" aria-label="How hotel search works">
      {[{ icon: "travel_explore", title: "Choose a place", text: "Search a city or tap a destination above, then confirm the supplier place suggestion." }, { icon: "hotel", title: "Compare available stays", text: "See supplier returned hotels, room options, photos, ratings, and live rates for your dates." }, { icon: "verified", title: "Review before booking", text: "Check room terms and confirm the current price during the reservation flow." }].map((item) => <article key={item.title} className="rounded-2xl border border-border-muted/50 bg-surface-card p-5"><span aria-hidden="true" className="material-symbols-outlined text-2xl text-primary">{item.icon}</span><h2 className="mt-3 font-serif text-lg font-semibold">{item.title}</h2><p className="mt-2 text-sm leading-relaxed text-text-secondary">{item.text}</p></article>)}
    </section>

    <Footer/>
  </div>;
}
