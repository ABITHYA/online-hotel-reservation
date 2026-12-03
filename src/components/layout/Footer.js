import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-border-muted/60 bg-surface-sand/75 px-4 py-8 md:px-8 md:py-10">
      <div className="mx-auto flex max-w-7xl flex-col gap-7 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-xl">
          <p className="font-serif text-xl font-semibold tracking-tight text-on-surface">Staylane</p>
          <p className="mt-2 text-sm leading-relaxed text-text-secondary">
            Compare available stays and review room details and supplier terms before booking.
          </p>
        </div>
        <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-text-secondary">
          <Link href="/hotels" className="transition-colors hover:text-primary">Browse stays</Link>
          <Link href="/profile" className="transition-colors hover:text-primary">My account</Link>
        </nav>
      </div>
    </footer>
  );
}
