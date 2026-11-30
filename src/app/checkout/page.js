"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Footer from "@/components/layout/Footer";
import { useUser } from "@/context/UserContext";

function CheckoutContent() {
  const { profile } = useUser();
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

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const [specialRequestsOpen, setSpecialRequestsOpen] = useState(false);
  const [specialNotes, setSpecialNotes] = useState("");
  const [whatsappCoord, setWhatsappCoord] = useState(true);

  useEffect(() => {
    if (profile) {
      setFirstName(profile.firstName || "");
      setLastName(profile.lastName || "");
      setEmail(profile.email || "");
      setPhone(profile.phone?.replace(/^\+91\s*/, "") || "");
    }
  }, [profile]);

  // Fetch actual hotel details
  useEffect(() => {
    if (!hotelId) {
      setHotelError("Hotel information is missing. Please select a hotel again.");
      setHotelLoading(false);
      return;
    }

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

  // Create a temporary reservation through the existing backend API
  const handleBooking = async (event) => {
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

      const result = await response.json();
      const data = result.data ?? result;

      if (!response.ok || result.success === false) {
        throw new Error(
          result.message ||
          result.error?.message ||
          "Unable to hold this reservation."
        );
      }

      if (!data.prebook) {
        throw new Error("The booking service returned no reservation details.");
      }

      setPrebookResult(data.prebook);
    } catch (error) {
      setPrebookError(
        error.message ||
        "Pre-booking failed. Please sign in and try again."
      );
    } finally {
      setPrebooking(false);
    }
  };

  const isVerified = profile?.verification?.status === "verified";

  if (hotelLoading) {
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
          {hotelError || "Hotel details are unavailable."}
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
          {isVerified && (
            <div className="p-3.5 bg-badge-green-subtle rounded-2xl text-xs text-secondary border border-secondary/20">
              <span className="material-symbols-outlined text-[18px] align-middle mr-2">
                verified_user
              </span>
              Booking as{" "}
              <strong>
                {profile.firstName} {profile.lastName}
              </strong>
            </div>
          )}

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

            <p className="text-sm text-text-secondary">
              Secure payment will be available through the integrated payment
              gateway.
            </p>

            <div className="p-3 rounded-xl bg-surface-sand/60 text-xs text-text-secondary">
              Your card details should be entered only in the payment
              provider's secure checkout. Do not enter card numbers or CVV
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
                    type="text"
                    value={firstName}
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
              onClick={handleBooking}
              disabled={prebooking || !offerToken || !validPrice || nights <= 0 || Boolean(prebookResult)}
              className="w-full h-14 rounded-2xl font-semibold text-sm shadow-md bg-primary hover:bg-primary-hover text-white disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {prebooking
                ? "Checking availability..."
                : prebookResult
                ? "Reservation temporarily held"
                : "Hold this room"}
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
                <p className="mt-2">
                  Payment is not connected yet. Do not treat this temporary hold as a confirmed booking.
                </p>
              </div>
            )}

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

              {validPrice ? (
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

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div>Loading checkout...</div>}>
      <CheckoutContent />
    </Suspense>
  );
}
