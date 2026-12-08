"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import AdminEnquiryConversation from "@/components/admin/AdminEnquiryConversation";

const statuses = [["open", "Open"], ["awaiting_customer", "Awaiting customer"], ["resolved", "Resolved"]];

function dateText(value) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString("en-IN", { dateStyle: "long", timeStyle: "short" });
}

export default function AdminEnquiryDetailPage() {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [status, setStatus] = useState("open");
  const [notes, setNotes] = useState("");
  const [state, setState] = useState("loading");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const load = useCallback(async (signal) => {
    setState("loading");
    setError("");
    try {
      const response = await fetch(`/api/admin/enquiries/${encodeURIComponent(id)}`, { cache: "no-store", signal });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.success !== true) throw new Error(result?.error?.message || "Could not load this enquiry.");
      if (!signal.aborted) {
        setItem(result.data.enquiry);
        setStatus(result.data.enquiry.status);
        setNotes(result.data.enquiry.admin_notes || "");
        setState("ready");
      }
    } catch (cause) {
      if (!signal.aborted) { setError(cause.message || "Could not load this enquiry."); setState("error"); }
    }
  }, [id]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => load(controller.signal), 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [load]);

  async function save(event) {
    event.preventDefault();
    setState("saving");
    setError("");
    setSaved(false);
    try {
      const response = await fetch(`/api/admin/enquiries/${encodeURIComponent(id)}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status, adminNotes: notes }) });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.success !== true) throw new Error(result?.error?.message || "Could not save enquiry changes.");
      setItem(result.data.enquiry);
      setNotes(result.data.enquiry.admin_notes || "");
      setState("ready");
      setSaved(true);
    } catch (cause) {
      setError(cause.message || "Could not save enquiry changes.");
      setState("ready");
    }
  }

  return <section className="mx-auto w-full max-w-5xl">
    <Link href="/admin/enquiries" className="text-sm font-semibold text-[#9f3c16] hover:underline">← All enquiries</Link>
    {state === "loading" && <p role="status" className="mt-5 rounded-2xl bg-white p-6 text-sm text-[#6f6962]">Loading enquiry…</p>}
    {state === "error" && <div role="alert" className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">{error}<button type="button" onClick={() => { const controller = new AbortController(); load(controller.signal); }} className="ml-2 font-semibold underline">Try again</button></div>}
    {item && <><header className="mb-6 mt-5"><p className="break-all text-xs font-semibold uppercase tracking-wide text-[#81776c]">Submission ID · {item.id}</p><h1 className="mt-2 break-words font-serif text-3xl font-semibold">{item.subject}</h1><p className="mt-2 text-sm text-[#6f6962]">Received {dateText(item.created_at)} · {item.enquiry_type.replaceAll("_", " ")}</p></header>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(290px,.7fr)]"><article className="rounded-2xl border border-[#e3ded6] bg-white p-5 sm:p-7"><h2 className="font-serif text-xl font-semibold">Customer message</h2><dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2"><div><dt className="text-xs font-semibold uppercase tracking-wide text-[#81776c]">Full name</dt><dd className="mt-1">{item.name}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-[#81776c]">Email</dt><dd className="mt-1 break-all"><a href={`mailto:${item.email}`} className="text-[#9f3c16] hover:underline">{item.email}</a></dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-[#81776c]">Phone</dt><dd className="mt-1"><a href={`tel:${item.phone.replace(/[^+\d]/g, "")}`} className="text-[#9f3c16] hover:underline">{item.phone}</a></dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-[#81776c]">Booking ID</dt><dd className="mt-1 break-all">{item.booking_id || "Not provided"}</dd></div></dl><div className="mt-6 border-t border-[#e3ded6] pt-5"><h3 className="text-sm font-semibold">Message</h3><p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-[#49443e]">{item.message}</p></div></article>
        <form onSubmit={save} className="h-fit rounded-2xl border border-[#e3ded6] bg-white p-5 sm:p-6"><h2 className="font-serif text-xl font-semibold">Case management</h2><label className="mt-5 block text-sm font-semibold">Status<select value={status} onChange={(event) => setStatus(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-[#ded8d0] bg-white px-3 font-normal">{statuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label className="mt-4 block text-sm font-semibold">Internal notes<textarea value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={5000} rows={8} placeholder="Visible to administrators only" className="mt-2 w-full rounded-xl border border-[#ded8d0] p-3 text-sm font-normal"/><span className="mt-1 block text-right text-xs font-normal text-[#81776c]">{notes.length}/5000</span></label>{error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}{saved && <p role="status" className="mt-3 text-sm text-green-800">Enquiry updates saved.</p>}<button type="submit" disabled={state === "saving" || notes.length > 5000} className="mt-4 min-h-11 w-full rounded-xl bg-[#282522] px-4 text-sm font-semibold text-white disabled:opacity-60">{state === "saving" ? "Saving…" : "Save updates"}</button><p className="mt-3 text-xs leading-5 text-[#81776c]">Last updated {dateText(item.updated_at)}</p></form></div></>}
    {item && <AdminEnquiryConversation enquiryId={id} initialResponses={item.responses ?? []} onResponseSaved={() => { setStatus("awaiting_customer"); setSaved(false); }} />}
  </section>;
}
