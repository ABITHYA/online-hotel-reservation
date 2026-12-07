"use client";

import { useState } from "react";

const enquiryTypes = [
  ["general", "General"],
  ["booking_support", "Booking Support"],
  ["cancellation", "Cancellation"],
  ["payment_issue", "Payment Issue"],
  ["hotel_information", "Hotel Information"],
  ["other", "Other"],
];

export default function ContactForm() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError(false);
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    try {
      const response = await fetch("/api/contact", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });
      const result = await response.json();
      if (!response.ok || !result.success || !result.data?.submissionId) throw new Error(result.error?.message || "We could not save your enquiry. Please try again.");
      setMessage(`Thank you. Your enquiry was received. Reference: ${result.data.submissionId}`);
      form.reset();
    } catch (submitError) {
      setError(true);
      setMessage(submitError.message || "We could not save your enquiry. Please email support@staylane.com.");
    } finally {
      setBusy(false);
    }
  }

  return <form onSubmit={submit} className="rounded-2xl border border-border-muted bg-white p-5 sm:p-7">
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-medium">Full name<input name="name" required minLength={2} maxLength={150} autoComplete="name" className="mt-2 h-12 w-full rounded-xl border border-border-muted px-3" /></label>
      <label className="text-sm font-medium">Email address<input name="email" required type="email" maxLength={254} autoComplete="email" className="mt-2 h-12 w-full rounded-xl border border-border-muted px-3" /></label>
      <label className="text-sm font-medium">Phone number<input name="phone" required type="tel" minLength={7} maxLength={30} autoComplete="tel" pattern="[+0-9() .-]{7,30}" title="Enter a valid phone number, including country code if needed." className="mt-2 h-12 w-full rounded-xl border border-border-muted px-3" /></label>
      <label className="text-sm font-medium">Enquiry type<select name="enquiryType" required defaultValue="general" className="mt-2 h-12 w-full rounded-xl border border-border-muted bg-white px-3">{enquiryTypes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
    </div>
    <label className="mt-4 block text-sm font-medium">Subject<input name="subject" required minLength={2} maxLength={160} className="mt-2 h-12 w-full rounded-xl border border-border-muted px-3" /></label>
    <label className="mt-4 block text-sm font-medium">Booking ID <span className="font-normal text-text-secondary">(optional)</span><input name="bookingId" maxLength={100} autoComplete="off" className="mt-2 h-12 w-full rounded-xl border border-border-muted px-3" /></label>
    <label className="mt-4 block text-sm font-medium">Message<textarea name="message" required minLength={10} maxLength={5000} rows={5} className="mt-2 w-full rounded-xl border border-border-muted p-3" /></label>
    <label aria-hidden="true" className="hidden">Leave this field empty<input name="website" tabIndex={-1} autoComplete="off" /></label>
    <button type="submit" disabled={busy} className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60">{busy && <span aria-hidden="true" className="material-symbols-outlined animate-spin text-lg">progress_activity</span>}{busy ? "Submitting enquiry…" : "Send enquiry"}</button>
    {message && <p role={error ? "alert" : "status"} aria-live="polite" className={`mt-3 break-all text-sm ${error ? "text-red-700" : "text-green-800"}`}>{message}</p>}
    <p className="mt-3 text-xs leading-5 text-text-secondary">Your enquiry is saved securely so our support team can follow up. We use it only to respond to your request.</p>
  </form>;
}
