const UNKNOWN_PAYMENT_PREFIX = "staylane:payment-status-unknown:";

// Preserve the selected live offer and search context for checkout display.
// These URL values are informational; payment amounts still come from the server.
export function buildCheckoutQuery(searchContext, selection) {
  const query = new URLSearchParams(searchContext);
  for (const key of ["hotelId", "offerToken", "room", "price", "currency", "taxesAtHotel", "taxesCurrency"]) {
    query.delete(key);
  }
  const values = {
    hotelId: selection?.hotelId,
    offerToken: selection?.offerToken,
    checkIn: selection?.checkIn,
    checkOut: selection?.checkOut,
    adults: selection?.adults,
    rooms: selection?.rooms,
    nationality: selection?.nationality,
    room: selection?.room,
    price: selection?.price?.amount,
    currency: selection?.price?.currency,
  };

  for (const [key, value] of Object.entries(values)) {
    if (value != null && value !== "") query.set(key, String(value));
  }

  const propertyTax = selection?.taxesPayableAtHotel;
  if (propertyTax?.amount != null && Number.isFinite(Number(propertyTax.amount)) && Number(propertyTax.amount) >= 0) {
    query.set("taxesAtHotel", String(propertyTax.amount));
    if (propertyTax.currency) query.set("taxesCurrency", String(propertyTax.currency));
  }

  return query;
}

export function normalizeIndianPhone(value) {
  if (typeof value !== "string") {
    throw new Error("Enter a valid 10-digit Indian mobile number.");
  }

  const input = value.trim();
  if (!input || !/^\+?[0-9().\s-]+$/.test(input)) {
    throw new Error("Enter a valid 10-digit Indian mobile number.");
  }

  let digits = input.replace(/\D/g, "");
  if (input.startsWith("+")) {
    if (!digits.startsWith("91")) {
      throw new Error("Only Indian +91 phone numbers are supported.");
    }
    digits = digits.slice(2);
  } else if (digits.length === 12 && digits.startsWith("91")) {
    digits = digits.slice(2);
  }

  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  if (!/^[6-9]\d{9}$/.test(digits)) {
    throw new Error("Enter a valid 10-digit Indian mobile number, with or without +91.");
  }
  return `+91${digits}`;
}

export function hasUnknownPaymentOutcome(prebookId, storage) {
  if (!prebookId || !storage) return false;
  try {
    return storage.getItem(`${UNKNOWN_PAYMENT_PREFIX}${prebookId}`) === "1";
  } catch {
    return false;
  }
}

export function markUnknownPaymentOutcome(prebookId, storage) {
  if (!prebookId || !storage) return false;
  try {
    storage.setItem(`${UNKNOWN_PAYMENT_PREFIX}${prebookId}`, "1");
    return true;
  } catch {
    return false;
  }
}

export function clearUnknownPaymentOutcome(prebookId, storage) {
  if (!prebookId || !storage) return;
  try {
    storage.removeItem(`${UNKNOWN_PAYMENT_PREFIX}${prebookId}`);
  } catch {
    // The in-memory flow state still protects this page if storage is unavailable.
  }
}

export function canStartPaymentAttempt(flowState, locked, outcomeUnknown) {
  return !locked && !outcomeUnknown && (flowState === "idle" || flowState === "payment_failed");
}

export function canProcessVerificationCallback(started) {
  return started !== true;
}

export function shouldHandleCheckoutFailure(verificationStarted, outcomeUnknown) {
  return verificationStarted !== true && outcomeUnknown !== true;
}

export function findPaidBookingByReference(bookings, reference) {
  if (!Array.isArray(bookings) || typeof reference !== "string" || !reference) return null;
  return bookings.find((booking) => booking?.reference === reference && booking?.paymentStatus === "paid") ?? null;
}

export function buildBookingPayload(holderInput, guestInputs, rooms, whatsappCoordinationConsent = false) {
  const clean = (value) => typeof value === "string" ? value.trim() : "";
  const holder = {
    firstName: clean(holderInput?.firstName),
    lastName: clean(holderInput?.lastName),
    email: clean(holderInput?.email).toLowerCase(),
    phone: clean(holderInput?.phone),
  };
  if (!holder.firstName || !holder.lastName || !/^\S+@\S+\.\S+$/.test(holder.email)) {
    throw new Error("Enter a valid holder name, email, and phone number.");
  }
  holder.phone = normalizeIndianPhone(holder.phone);
  if (!Array.isArray(rooms) || rooms.length < 1 || !Array.isArray(guestInputs) || guestInputs.length !== rooms.length) {
    throw new Error("Enter one primary guest for every reserved room.");
  }

  const guests = guestInputs.map((input, index) => {
    const room = rooms[index];
    const rawOccupancyNumber = room?.occupancyNumber;
    const occupancyNumber = Number(rawOccupancyNumber);
    const firstName = clean(input?.firstName);
    const lastName = clean(input?.lastName);
    const email = clean(input?.email).toLowerCase();
    const occupancyHasValidType = typeof rawOccupancyNumber === "number" || (typeof rawOccupancyNumber === "string" && /^\d+$/.test(rawOccupancyNumber));
    if (!occupancyHasValidType || !Number.isSafeInteger(occupancyNumber) || occupancyNumber < 1) {
      throw new Error(`Room ${index + 1} is missing a valid room number. Please refresh the reservation.`);
    }
    if (!firstName || !lastName || !/^\S+@\S+\.\S+$/.test(email)) {
      throw new Error(`Enter a valid primary guest for room ${index + 1}.`);
    }
    if (guestInputs.slice(0, index).some((prior, priorIndex) => Number(rooms[priorIndex]?.occupancyNumber) === occupancyNumber)) {
      throw new Error("Each room must have a different occupancy number.");
    }
    return { occupancyNumber, firstName, lastName, email };
  });

  return { holder, guests, whatsappCoordinationConsent: whatsappCoordinationConsent === true };
}

export function readApiResult(response, body, fallback) {
  const data = body?.data ?? body;
  if (!response?.ok || body?.success === false) {
    throw new Error(body?.error?.message || body?.message || fallback);
  }
  return data;
}

export function getCheckoutResultState(payment) {
  if (payment?.verified === false) return "payment_failed";
  if (payment?.verified !== true) return "payment_status_unknown";
  const status = payment?.supplierBooking?.status;
  if (status === "confirmed") return "booking_confirmed";
  if (status === "needs_review") return "needs_review";
  return "supplier_pending";
}
