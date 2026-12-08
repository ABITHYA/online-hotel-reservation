"use client";

import { useCallback, useEffect, useRef, useState } from "react";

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

  return (
    <section id="my-enquiries" className="mt-6 rounded-3xl border border-border-muted/60 bg-surface-card p-5 shadow-sm sm:p-8">
      <header className="border-b border-border-muted/50 pb-4">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Customer support</p>
        <h2 className="mt-1 font-serif text-xl font-semibold text-on-surface">My enquiries</h2>
        <p className="mt-1 text-sm text-text-secondary">Review your messages and replies from the Staylane team.</p>
      </header>
      <div className="mt-3 flex justify-end"><button type="button" onClick={() => load()} disabled={status === "loading"} className="rounded-lg border border-border-muted px-3 py-2 text-xs font-semibold text-on-surface hover:bg-surface-sand disabled:opacity-50">Refresh enquiries</button></div>
      {status === "loading" && <p role="status" className="mt-4 text-sm text-text-secondary">Loading your enquiries…</p>}
      {status === "error" && <div role="alert" className="mt-4 text-sm text-red-700"><p>{error}</p><button type="button" onClick={load} className="mt-2 font-semibold underline">Try again</button></div>}
      {status === "ready" && error && <p role="status" className="mt-3 text-sm text-amber-800">Your enquiries could not be refreshed. Try again shortly.</p>}
      {status === "ready" && enquiries.length === 0 && <p className="mt-4 text-sm text-text-secondary">No enquiries are linked to your account yet. Sign in before submitting a new enquiry to see it here.</p>}
      {status === "ready" && enquiries.length > 0 && <div className="mt-4 divide-y divide-border-muted/50">{enquiries.map((item) => (
        <details key={item.id} className="py-4 first:pt-1 last:pb-0">
          <summary className="cursor-pointer list-none"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold text-on-surface">{item.subject}</h3><p className="mt-1 text-xs text-text-secondary">Submitted {dateText(item.createdAt)}</p></div><span className="rounded-full bg-surface-sand px-3 py-1 text-xs font-semibold capitalize">{item.status.replaceAll("_", " ")}</span></div></summary>
          <div className="mt-4 rounded-xl bg-surface-sand/50 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">Your message</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-on-surface">{item.message}</p></div>
          <div className="mt-4 space-y-3">{item.responses.length === 0
            ? <p className="text-sm text-text-secondary">The support team has not replied yet.</p>
            : item.responses.map((reply) => <article key={reply.id} className="rounded-xl border border-border-muted/50 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h4 className="text-xs font-semibold uppercase tracking-wide text-primary">Staylane response</h4><time className="text-xs text-text-secondary">{dateText(reply.createdAt)}</time></div><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-on-surface">{reply.message}</p></article>)}</div>
        </details>
      ))}</div>}
    </section>
  );
}
