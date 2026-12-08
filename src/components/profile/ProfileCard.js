// One card style for every section of the account page, so headings,
// spacing and edges line up: a header (eyebrow, title, description and an
// optional action on the right), the body, and an optional footer bar.
export default function ProfileCard({ id, eyebrow, title, description, action, footer, children }) {
  const headingId = id ? `${id}-heading` : undefined;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="scroll-mt-28 overflow-hidden rounded-3xl border border-border-muted/70 bg-surface-card shadow-[0_1px_2px_rgba(37,40,36,0.04),0_16px_40px_-28px_rgba(37,40,36,0.35)]"
    >
      <header className="flex flex-col gap-4 border-b border-border-muted/60 px-6 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div className="min-w-0">
          {eyebrow && <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-tertiary">{eyebrow}</p>}
          <h2 id={headingId} className="mt-1.5 font-serif text-2xl font-semibold tracking-tight text-on-surface">{title}</h2>
          {description && <p className="mt-1.5 max-w-xl text-sm leading-6 text-text-secondary">{description}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </header>
      <div className="px-6 py-6 sm:px-8 sm:py-7">{children}</div>
      {footer && <div className="border-t border-border-muted/60 bg-surface-sand/40 px-6 py-4 sm:px-8">{footer}</div>}
    </section>
  );
}
