"use client";

import { useState } from "react";

function dateText(value) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export default function AdminEnquiryConversation({ enquiryId, initialResponses = [], onResponseSaved }) {
  const [responses, setResponses] = useState(initialResponses);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeStatus, setNoticeStatus] = useState("");
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/enquiries/${encodeURIComponent(enquiryId)}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ response: message }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || payload?.success !== true) throw new Error(payload?.error?.message || "Could not save the response.");
      setResponses((current) => [...current, payload.data.response]);
      setMessage("");
      setNotice(payload.data.emailDelivery.message);
      setNoticeStatus(payload.data.emailDelivery.status);
      onResponseSaved?.();
    } catch (cause) {
      setError(cause.message || "Could not save the response.");
      setNoticeStatus("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(290px,.7fr)]">
      <article className="rounded-2xl border border-[#e3ded6] bg-white p-5 sm:p-7">
        <h2 className="font-serif text-xl font-semibold">Response history</h2>
        {responses.length === 0 ? <p className="mt-3 text-sm text-[#6f6962]">No responses have been sent yet.</p> : <div className="mt-4 space-y-3">{responses.map((reply) => (
          <div key={reply.id} className="rounded-xl bg-[#f7f4f0] p-4">
            <div className="flex flex-wrap justify-between gap-2"><p className="text-xs font-semibold uppercase tracking-wide text-[#9f3c16]">Support response</p><p className="text-xs text-[#81776c]">{dateText(reply.createdAt)} · Email {reply.emailStatus}</p></div>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{reply.message}</p>
          </div>
        ))}</div>}
      </article>
      <form onSubmit={submit} className="h-fit rounded-2xl border border-[#e3ded6] bg-white p-5 sm:p-6">
        <h2 className="font-serif text-xl font-semibold">Send response</h2>
        <label className="mt-4 block text-sm font-semibold">Reply to customer<textarea value={message} onChange={(event) => setMessage(event.target.value)} minLength={2} maxLength={5000} rows={6} required className="mt-2 w-full rounded-xl border border-[#ded8d0] p-3 text-sm font-normal" /></label>
        {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
        {notice && <p role="status" className={`mt-3 text-sm ${noticeStatus === "sent" ? "text-green-800" : "text-amber-800"}`}>{notice}</p>}
        <button type="submit" disabled={busy || message.trim().length < 2} className="mt-4 min-h-11 w-full rounded-xl bg-[#282522] px-4 text-sm font-semibold text-white disabled:opacity-60">{busy ? "Saving response…" : "Save and send response"}</button>
      </form>
    </section>
  );
}
