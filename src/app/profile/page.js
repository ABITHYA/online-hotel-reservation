"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import BookingsTab from "@/components/profile/BookingsTab";
import MyEnquiriesSection from "@/components/profile/MyEnquiriesSection";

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

  const fetchProfileData = useCallback(() =>
    Promise.all([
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

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-7 sm:px-6 md:py-10">
      <header className="mb-7 overflow-hidden rounded-3xl border border-border-muted/60 bg-surface-card shadow-sm">
        <div className="flex flex-col gap-5 bg-gradient-to-br from-surface-card via-surface-card to-surface-sand/70 p-5 sm:p-7 md:flex-row md:items-center md:justify-between md:p-8">
          <div className="flex min-w-0 items-center gap-4 sm:gap-5">
            <div aria-hidden="true" className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-primary font-serif text-xl font-semibold text-white shadow-sm sm:h-20 sm:w-20 sm:text-2xl">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Staylane account</p>
              <h1 className="mt-1 truncate font-serif text-2xl font-semibold tracking-tight text-on-surface sm:text-3xl">
                {displayName}
              </h1>
              <p className="mt-1 break-all text-sm text-text-secondary">
                {user?.email || profile?.email || "Profile and contact details"}
              </p>
              {profile?.role && (
                <p className="mt-2 inline-flex rounded-full bg-surface-sand px-2.5 py-1 text-[11px] font-semibold capitalize text-text-secondary">
                  {profile.role} account{joined ? ` · Member since ${joined}` : ""}
                </p>
              )}
            </div>
          </div>

          <nav aria-label="Account navigation" className="flex flex-wrap gap-2 md:justify-end">
            <Link href="/dashboard" className="inline-flex min-h-10 items-center justify-center rounded-xl border border-border-muted bg-white px-4 py-2 text-sm font-semibold text-on-surface transition hover:bg-surface-sand">
              Dashboard
            </Link>
            <a href="#bookings" className="inline-flex min-h-10 items-center justify-center rounded-xl border border-border-muted bg-white px-4 py-2 text-sm font-semibold text-on-surface transition hover:bg-surface-sand">
              Booking history
            </a>
            <a href="#my-enquiries" className="inline-flex min-h-10 items-center justify-center rounded-xl border border-border-muted bg-white px-4 py-2 text-sm font-semibold text-on-surface transition hover:bg-surface-sand">
              My enquiries
            </a>
            <Link href="/wishlist" className="inline-flex min-h-10 items-center justify-center rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-hover">
              Saved stays
            </Link>
            <button type="button" onClick={handleSignOut} disabled={isSigningOut} className="inline-flex min-h-10 items-center justify-center rounded-xl border border-border-muted bg-white px-4 py-2 text-sm font-semibold text-on-surface transition hover:bg-surface-sand disabled:opacity-60">
              {isSigningOut ? "Signing out…" : "Sign out"}
            </button>
          </nav>
        </div>
        <div className="border-t border-border-muted/50 px-5 py-3 sm:px-7 md:px-8">
          <p className="text-sm leading-6 text-text-secondary">
            Update the contact details used for your Staylane account and booking history.
          </p>
        </div>
      </header>

      {status === "loading" && (
        <section className="rounded-3xl border border-border-muted/60 bg-surface-card p-6 shadow-sm" aria-live="polite">
          <p className="text-sm text-text-secondary">Loading your profile…</p>
        </section>
      )}

      {status === "error" && (
        <section className="rounded-3xl border border-border-muted/60 bg-surface-card p-6 shadow-sm" aria-live="polite">
          <p className="text-sm text-red-700">{errorMessage}</p>
          <div className="mt-4 flex flex-wrap gap-4">
            <button
              type="button"
              onClick={() => {
                setStatus("loading");
                setErrorMessage("");
                loadProfile();
              }}
              className="text-sm font-semibold text-primary hover:underline"
            >
              Try again
            </button>
            <Link href="/auth/login" className="text-sm font-semibold text-primary hover:underline">
              Sign in
            </Link>
          </div>
        </section>
      )}

      {status === "empty" && (
        <section className="rounded-3xl border border-border-muted/60 bg-surface-card p-6 shadow-sm" aria-live="polite">
          <h2 className="font-serif text-xl font-semibold text-on-surface">Profile unavailable</h2>
          <p className="mt-2 text-sm leading-6 text-text-secondary">
            Your account is signed in, but its profile record could not be found. Please try again later or contact support.
          </p>
        </section>
      )}

      {status === "ready" && profile && (
        <form onSubmit={handleSubmit} className="rounded-3xl border border-border-muted/60 bg-surface-card p-5 shadow-sm sm:p-8">
          <div className="mb-6 border-b border-border-muted/50 pb-5">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Account details</p>
            <h2 className="mt-1 font-serif text-xl font-semibold text-on-surface">Your profile</h2>
            <p className="mt-1 text-sm text-text-secondary">Email and account role are managed by your account. Update the name and phone number supported by your profile.</p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <label className="flex flex-col gap-2 text-xs font-semibold text-text-secondary sm:col-span-2">
              Email address <span className="text-[11px] font-normal">Read only</span>
              <input
                type="email"
                value={user?.email ?? profile.email ?? ""}
                readOnly
                className="h-12 rounded-xl border border-border-muted/50 bg-surface-sand/50 px-4 text-sm font-medium text-on-surface outline-none"
              />
            </label>

            <label className="flex flex-col gap-2 text-xs font-semibold text-text-secondary sm:col-span-2">
              Full name
              <input
                type="text"
                name="full_name"
                autoComplete="name"
                maxLength={100}
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                required
                className="h-12 rounded-xl border border-border-muted/50 bg-surface-sand/50 px-4 text-sm font-medium text-on-surface outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </label>

            <label className="flex flex-col gap-2 text-xs font-semibold text-text-secondary">
              Phone number
              <input
                type="tel"
                name="phone"
                autoComplete="tel"
                maxLength={20}
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="Add a phone number"
                className="h-12 rounded-xl border border-border-muted/50 bg-surface-sand/50 px-4 text-sm font-medium text-on-surface outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </label>

            <label className="flex flex-col gap-2 text-xs font-semibold text-text-secondary">
              Account role <span className="text-[11px] font-normal">Read only</span>
              <input
                type="text"
                value={profile.role ?? ""}
                readOnly
                className="h-12 rounded-xl border border-border-muted/50 bg-surface-sand/50 px-4 text-sm font-medium capitalize text-on-surface outline-none"
              />
            </label>
            <label className="flex items-start gap-3 rounded-xl border border-border-muted/50 bg-surface-sand/30 p-4 text-sm sm:col-span-2">
              <input
                type="checkbox"
                checked={whatsappNotificationsEnabled}
                onChange={(event) => setWhatsappNotificationsEnabled(event.target.checked === true)}
                className="mt-0.5 accent-primary"
              />
              <span>
                <span className="block font-semibold text-on-surface">Allow WhatsApp booking coordination</span>
                <span className="mt-1 block text-xs font-normal leading-5 text-text-secondary">This consent preference is saved to your profile. WhatsApp messages are not currently sent.</span>
              </span>
            </label>
          </div>

          <div className="mt-6 flex flex-col gap-3 border-t border-border-muted/50 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div aria-live="polite" className="min-h-5 text-sm">
              {errorMessage && <p className="text-red-700">{errorMessage}</p>}
              {successMessage && <p className="text-secondary">{successMessage}</p>}
            </div>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      )}

      <BookingsTab />
      {status === "ready" && profile && <MyEnquiriesSection />}
    </main>
  );
}
