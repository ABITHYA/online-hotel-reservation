"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Footer from "@/components/layout/Footer";
import { useUser } from "@/context/UserContext";
import { buildBookingPayload, canStartPaymentAttempt, clearUnknownPaymentOutcome, getCheckoutResultState, hasUnknownPaymentOutcome, markUnknownPaymentOutcome, readApiResult } from "@/app/checkout/checkout-flow.mjs";

function getPaymentOutcomeStorage() {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

function loadRazorpayCheckout() {
  if (typeof window === "undefined") return Promise.reject(new Error("Checkout is only available in a browser."));
  if (window.Razorpay) return Promise.resolve(window.Razorpay);
  return new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-razorpay-checkout="true"]');
    const script = existing ?? document.createElement("script");
    const onLoad = () => window.Razorpay ? resolve(window.Razorpay) : reject(new Error("Payment checkout could not be initialized."));
    const onError = () => {
      script.remove();
      reject(new Error("Could not load secure payment checkout. Please try again."));
    };
    script.addEventListener("load", onLoad, { once: true });
    script.addEventListener("error", onError, { once: true });
    if (!existing) {
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.dataset.razorpayCheckout = "true";
      document.body.appendChild(script);
    }
  });
}

function CheckoutForm({ profile }) {
  const searchParams = useSearchParams();

  // Booking information received from the hotel details page
  const hotelId = searchParams.get("hotelId");
  const offerToken = searchParams.get("offerToken");
  const checkIn = searchParams.get("checkIn");
  const checkOut = searchParams.get("checkOut");
  const adults = searchParams.get("adults") || "1";
  const rooms = searchParams.get("rooms") || "1";
  const roomName = searchParams.get("room") || "Selected Room";
  const price = searchParams.get("price");
  const currency = searchParams.get("currency") || "INR";

  const [hotel, setHotel] = useState(null);
  const [hotelLoading, setHotelLoading] = useState(true);
  const [hotelError, setHotelError] = useState("");
  const [prebooking, setPrebooking] = useState(false);
  const [prebookResult, setPrebookResult] = useState(null);
  const [prebookError, setPrebookError] = useState("");
  const [flowState, setFlowState] = useState("idle");
  const [flowError, setFlowError] = useState("");
  const [roomGuests, setRoomGuests] = useState([]);
  const [bookingResult, setBookingResult] = useState(null);
  const [paymentResult, setPaymentResult] = useState(null);
  const flowLock = useRef(false);
  const paymentOutcomeUnknown = useRef(false);
  const verificationStarted = useRef(false);

  const [firstName, setFirstName] = useState(profile?.firstName || "");
  const [lastName, setLastName] = useState(profile?.lastName || "");
  const [email, setEmail] = useState(profile?.email || "");
  const [phone, setPhone] = useState(profile?.phone?.replace(/^\+91\s*/, "") || "");

  const [specialRequestsOpen, setSpecialRequestsOpen] = useState(false);
  const [specialNotes, setSpecialNotes] = useState("");
  const [whatsappCoord, setWhatsappCoord] = useState(true);

  // Fetch actual hotel details
  useEffect(() => {
    if (!hotelId) return;

    async function loadHotel() {
      try {
        const response = await fetch(
          `/api/hotels/${encodeURIComponent(hotelId)}`
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Unable to load hotel details.");
        }

        const data = result.data ?? result;

        if (!data.hotel) {
          throw new Error("Hotel details were not found.");
        }

        setHotel(data.hotel);
      } catch (error) {
        setHotelError(error.message);
      } finally {
        setHotelLoading(false);
      }
    }

    loadHotel();
  }, [hotelId]);

  const nights =
    checkIn && checkOut
      ? Math.max(
          0,
          Math.round(
            (new Date(`${checkOut}T00:00:00`) -
              new Date(`${checkIn}T00:00:00`)) /
              (1000 * 60 * 60 * 24)
          )
        )
      : 0;

  const amount = Number(price);
  const validPrice = price !== null && Number.isFinite(amount) && amount >= 0;

  const formatPrice = (value) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  const checkoutAmount = bookingResult ? Number(bookingResult.amount) : amount;
  const checkoutCurrency = bookingResult?.currency || currency;

  const formatDate = (date) => {
    if (!date) return "Not provided";

    return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const showToast = (message) => {
    alert(message);
  };

  const addTag = (tag) => {
    if (!specialNotes.includes(tag)) {
      setSpecialNotes((previous) =>
        previous ? `${previous}, ${tag}` : tag
      );
    }
  };

  const handlePrebook = async (event) => {
    event.preventDefault();

    if (!hotelId || !offerToken) {
      setPrebookError("Booking information is missing. Please select a room again.");
      return;
    }

    if (!firstName.trim() || !lastName.trim() || !email.trim() || !phone.trim()) {
      setPrebookError("Please complete all guest details.");
      return;
    }

    try {
      setPrebooking(true);
      setPrebookError("");
      setPrebookResult(null);

      const response = await fetch("/api/bookings/prebook", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        // The server accepts the signed offer token only.
        // It obtains the authoritative price from the verified token.
        body: JSON.stringify({ offerToken }),
      });

      const data = readApiResult(response, await response.json(), "Unable to hold this reservation.");
      if (!data.prebook?.id || !Array.isArray(data.prebook.rooms) || !data.prebook.rooms.length) {
        throw new Error("The booking service returned no reservation details.");
      }
      setPrebookResult(data.prebook);
      setRoomGuests(data.prebook.rooms.map(() => ({ firstName: "", lastName: "", email: "" })));
      setFlowError("");
      paymentOutcomeUnknown.current = hasUnknownPaymentOutcome(data.prebook.id, getPaymentOutcomeStorage());
      flowLock.current = paymentOutcomeUnknown.current;
      if (paymentOutcomeUnknown.current) {
        setFlowState("payment_status_unknown");
        setFlowError("Payment status for this booking is unresolved. Do not try to pay again; contact support.");
      } else {
        setFlowState("idle");
      }
    } catch (error) {
      setPrebookError(
        error.message ||
        "Pre-booking failed. Please sign in and try again."
      );
    } finally {
      setPrebooking(false);
    }
  };

  const updateRoomGuest = (index, field, value) => {
    setRoomGuests((current) => current.map((guest, guestIndex) => guestIndex === index ? { ...guest, [field]: value } : guest));
  };

  const handleCheckout = async () => {
    if (!prebookResult?.id) return;
    const unresolved = paymentOutcomeUnknown.current || hasUnknownPaymentOutcome(prebookResult.id, getPaymentOutcomeStorage());
    if (unresolved) {
      paymentOutcomeUnknown.current = true;
      flowLock.current = true;
      setFlowState("payment_status_unknown");
      setFlowError("Payment status for this booking is unresolved. Do not try to pay again; contact support.");
      return;
    }
    if (!canStartPaymentAttempt(flowState, flowLock.current, unresolved)) return;
    flowLock.current = true;
    verificationStarted.current = false;
    setFlowError("");
    setPaymentResult(null);
    try {
      const payload = buildBookingPayload({ firstName, lastName, email, phone }, roomGuests, prebookResult.rooms);

      setFlowState("creating_booking");
      const bookingResponse = await fetch(`/api/bookings/prebook/${encodeURIComponent(prebookResult.id)}/booking`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      const bookingData = readApiResult(bookingResponse, await bookingResponse.json(), "Could not create your booking.");
      const booking = bookingData.booking;
      if (!booking?.reference) throw new Error("The booking service returned no booking reference.");
      setBookingResult(booking);

      setFlowState("creating_payment_order");
      const orderResponse = await fetch("/api/payments/create-order", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingReference: booking.reference }),
      });
      const orderData = readApiResult(orderResponse, await orderResponse.json(), "Could not prepare payment.");
      const payment = orderData.payment;
      if (!payment?.keyId || !payment?.orderId || !Number.isInteger(payment.amount) || !payment.currency) {
        throw new Error("The payment service returned incomplete checkout details.");
      }

      const Razorpay = await loadRazorpayCheckout();
      setFlowState("payment_window_open");
      const checkout = new Razorpay({
        key: payment.keyId,
        order_id: payment.orderId,
        amount: payment.amount,
        currency: payment.currency,
        name: "Staylane",
        description: hotel?.name || "Hotel reservation",
        prefill: { name: `${firstName.trim()} ${lastName.trim()}`, email: email.trim(), contact: payload.holder.phone },
        handler: async (result) => {
          verificationStarted.current = true;
          setFlowState("verifying_payment");
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 20000);
          try {
            const verifyResponse = await fetch("/api/payments/verify", {
              method: "POST", headers: { "Content-Type": "application/json" },
              signal: controller.signal,
              body: JSON.stringify({
                bookingReference: booking.reference,
                razorpay_order_id: result.razorpay_order_id,
                razorpay_payment_id: result.razorpay_payment_id,
                razorpay_signature: result.razorpay_signature,
              }),
            });
            const verifyData = readApiResult(verifyResponse, await verifyResponse.json(), "Payment verification failed.");
            const verifiedPayment = verifyData.payment;
            if (!verifiedPayment || typeof verifiedPayment.verified !== "boolean") {
              paymentOutcomeUnknown.current = true;
              flowLock.current = true;
              markUnknownPaymentOutcome(prebookResult.id, getPaymentOutcomeStorage());
              setFlowState("payment_status_unknown");
              setFlowError("We could not confirm your payment status. Do not try to pay again; contact support.");
              return;
            }
            clearUnknownPaymentOutcome(prebookResult.id, getPaymentOutcomeStorage());
            paymentOutcomeUnknown.current = false;
            setPaymentResult(verifiedPayment);
            setFlowState(getCheckoutResultState(verifiedPayment));
            if (verifiedPayment.verified !== true) setFlowError("The payment was not verified. You can try again.");
          } catch (error) {
            paymentOutcomeUnknown.current = true;
            flowLock.current = true;
            markUnknownPaymentOutcome(prebookResult.id, getPaymentOutcomeStorage());
            setFlowState("payment_status_unknown");
            setFlowError("We could not confirm your payment status. Do not try to pay again; contact support.");
          } finally {
            clearTimeout(timeoutId);
            if (!paymentOutcomeUnknown.current) flowLock.current = false;
          }
        },
        modal: { ondismiss: () => { if (verificationStarted.current || paymentOutcomeUnknown.current) return; setFlowState("payment_failed"); setFlowError("Payment was not completed. You can safely try again."); flowLock.current = false; } },
        theme: { color: "#8b5e3c" },
      });
      checkout.on("payment.failed", (failure) => {
        if (verificationStarted.current || paymentOutcomeUnknown.current) return;
        setFlowState("payment_failed");
        setFlowError(failure?.error?.description || "Payment failed. Please try again.");
        flowLock.current = false;
      });
      checkout.open();
    } catch (error) {
      setFlowState("idle");
      setFlowError(error.message || "Checkout could not be started. Please try again.");
      flowLock.current = false;
    }
  };

  if (hotelLoading && hotelId) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-sm text-text-secondary">Loading reservation details...</p>
      </div>
    );
  }

  if (hotelError || !hotel) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-5">
        <h2 className="font-serif text-2xl font-semibold">
          Unable to load reservation
        </h2>
        <p className="text-sm text-text-secondary text-center">
          {hotelError || (!hotelId ? "Hotel information is missing. Please select a hotel again." : "Hotel details are unavailable.")}
        </p>
        <Link href="/hotels" className="text-primary font-semibold">
          Back to hotels
        </Link>
      </div>
    );
  }

  const hotelImage =
    hotel.mainPhoto ||
    hotel.thumbnail ||
    hotel.images?.[0]?.urlHd ||
    hotel.images?.[0]?.url;

  return (
    <div className="flex flex-col w-full min-h-screen">
      {/* Header */}
      <div className="max-w-4xl mx-auto w-full px-4 md:px-8 pt-4 pb-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Link
            href={`/hotels/${encodeURIComponent(hotelId)}`}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-surface-sand transition-colors text-text-secondary"
          >
            <span className="material-symbols-outlined text-[20px]">
              arrow_back
            </span>
          </Link>

          <h1 className="font-serif text-2xl font-semibold text-on-surface">
            Complete reservation
          </h1>
        </div>

        <div className="flex items-center gap-1.5 bg-surface-sand px-3 py-1 rounded-full text-secondary text-xs font-semibold">
          <span className="material-symbols-outlined text-[15px]">lock</span>
          <span className="uppercase tracking-wider">Secure checkout</span>
        </div>
      </div>

      <div className="max-w-4xl mx-auto w-full px-4 md:px-8 py-4 flex flex-col md:flex-row gap-8">
        {/* Left column */}
        <div className="flex-1 flex flex-col gap-6">
          {/* Payment information */}
          <div className="bg-surface-card rounded-2xl p-5 md:p-6 shadow-sm border border-border-muted/50 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">
                credit_card
              </span>
              <h3 className="font-serif text-lg font-semibold text-on-surface">
                Payment method
              </h3>
            </div>

            <p className="text-sm text-text-secondary">Pay securely using Razorpay Checkout. Card details stay within the payment provider.</p>

            <div className="p-3 rounded-xl bg-surface-sand/60 text-xs text-text-secondary">
              Your card details should be entered only in the payment
              provider&apos;s secure checkout. Do not enter card numbers or CVV
              directly on this page.
            </div>
          </div>

          {prebookResult && Array.isArray(prebookResult.rooms) && (
            <div className="bg-surface-card rounded-2xl p-5 md:p-6 shadow-sm border border-border-muted/50 flex flex-col gap-4">
              <h3 className="font-serif text-lg font-semibold text-on-surface">Primary guest for each room</h3>
              {prebookResult.rooms.map((room, index) => (
                <div key={`${room.name || "room"}-${index}`} className="rounded-xl bg-surface-sand/40 p-3 flex flex-col gap-2">
                  <p className="text-xs font-semibold text-on-surface">Room {index + 1}{room.name ? ` · ${room.name}` : ""}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <input aria-label={`Room ${index + 1} guest first name`} value={roomGuests[index]?.firstName ?? ""} onChange={(e) => updateRoomGuest(index, "firstName", e.target.value)} placeholder="First name" className="w-full bg-surface-card text-on-surface text-sm rounded-xl py-2.5 px-3 outline-none focus:ring-2 focus:ring-primary" disabled={Boolean(bookingResult) || (flowState !== "idle" && flowState !== "payment_failed")} />
                    <input aria-label={`Room ${index + 1} guest last name`} value={roomGuests[index]?.lastName ?? ""} onChange={(e) => updateRoomGuest(index, "lastName", e.target.value)} placeholder="Last name" className="w-full bg-surface-card text-on-surface text-sm rounded-xl py-2.5 px-3 outline-none focus:ring-2 focus:ring-primary" disabled={Boolean(bookingResult) || (flowState !== "idle" && flowState !== "payment_failed")} />
                  </div>
                  <input aria-label={`Room ${index + 1} guest email`} type="email" value={roomGuests[index]?.email ?? ""} onChange={(e) => updateRoomGuest(index, "email", e.target.value)} placeholder="Email address" className="w-full bg-surface-card text-on-surface text-sm rounded-xl py-2.5 px-3 outline-none focus:ring-2 focus:ring-primary" disabled={Boolean(bookingResult) || (flowState !== "idle" && flowState !== "payment_failed")} />
                </div>
              ))}
            </div>
          )}

          {/* Guest details */}
          <div className="bg-surface-card rounded-2xl p-5 md:p-6 shadow-sm border border-border-muted/50 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px]">
                  person
                </span>
                <h3 className="font-serif text-lg font-semibold text-on-surface">
                  Guest details
                </h3>
              </div>

              <Link
                href="/profile"
                className="text-xs text-primary font-semibold hover:underline"
              >
                Update profile →
              </Link>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] text-text-secondary uppercase tracking-wider font-semibold">
                    First name
                  </label>
                  <input
                    type="text"
                    value={firstName}
                    disabled={Boolean(bookingResult)}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full bg-surface-sand/50 text-on-surface text-sm rounded-xl py-2.5 px-3 outline-none focus:ring-2 focus:ring-primary"
                    required
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] text-text-secondary uppercase tracking-wider font-semibold">
                    Last name
                  </label>
                  <input
                    type="text"
                    value={lastName}
                    disabled={Boolean(bookingResult)}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full bg-surface-sand/50 text-on-surface text-sm rounded-xl py-2.5 px-3 outline-none focus:ring-2 focus:ring-primary"
                    required
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] text-text-secondary uppercase tracking-wider font-semibold">
                  Email address
                </label>
                <input
                  type="email"
                  value={email}
                  disabled={Boolean(bookingResult)}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-surface-sand/50 text-on-surface text-sm rounded-xl py-2.5 px-3 outline-none focus:ring-2 focus:ring-primary"
                  required
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] text-text-secondary uppercase tracking-wider font-semibold">
                  Mobile phone
                </label>
                <div className="flex gap-2">
                  <span className="bg-surface-sand text-on-surface text-xs font-semibold px-3 py-2.5 rounded-xl">
                    +91
                  </span>
                  <input
                    type="tel"
                    value={phone}
                    disabled={Boolean(bookingResult)}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-surface-sand/50 text-on-surface text-sm rounded-xl py-2.5 px-3 outline-none focus:ring-2 focus:ring-primary"
                    required
                  />
                </div>
              </div>

              {/* Special requests */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() =>
                    setSpecialRequestsOpen(!specialRequestsOpen)
                  }
                  className="w-full py-2.5 px-3 bg-surface-sand/40 rounded-xl flex items-center justify-between text-left"
                >
                  <span className="text-xs font-medium text-on-surface">
                    Arrival & dietary requests (optional)
                  </span>
                  <span className="material-symbols-outlined text-[18px]">
                    expand_more
                  </span>
                </button>

                {specialRequestsOpen && (
                  <div className="pt-3 flex flex-col gap-2">
                    <textarea
                      value={specialNotes}
                      onChange={(e) => setSpecialNotes(e.target.value)}
                      placeholder="Enter your special requests"
                      rows={3}
                      className="w-full bg-surface-sand/50 text-on-surface text-xs rounded-xl p-3 outline-none focus:ring-2 focus:ring-primary"
                    />

                    <div className="flex flex-wrap gap-2">
                      {[
                        "Vegetarian food",
                        "Quiet room",
                        "Late arrival",
                        "Ground floor",
                      ].map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => addTag(tag)}
                          className="text-[11px] bg-surface-sand px-3 py-1.5 rounded-lg"
                        >
                          + {tag}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* WhatsApp preference */}
          <label className="flex items-center justify-between bg-surface-card p-4 rounded-xl border border-border-muted/50">
            <div>
              <p className="text-xs font-semibold text-on-surface">
                WhatsApp coordination
              </p>
              <p className="text-[11px] text-text-secondary">
                Receive booking-related updates
              </p>
            </div>

            <input
              type="checkbox"
              checked={whatsappCoord}
              onChange={() => setWhatsappCoord(!whatsappCoord)}
              className="accent-primary w-4 h-4"
            />
          </label>

          {/* Booking action */}
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={prebookResult ? handleCheckout : handlePrebook}
              disabled={prebooking || !offerToken || nights <= 0 || (flowState !== "idle" && flowState !== "payment_failed")}
              className="w-full h-14 rounded-2xl font-semibold text-sm shadow-md bg-primary hover:bg-primary-hover text-white disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {prebooking
                ? "Checking availability..."
                : flowState === "creating_booking" ? "Creating booking..."
                : flowState === "creating_payment_order" ? "Preparing secure payment..."
                : flowState === "payment_status_unknown" ? "Payment status pending"
                : prebookResult ? "Continue to secure payment"
                : "Check availability"}
            </button>

            {prebookError && (
              <p role="alert" className="text-xs text-red-600 text-center">
                {prebookError}
              </p>
            )}

            {prebookResult && (
              <div className="rounded-xl border border-secondary/30 bg-badge-green-subtle p-3 text-xs text-secondary">
                <p className="font-semibold">
                  {prebookResult.requiresConfirmation
                    ? "The supplier has changed the booking terms."
                    : "Your room has been temporarily held."}
                </p>
                <p className="mt-1">
                  Reservation status: {prebookResult.status}
                </p>
                {prebookResult.expiresAt && (
                  <p className="mt-1">
                    Hold expires: {new Date(prebookResult.expiresAt).toLocaleString("en-IN")}
                  </p>
                )}
                {prebookResult.requiresConfirmation && prebookResult.changes?.length > 0 && (
                  <ul className="mt-2 list-disc pl-4">
                    {prebookResult.changes.map((change, index) => (
                      <li key={index}>
                        {typeof change === "string"
                          ? change
                          : change.message || JSON.stringify(change)}
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-2">This is a temporary hold. It is not confirmed until payment and supplier confirmation complete.</p>
              </div>
            )}

            {flowState !== "idle" && (
              <p role="status" aria-live="polite" className={`text-xs text-center ${flowState === "booking_confirmed" ? "text-secondary" : flowState === "needs_review" || flowState === "payment_failed" ? "text-red-600" : "text-text-secondary"}`}>
                {flowState === "creating_booking" && "Creating your booking…"}
                {flowState === "creating_payment_order" && "Creating your payment order…"}
                {flowState === "payment_window_open" && "Razorpay Checkout is open."}
                {flowState === "verifying_payment" && "Verifying payment securely…"}
                {flowState === "payment_status_unknown" && "Payment status is unresolved. Do not try to pay again; contact support."}
                {flowState === "supplier_pending" && "Payment verified. Supplier confirmation is pending."}
                {flowState === "booking_confirmed" && "Booking confirmed by the supplier."}
                {flowState === "needs_review" && "Payment verified. Your booking needs manual review; it is not confirmed yet."}
                {flowState === "payment_failed" && "Payment was not verified as successful."}
              </p>
            )}
            {flowError && <p role="alert" className="text-xs text-red-600 text-center">{flowError}</p>}
            {bookingResult && <p className="text-xs text-text-secondary text-center">Booking reference: {bookingResult.reference}</p>}
            {paymentResult?.supplierBooking?.confirmation?.hotelConfirmationCode && flowState === "booking_confirmed" && <p className="text-xs text-center">Confirmation code: {paymentResult.supplierBooking.confirmation.hotelConfirmationCode}</p>}

            <p className="text-[11px] text-text-secondary text-center">
              Your reservation is not confirmed until the booking and payment
              are successfully completed.
            </p>
          </div>
        </div>

        {/* Right column: reservation summary */}
        <div className="w-full md:w-80 lg:w-96 shrink-0">
          <div className="bg-surface-card rounded-2xl p-5 shadow-sm border border-border-muted/50 flex flex-col gap-4">
            {/* Hotel information */}
            <div className="flex gap-3 items-start">
              <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 bg-surface-sand">
                {hotelImage && (
                  <img
                    src={hotelImage}
                    alt={hotel.name}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>

              <div className="flex flex-col min-w-0 justify-center">
                <h2 className="font-serif text-base font-semibold text-on-surface">
                  {hotel.name}
                </h2>

                <p className="text-xs text-text-secondary mt-1">
                  {hotel.address || hotel.city || ""}
                </p>

                <p className="text-xs text-text-secondary mt-1">
                  {roomName}
                </p>
              </div>
            </div>

            {/* Dates */}
            <div className="flex flex-col gap-2 pt-3 border-t border-border-muted/40">
              <div className="flex items-center gap-2 bg-surface-sand/80 px-3 py-2 rounded-xl text-xs">
                <span className="material-symbols-outlined text-[16px]">
                  calendar_today
                </span>
                <span>
                  {formatDate(checkIn)} → {formatDate(checkOut)}
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs text-text-secondary">
                <span className="material-symbols-outlined text-[16px]">
                  group
                </span>
                <span>
                  {adults} adults · {rooms} room(s) · {nights} night(s)
                </span>
              </div>
            </div>

            {/* Price summary */}
            <div className="flex flex-col gap-3 pt-3 border-t border-border-muted/40">
              <h3 className="font-serif text-base font-semibold text-on-surface">
                Price summary
              </h3>

              {bookingResult ? (
                <div className="flex justify-between items-center text-xs text-text-secondary">
                  <span>Verified payable amount</span>
                  <span className="font-medium text-on-surface">
                    {Number.isFinite(checkoutAmount) ? new Intl.NumberFormat("en-IN", { style: "currency", currency: checkoutCurrency, maximumFractionDigits: 2 }).format(checkoutAmount) : "Amount unavailable"}
                  </span>
                </div>
              ) : validPrice ? (
                <>
                  <div className="flex justify-between items-center text-xs text-text-secondary">
                    <span>Supplier rate (indicative)</span>
                    <span className="font-medium text-on-surface">
                      {formatPrice(amount)}
                    </span>
                  </div>

                  <p className="text-[11px] text-text-secondary">
                    This is the supplier rate passed from the selected offer.
                    The final payable amount must be confirmed by the booking
                    service.
                  </p>
                </>
              ) : (
                <p className="text-xs text-red-600">
                  Price information is missing. Please select a room again.
                </p>
              )}

              <div className="mt-2 pt-3 bg-surface-sand/60 -mx-5 -mb-5 p-5 rounded-b-2xl">
                <div className="flex justify-between items-baseline">
                  <span className="text-sm font-semibold text-on-surface">
                    Indicative amount
                  </span>
                  <span className="font-serif text-xl font-bold text-primary">
                    {validPrice ? formatPrice(amount) : "—"}
                  </span>
                </div>

                <p className="text-[11px] text-text-secondary mt-2">
                  Final taxes and charges will be shown after rate
                  verification.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}

function CheckoutContent() {
  const { profile, authStatus } = useUser();
  const profileKey = [authStatus, profile?.id, profile?.full_name, profile?.email, profile?.phone].join(":");

  return <CheckoutForm key={profileKey} profile={profile} />;
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div>Loading checkout...</div>}>
      <CheckoutContent />
    </Suspense>
  );
}
