// Two-panel layout shared by the sign-in, sign-up and password recovery pages:
// a photo panel in the brand green on the left (hidden on small screens) and
// the form on the right.

// Text field style for the forms inside the layout.
export const AUTH_INPUT_CLASS = "mt-2 h-12 w-full rounded-xl border border-border-muted bg-white px-3 text-sm font-normal text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

export default function AuthLayout({ eyebrow, title, text, image, imageAlt = "", children }) {
  return (
    <main className="mx-auto flex min-h-[75vh] w-full max-w-6xl flex-1 items-center px-5 py-12 md:px-8">
      <div className="grid w-full overflow-hidden rounded-3xl border border-border-muted bg-white shadow-sm md:grid-cols-2">
        <div className="relative hidden min-h-[560px] overflow-hidden bg-[#263d33] p-12 text-white md:flex md:flex-col md:justify-end">
          {image && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image} alt={imageAlt} className="absolute inset-0 h-full w-full object-cover" />
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#06251f]/95 via-[#06251f]/50 to-[#06251f]/10" />
            </>
          )}
          <div className="relative">
            <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#e4c878]">{eyebrow}</p>
            <h1 className="mt-4 max-w-sm font-serif text-4xl leading-tight">{title}</h1>
            {text && <p className="mt-4 max-w-sm text-sm leading-6 text-white/85">{text}</p>}
          </div>
        </div>
        <section className="mx-auto w-full max-w-md px-6 py-10 sm:px-10 md:py-14">{children}</section>
      </div>
    </main>
  );
}
