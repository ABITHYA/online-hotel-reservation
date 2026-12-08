"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import BookingsTab from "@/components/profile/BookingsTab";
import MyEnquiriesSection from "@/components/profile/MyEnquiriesSection";
import { useUser } from "@/context/UserContext";
import ProfileCard from "@/components/profile/ProfileCard";

function profileInitials(value) {
  return typeof value === "string"
    ? value.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("")
    : "";
}

function memberSince(value) {
  if (typeof value !== "string") return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric" }).format(date);
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    credentials: "same-origin",
    cache: "no-store",
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("The server returned an unreadable response. Please try again.");
  }

  if (!response.ok || payload?.success !== true) {
    throw new Error(payload?.error?.message || "We could not complete that request.");
  }
  return payload.data;
}

export default function ProfilePage() {
  const router = useRouter();
  const { reloadProfile } = useUser();
  const [status, setStatus] = useState("loading");
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsappNotificationsEnabled, setWhatsappNotificationsEnabled] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSigningOut, setIsSigningOut] = useState(false);

  const fetchProfileData = useCallback(() => Promise.all([
    requestJson("/api/auth/me"),
    requestJson("/api/profile"),
  ]), []);

  useEffect(() => {
    let isCurrent = true;
    fetchProfileData()
      .then(([identity, result]) => {
        if (!isCurrent) return;
        setErrorMessage("");
        setUser(identity.user);
        setProfile(result.profile);
        setFullName(result.profile?.full_name ?? "");
        setPhone(result.profile?.phone ?? "");
        setWhatsappNotificationsEnabled(result.profile?.whatsapp_notifications_enabled === true);
        setStatus(result.profile ? "ready" : "empty");
      })
      .catch((error) => {
        if (!isCurrent) return;
        setErrorMessage(error.message);
        setStatus("error");
      });

    return () => {
      isCurrent = false;
    };
  }, [fetchProfileData]);

  const loadProfile = useCallback(async () => {
    try {
      const [identity, result] = await fetchProfileData();
      setErrorMessage("");
      setUser(identity.user);
      setProfile(result.profile);
      setFullName(result.profile?.full_name ?? "");
      setPhone(result.profile?.phone ?? "");
      setWhatsappNotificationsEnabled(result.profile?.whatsapp_notifications_enabled === true);
      setStatus(result.profile ? "ready" : "empty");
    } catch (error) {
      setErrorMessage(error.message);
      setStatus("error");
    }
  }, [fetchProfileData]);

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSaving(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const result = await requestJson("/api/profile", {
        method: "PATCH",
        body: JSON.stringify({ full_name: fullName, phone, whatsapp_notifications_enabled: whatsappNotificationsEnabled }),
      });
      setProfile(result.profile);
      setFullName(result.profile.full_name ?? "");
      setPhone(result.profile.phone ?? "");
      setWhatsappNotificationsEnabled(result.profile.whatsapp_notifications_enabled === true);
      setSuccessMessage("Your profile was saved.");
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSignOut() {
    setIsSigningOut(true);
    setErrorMessage("");
    try {
      const response = await requestJson("/api/auth/logout", { method: "POST" });
      if (response?.signedOut !== true) throw new Error("Could not sign out. Please try again.");
      // Update the header and the rest of the site to signed out
      await reloadProfile();
      router.replace("/");
      router.refresh();
    } catch (error) {
      setErrorMessage(error.message || "Could not sign out. Please try again.");
    } finally {
      setIsSigningOut(false);
    }
  }

  const displayName = profile?.full_name?.trim() || "Your profile";
  const initials = profileInitials(profile?.full_name) || "S";
  const joined = memberSince(profile?.created_at);
  const email = user?.email || profile?.email || "";

  // Loading, signed out or failed: one calm card instead of the full page.
  if (status !== "ready" || !profile) {
    const signedOut = status === "error" && /sign in/i.test(errorMessage);
    return (
      <main className="mx-auto flex min-h-[60vh] w-full max-w-xl flex-1 items-center px-4 py-12">
        <div className="w-full rounded-3xl border border-border-muted/70 bg-surface-card p-8 text-center shadow-[0_16px_40px_-28px_rgba(37,40,36,0.35)] sm:p-10" aria-live="polite">
          <span className="material-symbols-outlined text-4xl text-tertiary" aria-hidden="true">
            {status === "loading" ? "hourglass_top" : signedOut ? "lock" : status === "empty" ? "person_off" : "error"}
          </span>
          <h1 className="mt-3 font-serif text-2xl font-semibold text-on-surface">
            {status === "loading" ? "Loading your account…" : signedOut ? "Sign in to your account" : status === "empty" ? "Profile unavailable" : "We couldn't load your account"}
          </h1>
          {status !== "loading" && (
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-text-secondary">
              {signedOut
                ? "Your profile, bookings and support enquiries are available after you sign in."
                : status === "empty"
                  ? "You're signed in, but your profile record could not be found. Please try again later or contact support."
                  : errorMessage}
            </p>
          )}
          {status !== "loading" && (
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {signedOut ? (
                <>
                  <Link href="/login?next=%2Fprofile" className="inline-flex min-h-11 items-center rounded-full bg-primary px-6 text-sm font-semibold text-white transition hover:bg-primary-hover">Sign in</Link>
                  <Link href="/auth/signup?next=%2Fprofile" className="inline-flex min-h-11 items-center rounded-full border border-border-muted px-6 text-sm font-semibold text-on-surface transition hover:bg-surface-sand">Create account</Link>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setStatus("loading");
                    setErrorMessage("");
                    loadProfile();
                  }}
                  className="inline-flex min-h-11 items-center rounded-full bg-primary px-6 text-sm font-semibold text-white transition hover:bg-primary-hover"
                >
                  Try again
                </button>
              )}
            </div>
          )}
        </div>
      </main>
    );
  }

  const navItems = [
    { href: "#details", icon: "person", label: "Personal details" },
    { href: "#bookings", icon: "luggage", label: "Bookings" },
    { href: "#my-enquiries", icon: "support_agent", label: "Support enquiries" },
    { href: "/wishlist", icon: "favorite", label: "Saved stays" },
    { href: "/dashboard", icon: "space_dashboard", label: "Dashboard" },
  ];
  const inputClass = "h-12 w-full rounded-xl border border-border-muted bg-white px-4 text-[15px] text-on-surface outline-none transition placeholder:text-text-secondary/60 focus:border-primary focus:ring-4 focus:ring-primary/10";

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-20 pt-8 sm:px-6 md:pt-12">
      {/* Account banner */}
      <header className="relative overflow-hidden rounded-[28px] bg-[#06251f] px-6 py-8 text-white shadow-[0_28px_60px_-34px_rgba(6,37,31,0.75)] sm:px-10 sm:py-10">
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full bg-[#d6b45e]/15 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-white/5 blur-3xl" />
        <div className="relative flex flex-col gap-7 md:flex-row md:items-center md:justify-between">
          <div className="flex min-w-0 items-center gap-5 sm:gap-6">
            <div aria-hidden="true" className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#d6b45e] font-serif text-2xl font-semibold text-[#06251f] ring-2 ring-[#d6b45e]/40 ring-offset-4 ring-offset-[#06251f] sm:h-20 sm:w-20 sm:text-3xl">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#e4c878]">Staylane member</p>
              <h1 className="mt-1.5 truncate font-serif text-3xl font-medium tracking-tight sm:text-4xl">{displayName}</h1>
              {email && <p className="mt-1 truncate text-sm text-white/70">{email}</p>}
            </div>
          </div>
          <dl className="grid shrink-0 grid-cols-2 gap-3 sm:flex">
            {joined && (
              <div className="rounded-2xl border border-white/10 bg-white/5 px-5 py-3">
                <dt className="text-[11px] uppercase tracking-[0.16em] text-white/60">Member since</dt>
                <dd className="mt-1 font-serif text-lg">{joined}</dd>
              </div>
            )}
            <div className="rounded-2xl border border-white/10 bg-white/5 px-5 py-3">
              <dt className="text-[11px] uppercase tracking-[0.16em] text-white/60">Account</dt>
              <dd className="mt-1 font-serif text-lg capitalize">{profile.role || "Customer"}</dd>
            </div>
          </dl>
        </div>
      </header>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[230px_minmax(0,1fr)] lg:items-start">
        {/* Account menu */}
        <aside className="min-w-0 lg:sticky lg:top-28">
          <nav aria-label="Account sections" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:rounded-3xl lg:border lg:border-border-muted/70 lg:bg-surface-card lg:p-3 lg:shadow-[0_16px_40px_-28px_rgba(37,40,36,0.35)]">
            {navItems.map((item) => {
              const className = "group flex shrink-0 items-center gap-3 whitespace-nowrap rounded-full border border-border-muted bg-surface-card px-4 py-2.5 text-sm font-medium text-on-surface transition hover:border-primary/30 hover:bg-primary-subtle hover:text-primary lg:rounded-xl lg:border-transparent lg:bg-transparent lg:px-3";
              const content = (
                <>
                  <span className="material-symbols-outlined text-[20px] text-text-secondary transition group-hover:text-primary" aria-hidden="true">{item.icon}</span>
                  {item.label}
                </>
              );
              return item.href.startsWith("#")
                ? <a key={item.href} href={item.href} className={className}>{content}</a>
                : <Link key={item.href} href={item.href} className={className}>{content}</Link>;
            })}
            <div className="hidden lg:my-2 lg:block lg:border-t lg:border-border-muted/60" />
            <button
              type="button"
              onClick={handleSignOut}
              disabled={isSigningOut}
              className="group flex shrink-0 items-center gap-3 whitespace-nowrap rounded-full border border-border-muted bg-surface-card px-4 py-2.5 text-sm font-medium text-on-surface transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-60 lg:rounded-xl lg:border-transparent lg:bg-transparent lg:px-3"
            >
              <span className="material-symbols-outlined text-[20px] text-text-secondary transition group-hover:text-red-700" aria-hidden="true">logout</span>
              {isSigningOut ? "Signing out…" : "Sign out"}
            </button>
          </nav>
        </aside>

        <div className="min-w-0 space-y-8">
          {/* Personal details */}
          <form onSubmit={handleSubmit}>
            <ProfileCard
              id="details"
              eyebrow="Your account"
              title="Personal details"
              description="Used for your bookings and to contact you about your stays."
              footer={
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div aria-live="polite" className="min-h-5 text-sm">
                    {errorMessage && <p className="text-red-700">{errorMessage}</p>}
                    {successMessage && (
                      <p className="flex items-center gap-1.5 text-secondary">
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">check_circle</span>
                        {successMessage}
                      </p>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-7 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSaving ? "Saving…" : "Save changes"}
                  </button>
                </div>
              }
            >
              <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
                <label className="block">
                  <span className="text-sm font-medium text-on-surface">Full name</span>
                  <input
                    type="text"
                    name="full_name"
                    autoComplete="name"
                    maxLength={100}
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    required
                    className={`mt-2 ${inputClass}`}
                  />
                </label>

                <label className="block">
                  <span className="text-sm font-medium text-on-surface">Phone number</span>
                  <input
                    type="tel"
                    name="phone"
                    autoComplete="tel"
                    maxLength={20}
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="+91 98765 43210"
                    className={`mt-2 ${inputClass}`}
                  />
                </label>

                <div className="sm:col-span-2">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-sm font-medium text-on-surface">Email address</span>
                    <span className="text-xs text-text-secondary">(Read only)</span>
                  </div>
                  <div className="mt-2 flex h-12 items-center gap-3 rounded-xl border border-border-muted/70 bg-surface-sand/60 px-4 text-[15px] text-on-surface">
                    <span className="material-symbols-outlined text-[18px] text-text-secondary" aria-hidden="true">lock</span>
                    <span className="truncate">{email || "Not available"}</span>
                  </div>
                </div>

                <label className="flex cursor-pointer items-center justify-between gap-6 rounded-2xl border border-border-muted/70 bg-surface-sand/40 px-5 py-4 sm:col-span-2">
                  <span>
                    <span className="block text-sm font-medium text-on-surface">WhatsApp booking updates</span>
                    <span className="mt-0.5 block text-xs leading-5 text-text-secondary">Save your consent to be contacted on WhatsApp about your bookings. Messages are not sent yet.</span>
                  </span>
                  <span className="relative inline-flex shrink-0 items-center">
                    <input
                      type="checkbox"
                      checked={whatsappNotificationsEnabled}
                      onChange={(event) => setWhatsappNotificationsEnabled(event.target.checked === true)}
                      className="peer sr-only"
                    />
                    <span aria-hidden="true" className="h-7 w-12 rounded-full bg-border-muted transition peer-checked:bg-primary peer-focus-visible:ring-4 peer-focus-visible:ring-primary/20" />
                    <span aria-hidden="true" className="absolute left-1 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
                  </span>
                </label>
              </div>
            </ProfileCard>
          </form>

          <BookingsTab />
          <MyEnquiriesSection />
        </div>
      </div>
    </main>
  );
}
