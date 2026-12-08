"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Footer from "@/components/layout/Footer";
import { useUser } from "@/context/UserContext";
import { customerPrice, SERVICE_FEE_PERCENT } from "@/lib/pricing/service-fee.mjs";
import { buildBookingPayload, canProcessVerificationCallback, canStartPaymentAttempt, clearUnknownPaymentOutcome, findPaidBookingByReference, getCheckoutResultState, hasUnknownPaymentOutcome, markUnknownPaymentOutcome, readApiResult, shouldHandleCheckoutFailure } from "@/app/checkout/checkout-flow.mjs";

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

const EMAIL_RE = /^\S+@\S+\.\S+$/;

// Bring a missing field into view and put the cursor in it.
function focusField(id) {
  const field = typeof document === "undefined" ? null : document.getElementById(id);
  if (!field) return;
  field.scrollIntoView({ behavior: "smooth", block: "center" });
  field.focus({ preventScroll: true });
}

function parseStayRooms(value) {
  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    const valid = parsed.every((room) =>
      Number.isInteger(room?.adults) && room.adults > 0 && Array.isArray(room.children)
    );
    return valid ? parsed : null;
  } catch {
    return null;
  }
}

function plural(count, singular, pluralForm = `${singular}s`) {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

function CheckoutForm({ profile, onWhatsAppPreferenceSaved }) {
  const searchParams = useSearchParams();
  const router = useRouter();

  // Booking information received from the hotel details page
  const hotelId = searchParams.get("hotelId");
  const offerToken = searchParams.get("offerToken");
  const checkIn = searchParams.get("checkIn");
  const checkOut = searchParams.get("checkOut");
  // The hotel page sends rooms as JSON ([{ adults, children }]), the room as
  // roomName, the displayed total (service fee included) as estimate and the
  // room's own price (taxes included, before the fee) as roomPrice.
  const stayRooms = parseStayRooms(searchParams.get("rooms"));
  const rooms = stayRooms ? stayRooms.length : Number(searchParams.get("rooms")) || 1;
  const adults = stayRooms
    ? stayRooms.reduce((sum, room) => sum + room.adults, 0)
    : Number(searchParams.get("adults")) || 1;
  const children = stayRooms
    ? stayRooms.reduce((sum, room) => sum + room.children.length, 0)
    : 0;
  const roomName = searchParams.get("roomName") || searchParams.get("room") || "Selected Room";
  const price = searchParams.get("estimate") ?? searchParams.get("price");
  // The hotel page passes its own search so "back" keeps the dates and guests.
  const stayQuery = searchParams.get("stayQuery") || "";
  const backToHotel = hotelId
    ? `/hotels/${encodeURIComponent(hotelId)}${stayQuery ? `?${stayQuery.replace(/^\?/, "")}` : ""}`
    : "/";
  const currency = searchParams.get("currency") || "INR";
  const roomPriceParam = searchParams.get("roomPrice");

  const [hotel, setHotel] = useState(null);
  const [hotelLoading, setHotelLoading] = useState(true);
  const [hotelError, setHotelError] = useState("");
  const [prebooking, setPrebooking] = useState(false);
  const [prebookResult, setPrebookResult] = useState(null);
  const [prebookError, setPrebookError] = useState("");
  const [changedOffer, setChangedOffer] = useState(null);
  const [pendingPrebook, setPendingPrebook] = useState(null);
  const [missingFields, setMissingFields] = useState([]);
  const clearMissing = (id) => setMissingFields((current) => current.filter((item) => item !== id));
  const invalidRing = (id) => (missingFields.includes(id) ? " ring-2 ring-red-500" : "");
  const [flowState, setFlowState] = useState("idle");
  const [flowError, setFlowError] = useState("");
  const [roomGuests, setRoomGuests] = useState([]);
  const [bookingResult, setBookingResult] = useState(null);
  const [paymentResult, setPaymentResult] = useState(null);
  const flowLock = useRef(false);
  const availabilityCheckLock = useRef(false);
  const paymentOutcomeUnknown = useRef(false);
  const verificationStarted = useRef(false);

  const [firstName, setFirstName] = useState(profile?.firstName || "");
  const [lastName, setLastName] = useState(profile?.lastName || "");
  const [email, setEmail] = useState(profile?.email || "");
  const [phone, setPhone] = useState(profile?.phone?.replace(/^\+91\s*/, "") || "");

  const [specialRequestsOpen, setSpecialRequestsOpen] = useState(false);
  const [specialNotes, setSpecialNotes] = useState("");
  const [whatsappCoord, setWhatsappCoord] = useState(profile?.whatsapp_notifications_enabled === true);
  const [whatsappPreferenceSaving, setWhatsappPreferenceSaving] = useState(false);
  const [whatsappPreferenceError, setWhatsappPreferenceError] = useState("");

  async function updateWhatsAppPreference(event) {
    const nextPreference = event.target.checked === true;
    const previousPreference = whatsappCoord;
    setWhatsappCoord(nextPreference);
    setWhatsappPreferenceSaving(true);
    setWhatsappPreferenceError("");
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ whatsapp_notifications_enabled: nextPreference }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || payload?.success !== true) {
        throw new Error(payload?.error?.message || "Could not save the WhatsApp consent preference.");
      }
      await onWhatsAppPreferenceSaved?.();
    } catch (error) {
      setWhatsappCoord(previousPreference);
      setWhatsappPreferenceError(error.message || "Could not save the WhatsApp consent preference.");
    } finally {
      setWhatsappPreferenceSaving(false);
    }
  }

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
          throw new Error(result.error?.message || result.message || "Unable to load hotel details.");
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

  // Price breakdown: the hotel's confirmed price once the room is held,
  // otherwise the price of the rate chosen on the hotel page.
  const quote = customerPrice(prebookResult?.price?.supplierTotal)
    ?? (roomPriceParam !== null ? customerPrice({ amount: Number(roomPriceParam), currency }) : null);
  // The booking's amount is what Razorpay charges, so it wins once it exists.
  const totalAmount = bookingResult ? Number(bookingResult.amount) : quote ? quote.amount : validPrice ? amount : null;
  const totalCurrency = bookingResult?.currency || quote?.currency || currency;
  const formatMoney = (value, code = totalCurrency) =>
    Number.isFinite(value)
      ? new Intl.NumberFormat("en-IN", { style: "currency", currency: code, maximumFractionDigits: 2 }).format(value)
      : "—";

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

  const redirectIfPaymentIsRecorded = async (reference) => {
    try {
      const response = await fetch("/api/bookings", { credentials: "same-origin", cache: "no-store" });
      const payload = await response.json().catch(() => null);
      if (!response.ok || payload?.success !== true) return false;
      const savedBooking = findPaidBookingByReference(payload.data?.bookings, reference);
      if (!savedBooking) return false;

      clearUnknownPaymentOutcome(prebookResult?.id, getPaymentOutcomeStorage());
      paymentOutcomeUnknown.current = false;
      router.replace(`/booking-confirmation?reference=${encodeURIComponent(reference)}`);
      return true;
    } catch {
      return false;
    }
  };

  const addTag = (tag) => {
    if (!specialNotes.includes(tag)) {
      setSpecialNotes((previous) =>
        previous ? `${previous}, ${tag}` : tag
      );
    }
  };

  const handlePrebook = async (event, { acceptUpdatedOffer = false } = {}) => {
    event.preventDefault();
    if (availabilityCheckLock.current) return;

    if (!hotelId || !offerToken) {
      setPrebookError("Booking information is missing. Please select a room again.");
      return;
    }

    const missingHolder = [
      !firstName.trim() && "holder-firstName",
      !lastName.trim() && "holder-lastName",
      !EMAIL_RE.test(email.trim()) && "holder-email",
      !phone.trim() && "holder-phone",
    ].filter(Boolean);
    if (missingHolder.length) {
      setMissingFields(missingHolder);
      setPrebookError("Please complete the highlighted guest details.");
      focusField(missingHolder[0]);
      return;
    }

    try {
      availabilityCheckLock.current = true;
      setPrebooking(true);
      setPrebookError("");
      setPrebookResult(null);

      // A retry after a lost/failed response reuses the exact signed token. The
      // backend's user+token claim prevents a second supplier prebook.
      let holdToken = pendingPrebook?.offerToken ?? null;
      let acceptChange = pendingPrebook?.acceptChange === true;
      if (!holdToken && acceptUpdatedOffer) {
        if (!changedOffer?.offerToken) throw new Error("Please check availability again before accepting the updated offer.");
        holdToken = changedOffer.offerToken;
        acceptChange = true;
      }
      if (!holdToken && !acceptUpdatedOffer) {
        setChangedOffer(null);
        const validateResponse = await fetch("/api/offers/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ offerToken }),
        });
        const validation = readApiResult(validateResponse, await validateResponse.json(), "We could not recheck this room. Please select it again.");
        if (validation.status === "unavailable" || !validation.offer?.offerToken) {
          throw new Error("This room is no longer available at the selected rate. Go back to the hotel and choose another room.");
        }
        if (validation.requiresConfirmation) {
          setChangedOffer(validation.offer);
          setPrebookError("The selected offer changed. Review the updated price and terms below, then explicitly accept them to continue.");
          return;
        }
        holdToken = validation.offer.offerToken;
      }

      const attempt = { offerToken: holdToken, acceptChange };
      setPendingPrebook(attempt);

      const response = await fetch("/api/bookings/prebook", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        // The server accepts the signed offer token only.
        // It obtains the authoritative price from the verified token.
        body: JSON.stringify({ offerToken: holdToken, acceptChange }),
      });

      const data = readApiResult(response, await response.json(), "Unable to hold this reservation.");
      if (!data.prebook?.id || !Array.isArray(data.prebook.rooms) || !data.prebook.rooms.length) {
        throw new Error("The booking service returned no reservation details.");
      }
      setPrebookResult(data.prebook);
      setChangedOffer(null);
      setPendingPrebook(null);
      // Room 1's guest defaults to the person booking; other rooms start empty.
      setRoomGuests(data.prebook.rooms.map((_, index) => (index === 0
        ? { firstName: firstName.trim(), lastName: lastName.trim(), email: email.trim() }
        : { firstName: "", lastName: "", email: "" })));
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
        "Availability could not be confirmed. Retry this same request or return to the hotel to choose another room."
      );
    } finally {
      availabilityCheckLock.current = false;
      setPrebooking(false);
    }
  };

  const updateRoomGuest = (index, field, value) => {
    clearMissing(`room-${index}-${field}`);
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
    // Every room needs a primary guest; send the user to the first gap.
    const missingGuests = prebookResult.rooms.flatMap((_, index) => {
      const guest = roomGuests[index] || {};
      return [
        !guest.firstName?.trim() && `room-${index}-firstName`,
        !guest.lastName?.trim() && `room-${index}-lastName`,
        !EMAIL_RE.test(guest.email?.trim() || "") && `room-${index}-email`,
      ].filter(Boolean);
    });
    if (missingGuests.length) {
      setMissingFields(missingGuests);
      focusField(missingGuests[0]);
      return;
    }
    flowLock.current = true;
    verificationStarted.current = false;
    setFlowError("");
    setPaymentResult(null);
    try {
      const payload = buildBookingPayload({ firstName, lastName, email, phone }, roomGuests, prebookResult.rooms, whatsappCoord);

      // A hold whose terms changed at the supplier must be accepted before it
      // can be booked; pressing this button is the guest's acceptance.
      if (prebookResult.requiresConfirmation) {
        setFlowState("creating_booking");
        const confirmResponse = await fetch(`/api/bookings/prebook/${encodeURIComponent(prebookResult.id)}/confirm`, { method: "POST" });
        const confirmed = readApiResult(confirmResponse, await confirmResponse.json(), "Could not accept the updated booking terms.");
        if (confirmed.prebook) setPrebookResult(confirmed.prebook);
      }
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
          if (!canProcessVerificationCallback(verificationStarted.current)) return;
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
              if (await redirectIfPaymentIsRecorded(booking.reference)) return;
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
            const resultState = getCheckoutResultState(verifiedPayment);
            setFlowState(resultState);
            // Payment is verified: show the confirmation page. replace() keeps
            // Back from returning to the payment step.
            if (["booking_confirmed", "supplier_pending", "needs_review"].includes(resultState)) {
              router.replace(`/booking-confirmation?reference=${encodeURIComponent(booking.reference)}`);
            }
            if (verifiedPayment.verified !== true) setFlowError("The payment was not verified. You can try again.");
          } catch (error) {
            if (await redirectIfPaymentIsRecorded(booking.reference)) return;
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
        modal: { ondismiss: () => { if (!shouldHandleCheckoutFailure(verificationStarted.current, paymentOutcomeUnknown.current)) return; setFlowState("payment_failed"); setFlowError("Payment was not completed. You can safely try again."); flowLock.current = false; } },
        theme: { color: "#8b5e3c" },
      });
      checkout.on("payment.failed", (failure) => {
        if (!shouldHandleCheckoutFailure(verificationStarted.current, paymentOutcomeUnknown.current)) return;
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
        <Link href={backToHotel} className="text-primary font-semibold">
          Back to the hotel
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
            href={backToHotel}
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
                    id="holder-firstName"
                    type="text"
                    value={firstName}
                    disabled={Boolean(bookingResult)}
                    aria-invalid={missingFields.includes("holder-firstName")}
                    onChange={(e) => { setFirstName(e.target.value); clearMissing("holder-firstName"); }}
                    className={`w-full bg-surface-sand/50 text-on-surface text-sm rounded-xl py-2.5 px-3 outline-none focus:ring-2 focus:ring-primary${invalidRing("holder-firstName")}`}
                    required
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] text-text-secondary uppercase tracking-wider font-semibold">
                    Last name
                  </label>
                  <input
                    id="holder-lastName"
                    type="text"
                    value={lastName}
                    disabled={Boolean(bookingResult)}
                    aria-invalid={missingFields.includes("holder-lastName")}
                    onChange={(e) => { setLastName(e.target.value); clearMissing("holder-lastName"); }}
                    className={`w-full bg-surface-sand/50 text-on-surface text-sm rounded-xl py-2.5 px-3 outline-none focus:ring-2 focus:ring-primary${invalidRing("holder-lastName")}`}
                    required
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] text-text-secondary uppercase tracking-wider font-semibold">
                  Email address
                </label>
                <input
                  id="holder-email"
                  type="email"
                  value={email}
                  disabled={Boolean(bookingResult)}
                  aria-invalid={missingFields.includes("holder-email")}
                  onChange={(e) => { setEmail(e.target.value); clearMissing("holder-email"); }}
                  className={`w-full bg-surface-sand/50 text-on-surface text-sm rounded-xl py-2.5 px-3 outline-none focus:ring-2 focus:ring-primary${invalidRing("holder-email")}`}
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
                    id="holder-phone"
                    type="tel"
                    value={phone}
                    disabled={Boolean(bookingResult)}
                    aria-invalid={missingFields.includes("holder-phone")}
                    onChange={(e) => { setPhone(e.target.value); clearMissing("holder-phone"); }}
                    className={`w-full bg-surface-sand/50 text-on-surface text-sm rounded-xl py-2.5 px-3 outline-none focus:ring-2 focus:ring-primary${invalidRing("holder-phone")}`}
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
                Save your consent preference for this booking. WhatsApp messages are not currently sent.
              </p>
            </div>

            <input
              type="checkbox"
              checked={whatsappCoord}
              onChange={updateWhatsAppPreference}
              disabled={whatsappPreferenceSaving}
              aria-describedby={whatsappPreferenceError ? "whatsapp-consent-error" : undefined}
              className="accent-primary w-4 h-4"
            />
          </label>
          {whatsappPreferenceError && <p id="whatsapp-consent-error" role="alert" className="text-xs text-error-700">{whatsappPreferenceError}</p>}

          {/* Primary guest per room: kept next to the payment button */}
          {prebookResult && Array.isArray(prebookResult.rooms) && (
            <div id="room-guests" className="bg-surface-card rounded-2xl p-5 md:p-6 shadow-sm border border-border-muted/50 flex flex-col gap-4 scroll-mt-24">
              <div>
                <h3 className="font-serif text-lg font-semibold text-on-surface">Primary guest for each room</h3>
                <p className="mt-1 text-xs text-text-secondary">The hotel will expect this person at check-in.</p>
              </div>
              {prebookResult.rooms.map((room, index) => {
                const locked = Boolean(bookingResult) || (flowState !== "idle" && flowState !== "payment_failed");
                const inputClass = "w-full bg-surface-card text-on-surface text-sm rounded-xl py-2.5 px-3 outline-none focus:ring-2 focus:ring-primary";
                return (
                  <div key={`${room.name || "room"}-${index}`} className="rounded-xl bg-surface-sand/40 p-3 flex flex-col gap-2">
                    <p className="text-xs font-semibold text-on-surface">Room {index + 1}{room.name ? ` · ${room.name}` : ""}</p>
                    <div className="grid grid-cols-2 gap-2">
                      <input id={`room-${index}-firstName`} aria-label={`Room ${index + 1} guest first name`} aria-invalid={missingFields.includes(`room-${index}-firstName`)} value={roomGuests[index]?.firstName ?? ""} onChange={(e) => updateRoomGuest(index, "firstName", e.target.value)} placeholder="First name" className={`${inputClass}${invalidRing(`room-${index}-firstName`)}`} disabled={locked} />
                      <input id={`room-${index}-lastName`} aria-label={`Room ${index + 1} guest last name`} aria-invalid={missingFields.includes(`room-${index}-lastName`)} value={roomGuests[index]?.lastName ?? ""} onChange={(e) => updateRoomGuest(index, "lastName", e.target.value)} placeholder="Last name" className={`${inputClass}${invalidRing(`room-${index}-lastName`)}`} disabled={locked} />
                    </div>
                    <input id={`room-${index}-email`} aria-label={`Room ${index + 1} guest email`} aria-invalid={missingFields.includes(`room-${index}-email`)} type="email" value={roomGuests[index]?.email ?? ""} onChange={(e) => updateRoomGuest(index, "email", e.target.value)} placeholder="Email address" className={`${inputClass}${invalidRing(`room-${index}-email`)}`} disabled={locked} />
                  </div>
                );
              })}
              {missingFields.some((id) => id.startsWith("room-")) && (
                <p role="alert" className="text-xs text-red-600">Enter a first name, last name and valid email for the highlighted guest before paying.</p>
              )}
            </div>
          )}

          {/* Booking action */}
          <div className="flex flex-col gap-3">
            {changedOffer && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950" role="status">
                <p className="font-semibold">The supplier updated this offer. Review before continuing.</p>
                {changedOffer.previous?.supplierTotal && changedOffer.offer?.price?.supplierTotal && (
                  <div className="mt-2 grid grid-cols-2 gap-3 text-xs">
                    <div><span className="block text-amber-800">Previously shown</span><strong>{formatMoney(customerPrice(changedOffer.previous.supplierTotal)?.total, changedOffer.previous.supplierTotal.currency)}</strong></div>
                    <div><span className="block text-amber-800">Current offer</span><strong>{formatMoney(customerPrice(changedOffer.offer.price.supplierTotal)?.total, changedOffer.offer.price.supplierTotal.currency)}</strong></div>
                  </div>
                )}
                {changedOffer.changes?.length > 0 && (
                  <ul className="mt-2 list-disc pl-5 text-xs">
                    {changedOffer.changes.map((change) => (
                      <li key={change}>{change === "price" ? "Price changed" : change === "suggestedSellingPrice" ? "Displayed rate changed" : change === "taxesPayableAtHotel" ? "Taxes payable at the hotel changed" : change === "cancellationPolicy" ? "Cancellation policy changed" : change}</li>
                    ))}
                  </ul>
                )}
                {(changedOffer.offer?.rooms ?? []).map((room, index) => (
                  <div key={`${room.occupancyNumber ?? index}-${index}`} className="mt-2 text-xs">
                    <span className="font-semibold">{room.name || `Room ${index + 1}`}</span>
                    {room.boardName && <span> · {room.boardName}</span>}
                    <span className="block">{room.cancellation?.refundableTag === "RFN" ? "Refundable" : room.cancellation?.refundableTag === "NRFN" ? "Non-refundable" : "Cancellation terms"}</span>
                    {(room.cancellation?.policies ?? []).map((policy, policyIndex) => (
                      <span key={policyIndex} className="block">{policy.cancelTime ? `Free cancellation until ${policy.cancelTime}` : "Cancellation terms apply"}{policy.amount !== null && policy.amount !== undefined ? `; penalty ${formatMoney(policy.amount, policy.currency)}` : ""}</span>
                    ))}
                  </div>
                ))}
                <p className="mt-2 text-xs">The current offer will not be reserved until you choose to accept it.</p>
              </div>
            )}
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
                : prebookResult?.requiresConfirmation ? "Accept new terms and continue to payment"
                : prebookResult ? "Continue to secure payment"
                : pendingPrebook ? "Retry same availability check"
                : changedOffer ? "Check availability again"
                : "Check availability"}
            </button>

            {changedOffer && !prebookResult && (
              <>
              {changedOffer.offer?.price?.supplierTotal?.currency?.toUpperCase() !== "INR" && (
                <p role="alert" className="text-xs text-red-600 text-center">This updated offer uses a currency the current payment flow cannot charge. Please choose another room.</p>
              )}
              <button
                type="button"
                onClick={(event) => handlePrebook(event, { acceptUpdatedOffer: true })}
                disabled={prebooking || Boolean(pendingPrebook) || nights <= 0 || changedOffer.offer?.price?.supplierTotal?.currency?.toUpperCase() !== "INR"}
                className="w-full min-h-12 rounded-2xl border border-primary px-4 py-3 font-semibold text-sm text-primary hover:bg-surface-sand disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {prebooking && !pendingPrebook ? "Preparing updated offer..." : "Accept updated offer and continue"}
              </button>
              </>
            )}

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
                        {change === "price" ? "The supplier's final price differs from the latest rate." : change === "currency" ? "The supplier returned a different currency." : change === "cancellationPolicy" ? "The supplier's final cancellation policy differs from the latest rate." : typeof change === "string" ? change : change.message || JSON.stringify(change)}
                      </li>
                    ))}
                  </ul>
                )}
                {prebookResult.requiresConfirmation && prebookResult.previousPrice && prebookResult.price?.supplierTotal && (
                  <p className="mt-2">Latest rate: {formatMoney(customerPrice(prebookResult.previousPrice)?.total, prebookResult.previousPrice.currency)} · Supplier prebook: {formatMoney(customerPrice(prebookResult.price.supplierTotal)?.total, prebookResult.price.supplierTotal.currency)}</p>
                )}
                {prebookResult.cancellationTerms?.map((room, index) => (
                  <p key={index} className="mt-1">{room.name || `Room ${index + 1}`}: {room.refundableTag === "RFN" ? "Refundable" : room.refundableTag === "NRFN" ? "Non-refundable" : "Cancellation terms"}{room.policies?.map((policy) => ` · ${policy.cancelTime ? `until ${policy.cancelTime}` : "penalty applies"}${policy.amount !== null ? ` (${formatMoney(policy.amount, policy.currency)})` : ""}`).join("")}</p>
                ))}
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
                  {plural(adults, "adult")}
                  {children > 0 ? ` · ${plural(children, "child", "children")}` : ""}
                  {" · "}{plural(rooms, "room")} · {plural(nights, "night")}
                </span>
              </div>
            </div>

            {/* Price summary */}
            <div className="flex flex-col gap-3 pt-3 border-t border-border-muted/40">
              <h3 className="font-serif text-base font-semibold text-on-surface">
                Price summary
              </h3>

              {quote ? (
                <>
                  <div className="flex justify-between items-center text-xs text-text-secondary">
                    <span>
                      Room price · {plural(nights, "night")}
                      <span className="block text-[11px]">Taxes included</span>
                    </span>
                    <span className="font-medium text-on-surface">
                      {formatMoney(quote.roomPrice, quote.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs text-text-secondary">
                    <span>Service fee ({quote.percent}%)</span>
                    <span className="font-medium text-on-surface">
                      {formatMoney(quote.serviceFee, quote.currency)}
                    </span>
                  </div>
                </>
              ) : totalAmount === null ? (
                <p className="text-xs text-red-600">
                  Price information is missing. Please select a room again.
                </p>
              ) : null}

              <div className="mt-2 pt-3 bg-surface-sand/60 -mx-5 -mb-5 p-5 rounded-b-2xl">
                <div className="flex justify-between items-baseline">
                  <span className="text-sm font-semibold text-on-surface">
                    Total to pay
                  </span>
                  <span className="font-serif text-xl font-bold text-primary">
                    {formatMoney(totalAmount)}
                  </span>
                </div>

                <p className="text-[11px] text-text-secondary mt-2">
                  {prebookResult
                    ? "Price confirmed with the hotel. This is the full amount you will be charged."
                    : `Includes taxes and our ${SERVICE_FEE_PERCENT}% service fee. The price is confirmed with the hotel before you pay.`}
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
  const { profile, reloadProfile } = useUser();
  // Re-prefill guest details when the signed-in account changes. These are the
  // fields UserContext provides.
  const profileKey = [profile?.email, profile?.fullName, profile?.phone].join(":");

  return <CheckoutForm key={profileKey} profile={profile} onWhatsAppPreferenceSaved={reloadProfile} />;
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div>Loading checkout...</div>}>
      <CheckoutContent />
    </Suspense>
  );
}
