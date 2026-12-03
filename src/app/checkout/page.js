"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Footer from "@/components/layout/Footer";
import { useUser } from "@/context/UserContext";
import { confirmPrebook, createPrebook, validateOffer } from "@/lib/api/hotels";
import { displayINR } from "@/lib/utils/currency";

function CheckoutContent() {
  const params = useSearchParams();
  const router = useRouter();
  const { profile } = useUser();
  const hotelId = params.get("hotelId") || "";
  const offerToken = params.get("offerToken") || "";
  const hotelName = params.get("hotelName") || hotelId;
  const roomName = params.get("roomName") || "Selected room";
  const estimate = Number(params.get("estimate"));
  const currency = params.get("currency") || "INR";
  const stay = useMemo(() => {
    try {
      return { checkIn: params.get("checkIn"), checkOut: params.get("checkOut"), rooms: JSON.parse(params.get("rooms") || "[]") };
    } catch {
      return { checkIn: "", checkOut: "", rooms: [] };
    }
  }, [params]);

  const [name, setName] = useState([profile?.firstName, profile?.lastName].filter(Boolean).join(" "));
  const [email, setEmail] = useState(profile?.email || "");
  const [phone, setPhone] = useState(profile?.phone || "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [changedOffer, setChangedOffer] = useState(null);
  const [confirming, setConfirming] = useState(false);

  const holdOffer = async (token, acceptChange = false) => {
    setSubmitting(true);
    setError("");
    try {
      const data = await createPrebook(token, acceptChange);
      setResult(data?.prebook || null);
    } catch (err) {
      setError(err.code === "UNAUTHENTICATED"
        ? "Sign in or create an account to continue with this reservation."
        : err.message || "We could not hold this room. Please check availability again.");
      if (err.code === "UNAUTHENTICATED") {
        const current = `${window.location.pathname}${window.location.search}`;
        router.push(`/auth/signup?next=${encodeURIComponent(current)}`);
        return;
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!hotelId || !offerToken) return setError("Your selected room offer is missing. Return to hotel details and choose a room again.");
    if (name.trim().length < 2 || !/^\S+@\S+\.\S+$/.test(email) || phone.replace(/\D/g, "").length < 7) {
      return setError("Enter a valid name, email address, and phone number.");
    }
    setSubmitting(true);
    try {
      const validation = await validateOffer(offerToken);
      if (validation?.status === "unavailable" || !validation?.offer?.offerToken) {
        setError("This room is no longer available at the selected rate. Return to the hotel and choose another room.");
      } else if (validation.requiresConfirmation) {
        setChangedOffer({ ...validation.offer, changeSummary: validation.changes || [] });
      } else {
        await holdOffer(validation.offer.offerToken);
      }
    } catch (err) {
      setError(err.message || "We could not recheck this offer. Please return to room selection.");
    } finally {
      setSubmitting(false);
    }
  };

  const acceptChange = async () => {
    setConfirming(true);
    setError("");
    try {
      const data = await confirmPrebook(result.id);
      setResult(data?.prebook || result);
    } catch (err) {
      setError(err.message || "Could not confirm the updated reservation.");
    } finally {
      setConfirming(false);
    }
  };

  if (result) {
    const heldPrice = result.price?.suggestedSellingPrice || result.price?.supplierTotal;
    return <div className="flex flex-col min-h-screen"><main className="max-w-2xl mx-auto w-full p-5 md:p-8 flex-1"><div className="rounded-2xl border border-border-muted bg-surface-card p-6 md:p-8">
      <h1 className="font-serif text-2xl font-semibold">{result.requiresConfirmation ? "Review reservation changes" : "Reservation hold created"}</h1>
      <p className="text-sm text-text-secondary mt-3">Status: <strong>{result.status}</strong>{result.expiresAt ? ` · Hold expires ${new Date(result.expiresAt).toLocaleString()}` : ""}</p>
      {heldPrice && <p className="mt-3 font-semibold">Held amount: {displayINR(heldPrice.amount, heldPrice.currency)}</p>}
      {result.changes?.length > 0 && <ul className="mt-4 list-disc pl-5 text-sm">{result.changes.map((change, index) => <li key={index}>{change.message || JSON.stringify(change)}</li>)}</ul>}
      {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
      {result.requiresConfirmation && <button disabled={confirming} onClick={acceptChange} className="mt-5 rounded-xl bg-primary text-white p-3 font-semibold disabled:opacity-60">{confirming ? "Confirming…" : "Accept changes"}</button>}
      <p className="mt-5 text-sm text-text-secondary">Guest details have been validated in this browser. The current backend prebook contract does not accept these fields or provide payment initiation, so this hold is not a completed booking.</p>
      <Link href={`/hotels/${hotelId}`} className="inline-block mt-5 text-primary font-semibold">Return to hotel</Link>
    </div></main><Footer /></div>;
  }

  return <div className="flex flex-col min-h-screen"><main className="max-w-5xl mx-auto w-full px-4 md:px-8 py-6 flex-1">
    <div className="flex items-center justify-between"><div><Link href={`/hotels/${hotelId}`} className="text-sm text-primary font-semibold">← Back to room selection</Link><h1 className="font-serif text-2xl md:text-3xl font-semibold mt-3">Guest details</h1></div><span className="text-xs text-text-secondary">Secure reservation hold</span></div>
    <div className="grid md:grid-cols-[1fr_0.8fr] gap-6 mt-6">
      <form onSubmit={handleSubmit} className="rounded-2xl border border-border-muted bg-surface-card p-5 md:p-6 space-y-4">
        <p className="text-sm text-text-secondary">Enter the lead guest’s contact details. Payment will be handled by the booking service when that step is available.</p>
        <label className="block text-sm font-semibold">Full name<input required minLength={2} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} className="block w-full mt-1 p-3 rounded-xl bg-surface-sand font-normal" /></label>
        <label className="block text-sm font-semibold">Email<input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="block w-full mt-1 p-3 rounded-xl bg-surface-sand font-normal" /></label>
        <label className="block text-sm font-semibold">Phone<input required type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} className="block w-full mt-1 p-3 rounded-xl bg-surface-sand font-normal" /></label>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        {changedOffer && <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm"><p className="font-semibold">The offer changed</p><p className="mt-1">Updated total: {displayINR((changedOffer.price?.suggestedSellingPrice || changedOffer.price?.supplierTotal)?.amount, (changedOffer.price?.suggestedSellingPrice || changedOffer.price?.supplierTotal)?.currency)}. Review the updated terms before continuing.</p>
          {changedOffer.changeSummary.length > 0 && <ul className="list-disc pl-5 mt-2">{changedOffer.changeSummary.map((change, index) => <li key={index}>{typeof change === "string" ? change : change.message || JSON.stringify(change)}</li>)}</ul>}
          <button type="button" disabled={submitting} onClick={() => holdOffer(changedOffer.offerToken, true)} className="mt-3 rounded-lg bg-primary text-white px-4 py-2 font-semibold disabled:opacity-60">{submitting ? "Holding…" : "Accept updated offer & hold"}</button>
        </div>}
        <button disabled={submitting || !offerToken || Boolean(changedOffer)} className="w-full rounded-xl bg-primary text-white p-3 font-semibold disabled:opacity-60">{submitting ? "Checking reservation…" : "Recheck offer and continue"}</button>
        <p className="text-xs text-text-secondary">The server revalidates price and availability before it creates a reservation hold.</p>
      </form>
      <aside className="rounded-2xl border border-border-muted bg-surface-card p-5 h-fit"><h2 className="font-serif text-xl font-semibold">Booking summary</h2><dl className="mt-4 space-y-3 text-sm">
        <div className="flex justify-between gap-4"><dt>Hotel</dt><dd className="text-right">{hotelName}</dd></div><div className="flex justify-between gap-4"><dt>Room</dt><dd className="text-right">{roomName}</dd></div>
        <div className="flex justify-between"><dt>Check-in</dt><dd>{stay.checkIn || "—"}</dd></div><div className="flex justify-between"><dt>Check-out</dt><dd>{stay.checkOut || "—"}</dd></div><div className="flex justify-between"><dt>Rooms</dt><dd>{stay.rooms.length || "—"}</dd></div>
        {Number.isFinite(estimate) && estimate > 0 && <div className="border-t border-border-muted pt-3 flex justify-between font-semibold"><dt>Current estimate</dt><dd>{displayINR(estimate, currency)}</dd></div>}
        <div className="text-xs text-text-secondary">Final price, taxes, and availability are confirmed by the server.</div>
      </dl></aside>
    </div>
  </main><Footer /></div>;
}

export default function CheckoutPage() { return <Suspense fallback={<div className="p-8">Loading checkout…</div>}><CheckoutContent /></Suspense>; }
