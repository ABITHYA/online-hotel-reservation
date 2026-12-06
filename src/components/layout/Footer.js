import Link from "next/link";

const groups = [
  { title: "Explore", links: [["Find a stay", "/hotels"], ["Discover", "/"]] },
  { title: "Your account", links: [["Profile", "/profile"], ["Sign up", "/auth/signup"]] },
  { title: "Staylane", links: [["Sign in", "/login"], ["Search stays", "/hotels"]] },
];

export default function Footer() {
  return <footer className="mt-20 border-t border-border-muted bg-white">
    <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:grid-cols-2 md:grid-cols-4 md:px-8">
      <div className="max-w-xs">
        <Link href="/" className="font-serif text-2xl font-medium text-on-surface">Staylane</Link>
        <p className="mt-3 text-sm leading-6 text-text-secondary">Your Stay, Beautifully Planned.</p>
      </div>
      {groups.map((group) => <div key={group.title}>
        <h2 className="text-xs font-semibold uppercase tracking-[.12em] text-on-surface">{group.title}</h2>
        <ul className="mt-4 space-y-3">{group.links.map(([label, href]) => <li key={label}><Link href={href} className="text-sm text-text-secondary hover:text-primary">{label}</Link></li>)}</ul>
      </div>)}
    </div>
    <div className="border-t border-border-muted"><div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-5 text-xs text-text-secondary sm:flex-row sm:justify-between md:px-8"><span>© {new Date().getFullYear()} Staylane</span><span>Prices and availability are confirmed during booking.</span></div></div>
  </footer>;
}
