"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import ProfileCard from "@/components/profile/ProfileCard";

function dateText(value) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export default function MyEnquiriesSection() {
  const [status, setStatus] = useState("loading");
  const [enquiries, setEnquiries] = useState([]);
  const [error, setError] = useState("");
  const requestInFlight = useRef(false);
  const hasEnquiries = useRef(false);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (requestInFlight.current) return;
    requestInFlight.current = true;
    if (!silent || !hasEnquiries.current) setStatus("loading");
    setError("");
    try {
      const response = await fetch("/api/enquiries", { credentials: "same-origin", cache: "no-store" });
      const payload = await response.json().catch(() => null);
      if (!response.ok || payload?.success !== true) throw new Error(payload?.error?.message || "Could not load your enquiries.");
      const nextEnquiries = Array.isArray(payload.data?.enquiries) ? payload.data.enquiries : [];
      hasEnquiries.current = nextEnquiries.length > 0;
      setEnquiries(nextEnquiries);
      setStatus("ready");
    } catch (cause) {
      setError(cause.message || "Could not load your enquiries.");
      if (!silent || !hasEnquiries.current) setStatus("error");
    } finally {
      requestInFlight.current = false;
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") load({ silent: true });
    };
    const interval = setInterval(refreshWhenVisible, 30_000);
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [load]);

  const refreshButton = (
    <button
      type="button"
      onClick={() => load()}
      disabled={status === "loading"}
      className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border-muted px-4 text-sm font-semibold text-on-surface transition hover:border-primary hover:text-primary disabled:opacity-50"
    >
      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">refresh</span>
      Refresh
    </button>
  );

  return (
    <ProfileCard
      id="my-enquiries"
      eyebrow="Customer support"
      title="Support enquiries"
      description="Your messages to the Staylane team and their replies."
      action={refreshButton}
    >
      {status === "loading" && (
        <div className="space-y-3" role="status" aria-label="Loading your enquiries">
          {[0, 1].map((n) => <div key={n} className="h-16 animate-pulse rounded-2xl bg-surface-sand/70" />)}
        </div>
      )}
      {status === "error" && (
        <div role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-800">
          <p>{error}</p>
          <button type="button" onClick={() => load()} className="mt-2 font-semibold underline">Try again</button>
        </div>
      )}
      {status === "ready" && error && <p role="status" className="mb-4 rounded-xl bg-badge-amber-subtle px-4 py-3 text-sm text-amber-900">Your enquiries could not be refreshed. Try again shortly.</p>}
      {status === "ready" && enquiries.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border-muted bg-surface-sand/30 px-6 py-10 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-surface-card text-tertiary shadow-sm">
            <span className="material-symbols-outlined text-[26px]" aria-hidden="true">support_agent</span>
          </span>
          <h3 className="font-serif text-lg font-semibold text-on-surface">No enquiries yet</h3>
          <p className="max-w-sm text-sm leading-6 text-text-secondary">Questions about a stay or a booking? Messages you send while signed in will appear here with our replies.</p>
          <Link href="/#contact" className="mt-2 inline-flex min-h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold text-white transition hover:bg-primary-hover">Contact Staylane</Link>
        </div>
      )}
      {status === "ready" && enquiries.length > 0 && (
        <ul className="space-y-3">
          {enquiries.map((item) => (
            <li key={item.id}>
              <details className="group rounded-2xl border border-border-muted/70 bg-white transition open:shadow-[0_12px_28px_-22px_rgba(37,40,36,0.5)]">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-4 p-5 [&::-webkit-details-marker]:hidden">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-on-surface">{item.subject}</h3>
                    <p className="mt-1 text-xs text-text-secondary">
                      Sent {dateText(item.createdAt)}
                      {item.responses.length > 0 && ` · ${item.responses.length} ${item.responses.length === 1 ? "reply" : "replies"}`}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className={`rounded-full px-3 py-1 text-[11px] font-semibold capitalize ${item.status === "resolved" ? "bg-badge-green-subtle text-secondary" : "bg-badge-amber-subtle text-amber-900"}`}>
                      {item.status.replaceAll("_", " ")}
                    </span>
                    <span className="material-symbols-outlined text-[20px] text-text-secondary transition group-open:rotate-180" aria-hidden="true">expand_more</span>
                  </div>
                </summary>
                <div className="space-y-3 border-t border-border-muted/60 p-5">
                  <div className="rounded-xl bg-surface-sand/50 p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-text-secondary">Your message</p>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-on-surface">{item.message}</p>
                  </div>
                  {item.responses.length === 0
                    ? <p className="px-1 text-sm text-text-secondary">The support team hasn&apos;t replied yet.</p>
                    : item.responses.map((reply) => (
                      <article key={reply.id} className="rounded-xl border-l-4 border-primary bg-primary-subtle/50 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">Staylane reply</h4>
                          <time className="text-xs text-text-secondary">{dateText(reply.createdAt)}</time>
                        </div>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-on-surface">{reply.message}</p>
                      </article>
                    ))}
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </ProfileCard>
  );
}
