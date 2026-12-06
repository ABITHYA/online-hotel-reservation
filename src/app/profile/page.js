"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import BookingsTab from "@/components/profile/BookingsTab";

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
  const [status, setStatus] = useState("loading");
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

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
        body: JSON.stringify({ full_name: fullName, phone }),
      });
      setProfile(result.profile);
      setFullName(result.profile.full_name ?? "");
      setPhone(result.profile.phone ?? "");
      setSuccessMessage("Your profile was saved.");
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-8 sm:px-6 md:py-12">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Your account</p>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-on-surface sm:text-4xl">
          Profile
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-text-secondary">
          Keep your contact details up to date for your Staylane account.
        </p>
      </div>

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
            <h2 className="font-serif text-xl font-semibold text-on-surface">Personal details</h2>
            <p className="mt-1 text-sm text-text-secondary">Email and account role are managed by your account.</p>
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
    </main>
  );
}
