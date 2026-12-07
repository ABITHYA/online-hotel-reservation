"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useUser } from "@/context/UserContext";

function displayDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return "Date unavailable";
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date);
}

function displayAmount(amount, currency) {
  if (!Number.isFinite(Number(amount)) || typeof currency !== "string" || !/^[A-Z]{3}$/.test(currency)) return "Amount unavailable";
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(Number(amount));
  } catch {
    return `${currency} ${Number(amount).toFixed(2)}`;
  }
}

const STATUS_TEXT = {
  confirmed: "Confirmed",
  pending_payment: "Awaiting payment",
  payment_verified: "Confirming with hotel",
  confirming: "Confirming with hotel",
  needs_review: "Under review",
  failed: "Not completed",
  cancelled: "Cancelled",
  refunded: "Refunded",
  expired: "Expired",
};

function statusText(value) {
  return STATUS_TEXT[value] || (typeof value === "string" ? value.replaceAll("_", " ") : "Unknown");
}

function statusClass(value) {
  if (value === "confirmed") return "bg-badge-green-subtle text-secondary";
  if (["needs_review", "failed", "cancelled", "expired"].includes(value)) return "bg-red-50 text-red-800";
  return "bg-badge-amber-subtle text-amber-900";
}

const today = () => new Date().toISOString().slice(0, 10);

function BookingItem({ booking }) {
  return (
    <li className="rounded-2xl border border-border-muted p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-serif text-lg font-semibold text-on-surface">{booking.hotelName || "Hotel details unavailable"}</h3>
          {booking.roomName && <p className="mt-1 text-sm text-text-secondary">{booking.roomName}</p>}
        </div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(booking.bookingStatus)}`}>{statusText(booking.bookingStatus)}</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-text-secondary">
        <span>{displayDate(booking.checkIn)} – {displayDate(booking.checkOut)}</span>
        {booking.guestSummary && <span>{booking.guestSummary}</span>}
        {booking.rooms > 0 && <span>{booking.rooms} {booking.rooms === 1 ? "room" : "rooms"}</span>}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border-muted pt-3">
        <p className="text-sm">
          <span className="text-text-secondary">{booking.paymentStatus === "paid" ? "Paid " : "Amount "}</span>
          <span className="font-semibold text-on-surface">{displayAmount(booking.amount, booking.currency)}</span>
        </p>
        <Link
          href={`/booking-confirmation?reference=${encodeURIComponent(booking.reference)}`}
          className="text-sm font-semibold text-primary hover:underline"
        >
          View details
        </Link>
      </div>
      <p className="mt-2 break-all text-xs text-text-secondary">Ref: {booking.reference}</p>
    </li>
  );
}

function BookingHistory() {
  const [state, setState] = useState({ status: "loading", bookings: [], error: "" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/bookings", { credentials: "same-origin", cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const payload = await response.json().catch(() => null);
        if (!response.ok || payload?.success !== true) {
          throw new Error(payload?.error?.message || "We couldn't load your bookings.");
        }
        setState({ status: "ready", bookings: payload.data?.bookings || [], error: "" });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setState({ status: "error", bookings: [], error: error.message });
      });
    return () => controller.abort();
  }, [attempt]);

  const retry = () => {
    setState({ status: "loading", bookings: [], error: "" });
    setAttempt((count) => count + 1);
  };

  // Upcoming = check-out still ahead and not abandoned; everything else is past.
  const now = today();
  const closed = new Set(["failed", "cancelled", "refunded", "expired"]);
  const upcoming = state.bookings.filter((b) => b.checkOut >= now && !closed.has(b.bookingStatus) && b.bookingStatus !== "pending_payment");
  const unpaid = state.bookings.filter((b) => b.bookingStatus === "pending_payment");
  const past = state.bookings.filter((b) => !upcoming.includes(b) && !unpaid.includes(b));

  return (
    <section id="bookings" aria-labelledby="bookings-heading" className="scroll-mt-24 rounded-2xl border border-border-muted bg-white p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="bookings-heading" className="font-serif text-2xl">Booking history</h2>
        {state.status === "ready" && state.bookings.length > 0 && (
          <span className="text-sm text-text-secondary">{state.bookings.length} {state.bookings.length === 1 ? "booking" : "bookings"}</span>
        )}
      </div>

      {state.status === "loading" && <p role="status" className="mt-4 text-sm text-text-secondary">Loading your bookings…</p>}

      {state.status === "error" && (
        <div role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-800">
          <p>{state.error}</p>
          <button type="button" onClick={retry} className="mt-2 font-semibold underline">Try again</button>
        </div>
      )}

      {state.status === "ready" && state.bookings.length === 0 && (
        <div className="mt-4 rounded-xl bg-surface-sand p-5">
          <p className="font-medium text-on-surface">No bookings yet</p>
          <p className="mt-1 text-sm text-text-secondary">When you book a stay, it will appear here.</p>
          <Link href="/hotels" className="mt-3 inline-block text-sm font-semibold text-primary hover:underline">Find a stay</Link>
        </div>
      )}

      {[["Upcoming stays", upcoming], ["Awaiting payment", unpaid], ["Past and cancelled", past]].map(([title, list]) =>
        list.length > 0 && (
          <div key={title} className="mt-6">
            <h3 className="text-xs font-semibold uppercase tracking-[.14em] text-text-secondary">{title}</h3>
            <ul className="mt-3 space-y-3">
              {list.map((booking) => <BookingItem key={booking.id} booking={booking} />)}
            </ul>
          </div>
        )
      )}
    </section>
  );
}

function PersonalDetails({ profile, reloadProfile }) {
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const startEditing = () => {
    setFullName(profile.fullName || "");
    setPhone(profile.phone || "");
    setMessage({ type: "", text: "" });
    setEditing(true);
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage({ type: "", text: "" });
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ full_name: fullName, phone }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || payload?.success !== true) {
        throw new Error(payload?.error?.message || "Could not save your details.");
      }
      await reloadProfile();
      setEditing(false);
      setMessage({ type: "success", text: "Your details were saved." });
    } catch (error) {
      setMessage({ type: "error", text: error.message || "Could not save your details." });
    } finally {
      setSaving(false);
    }
  };

  const input = "mt-1 block w-full rounded-xl border border-border-muted bg-white px-3 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

  return (
    <section id="details" aria-labelledby="details-heading" className="scroll-mt-24 rounded-2xl border border-border-muted bg-white p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="details-heading" className="font-serif text-2xl">Personal details</h2>
        {!editing && <button type="button" onClick={startEditing} className="text-sm font-semibold text-primary hover:underline">Edit</button>}
      </div>

      {editing ? (
        <form onSubmit={save} className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
            Full name
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} required minLength={2} maxLength={100} autoComplete="name" className={input} />
          </label>
          <label className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
            Phone
            <input value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} inputMode="tel" autoComplete="tel" className={input} />
          </label>
          <div className="flex gap-3 sm:col-span-2">
            <button type="submit" disabled={saving} className="min-h-11 rounded-full bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60">{saving ? "Saving…" : "Save"}</button>
            <button type="button" onClick={() => setEditing(false)} disabled={saving} className="min-h-11 rounded-full border border-border-muted px-5 text-sm font-semibold text-on-surface">Cancel</button>
          </div>
        </form>
      ) : (
        <dl className="mt-5 grid gap-5 sm:grid-cols-3">
          <div><dt className="text-xs font-semibold uppercase tracking-wide text-text-secondary">Name</dt><dd className="mt-1 text-sm text-on-surface">{profile.fullName || "Not provided"}</dd></div>
          <div><dt className="text-xs font-semibold uppercase tracking-wide text-text-secondary">Email</dt><dd className="mt-1 break-all text-sm text-on-surface">{profile.email || "Not available"}</dd></div>
          <div><dt className="text-xs font-semibold uppercase tracking-wide text-text-secondary">Phone</dt><dd className="mt-1 text-sm text-on-surface">{profile.phone || "Not provided"}</dd></div>
        </dl>
      )}

      {message.text && (
        <p role={message.type === "error" ? "alert" : "status"} className={`mt-4 text-sm ${message.type === "error" ? "text-red-700" : "text-secondary"}`}>{message.text}</p>
      )}
    </section>
  );
}

export default function ProfilePage() {
  const { profile, isSyncing, reloadProfile } = useUser();
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const logout = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message || "Could not sign out.");
      await reloadProfile();
      router.push("/");
    } catch (e) {
      setError(e.message || "A network issue interrupted sign-out.");
    } finally {
      setBusy(false);
    }
  };

  if (isSyncing) {
    return <main className="mx-auto min-h-[70vh] w-full max-w-5xl px-5 py-12 md:px-8"><p className="text-sm text-text-secondary">Loading your account…</p></main>;
  }

  if (!profile) {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-5xl flex-col items-start justify-center px-5 py-12 md:px-8">
        <p className="text-xs font-semibold uppercase tracking-[.14em] text-primary">Your Staylane account</p>
        <h1 className="mt-2 font-serif text-4xl">Sign in to continue</h1>
        <p className="mt-3 max-w-lg text-sm leading-6 text-text-secondary">Your profile and booking history are available after you sign in.</p>
        <div className="mt-6 flex gap-3">
          <Link href="/login?next=%2Fprofile" className="inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-white">Sign in</Link>
          <Link href="/auth/signup" className="inline-flex min-h-11 items-center rounded-full border border-border-muted px-5 text-sm font-semibold">Create account</Link>
        </div>
      </main>
    );
  }

  const navLink = "flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-on-surface hover:bg-primary-subtle hover:text-primary";

  return (
    <main className="mx-auto min-h-[70vh] w-full max-w-5xl px-5 py-10 md:px-8">
      <p className="text-xs font-semibold uppercase tracking-[.14em] text-primary">Your account</p>
      <h1 className="mt-2 font-serif text-4xl">{profile.firstName ? `Welcome, ${profile.firstName}` : "Profile"}</h1>
      <div className="mt-8 grid gap-5 md:grid-cols-[240px_1fr]">
        <nav aria-label="Account navigation" className="h-fit rounded-2xl border border-border-muted bg-white p-3 md:sticky md:top-24">
          <a href="#details" className={navLink}>Personal details</a>
          <a href="#bookings" className={navLink}>Booking history</a>
          <Link href="/wishlist" className={navLink}>Saved stays</Link>
          <Link href="/dashboard" className={navLink}>Dashboard</Link>
          <div className="mt-2 border-t border-border-muted pt-3">
            {error && <p role="alert" className="mb-2 px-3 text-sm text-red-700">{error}</p>}
            <button type="button" onClick={logout} disabled={busy} className="flex min-h-11 w-full items-center rounded-xl px-3 text-sm font-semibold text-on-surface hover:bg-surface-sand disabled:opacity-60">{busy ? "Signing out…" : "Sign out"}</button>
          </div>
        </nav>
        <div className="min-w-0 space-y-5">
          <PersonalDetails profile={profile} reloadProfile={reloadProfile} />
          <BookingHistory />
        </div>
      </div>
    </main>
  );
}
