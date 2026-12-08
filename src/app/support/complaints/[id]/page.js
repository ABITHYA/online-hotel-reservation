"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

async function request(id, options) {
  const response = await fetch(`/api/support/complaints/${encodeURIComponent(id)}`, { credentials: "same-origin", cache: "no-store", ...options });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success !== true) throw new Error(payload?.error?.message || "Could not load support request.");
  return payload.data.complaint;
}

export default function CustomerComplaintDetailPage() {
  const { id } = useParams();
  const [complaint, setComplaint] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => { try { setComplaint(await request(id)); } catch (cause) { setError(cause.message); } }, [id]);
  useEffect(() => {
    let active = true;
    request(id).then((data) => { if (active) setComplaint(data); }).catch((cause) => { if (active) setError(cause.message); });
    return () => { active = false; };
  }, [id]);
  async function reply(event) {
    event.preventDefault(); setBusy(true); setError("");
    try { const data = await request(id, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body: message }) }); setComplaint(data); setMessage(""); }
    catch (cause) { setError(cause.message); } finally { setBusy(false); }
  }
  return <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 md:py-12"><Link href="/support" className="text-sm font-semibold text-primary hover:underline">← Help and refunds</Link>{error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-red-800">{error}</p>}{!complaint && !error && <p role="status" className="mt-5">Loading request…</p>}{complaint && <><header className="mt-5"><p className="text-xs font-semibold uppercase tracking-widest text-primary">Support request · {complaint.status.replaceAll("_", " ")}</p><h1 className="mt-2 font-serif text-3xl font-semibold">{complaint.subject}</h1><p className="mt-2 text-sm text-text-secondary">{complaint.category} · {complaint.priority} · {complaint.bookingReference || "No linked booking"}</p></header><section className="mt-5 rounded-2xl border border-border-muted bg-surface-card p-5"><p className="whitespace-pre-wrap text-sm leading-6">{complaint.description}</p>{complaint.booking && <p className="mt-4 border-t pt-3 text-sm text-text-secondary">{complaint.booking.hotelName} · {complaint.booking.checkIn || "—"} – {complaint.booking.checkOut || "—"} · Booking {complaint.booking.status}</p>}</section><section className="mt-6 space-y-3"><h2 className="font-serif text-xl font-semibold">Conversation and updates</h2>{complaint.events.map((event, index) => <p key={`event-${index}`} className="text-xs text-text-secondary">{event.toStatus ? `Status changed to ${event.toStatus.replaceAll("_", " ")}` : "Request update"} · {new Date(event.createdAt).toLocaleString("en-IN")}</p>)}{complaint.messages.map((item) => <article key={item.id} className="rounded-xl border border-border-muted bg-surface-card p-4"><p className="text-xs font-semibold">{item.authorName} · {item.authorRole === "admin" ? "Staylane Support" : "You"}</p><p className="mt-2 whitespace-pre-wrap text-sm">{item.body}</p><p className="mt-2 text-xs text-text-secondary">{new Date(item.createdAt).toLocaleString("en-IN")}</p></article>)}</section>{["open", "in_progress"].includes(complaint.status) && <form onSubmit={reply} className="mt-5 space-y-3 rounded-2xl border border-border-muted bg-surface-card p-5"><label className="block text-sm font-medium">Reply<textarea required minLength={1} maxLength={5000} rows={4} value={message} onChange={(e) => setMessage(e.target.value)} className="mt-1 w-full rounded-xl border border-border-muted bg-white px-3 py-2"/></label><button disabled={busy} className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Sending…" : "Send reply"}</button><button type="button" onClick={load} className="ml-3 rounded-xl border px-4 py-2 text-sm font-semibold">Refresh</button></form>}</>}</main>;
}
