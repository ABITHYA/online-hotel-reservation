import "server-only";

import { AppError } from "@/lib/utils/errors";
import { getLiteapiConfig } from "@/lib/services/liteapi/config";
import { liteapiRequest } from "@/lib/services/liteapi/client";
import { getOwnedPrebook } from "@/lib/services/booking/prebook.service";
import { getBookingForUser, transitionBooking, updateSupplierBooking } from "@/lib/db/bookings.repo";
import { runSupplierBookingFlow } from "@/lib/services/booking/supplier-booking-flow.mjs";
import {
  getLatestBookingSupplierPayload,
  insertBookingSupplierPayload,
} from "@/lib/db/bookingSupplierPayloads.repo";
import { transitionPrebook } from "@/lib/db/prebooks.repo";
import { validateGuestRoomMapping } from "@/lib/services/booking/guest-room-mapping.mjs";

const cleanText = (value, max) =>
  typeof value === "string" && value.trim() && value.trim().length <= max
    ? value.trim()
    : null;

const validEmail = (value) =>
  typeof value === "string" &&
  value.length <= 254 &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

function paymentTypesFromStoredResponse(value, depth = 0) {
  if (!value || typeof value !== "object" || depth > 8) return null;
  if (Array.isArray(value.paymentTypes)) return value.paymentTypes;
  for (const child of Object.values(value)) {
    const found = paymentTypesFromStoredResponse(child, depth + 1);
    if (found) return found;
  }
  return null;
}

function pricingFromStoredResponse(value) {
  const data = value?.data ?? value;
  const amount = Number(data?.price);
  const currency = typeof data?.currency === "string" ? data.currency.trim().toUpperCase() : "";
  if (!Number.isFinite(amount) || amount < 0 || !/^[A-Z]{3}$/.test(currency)) return null;
  return { amount, currency };
}

function validatePeople(holderInput, guestsInput, rooms) {
  const holder = {
    firstName: cleanText(holderInput?.firstName, 100),
    lastName: cleanText(holderInput?.lastName, 100),
    email: typeof holderInput?.email === "string" ? holderInput.email.trim().toLowerCase() : "",
    phone: typeof holderInput?.phone === "string" ? holderInput.phone.trim() : "",
  };

  if (
    !holder.firstName ||
    !holder.lastName ||
    !validEmail(holder.email) ||
    !/^[+0-9() -]{7,24}$/.test(holder.phone) ||
    (holder.phone.match(/\d/g) ?? []).length < 7 ||
    (holder.phone.match(/\d/g) ?? []).length > 15
  ) {
    throw new AppError("INVALID_HOLDER", "Enter a valid holder name, email, and phone", 400);
  }

  if (!Array.isArray(guestsInput) || !guestsInput.length || guestsInput.length > 30) {
    throw new AppError("INVALID_GUESTS", "Guest details are required", 400);
  }

  validateGuestRoomMapping(guestsInput, rooms);

  const guests = guestsInput.map((guest) => {
    const occupancyNumber = Number(guest?.occupancyNumber);
    const firstName = cleanText(guest?.firstName, 100);
    const lastName = cleanText(guest?.lastName, 100);
    const email = typeof guest?.email === "string" ? guest.email.trim().toLowerCase() : "";

    if (
      !firstName ||
      !lastName ||
      !validEmail(email)
    ) {
      throw new AppError("INVALID_GUESTS", "Enter valid guest names and email addresses", 400);
    }

    return { occupancyNumber, firstName, lastName, email };
  });

  return { holder, guests };
}

function publicResult(booking, confirmation = null) {
  const confirmed = booking.status === "confirmed";
  return {
    booking: {
      reference: booking.reference,
      status: booking.status,
      supplierStatus: booking.supplier_status,
      supplierBookingId: booking.supplier_booking_id,
      confirmation: confirmed
        ? {
            bookingId: confirmation?.bookingId ?? null,
            hotelConfirmationCode: confirmation?.hotelConfirmationCode ?? null,
          }
        : null,
    },
    pending: booking.status === "confirming" || booking.status === "needs_review",
  };
}

function safeConfirmationPayload(data) {
  return {
    bookingId: data.bookingId,
    status: data.status,
    supplierBookingId: data.supplierBookingId,
    hotelConfirmationCode: data.hotelConfirmationCode ?? null,
    checkin: data.checkin ?? null,
    checkout: data.checkout ?? null,
    price: data.price ?? null,
    currency: data.currency ?? null,
  };
}

async function resolveExisting(booking) {
  const confirmation = booking.status === "confirmed"
    ? await getLatestBookingSupplierPayload(booking.id, "book_response")
    : null;
  return publicResult(booking, confirmation);
}

export async function createSupplierBooking({ user, bookingId }) {
  const booking = await getBookingForUser(bookingId, user?.id);
  if (!booking) throw new AppError("BOOKING_NOT_FOUND", "Booking not found", 404);
  if (booking.payment_status !== "paid") {
    throw new AppError("PAYMENT_NOT_VERIFIED", "Customer payment must be verified first", 409);
  }

  if (booking.status !== "payment_verified") {
    if (["confirming", "confirmed", "needs_review"].includes(booking.status)) {
      return resolveExisting(booking);
    }
    throw new AppError("BOOKING_NOT_PAYABLE", "Booking is not ready for supplier confirmation", 409);
  }

  const moveToReview = async (from, note, failureReason) => {
    const updated = await transitionBooking(booking.id, from, "needs_review", { note, failureReason });
    return resolveExisting(updated ?? { ...booking, status: "needs_review" });
  };

  if (booking.expires_at && new Date(booking.expires_at).getTime() <= Date.now()) {
    return moveToReview("payment_verified", "Paid booking expired before supplier confirmation", "Supplier hold expired after payment");
  }
  if (!booking.prebook_id) {
    return moveToReview("payment_verified", "Paid booking has no supplier prebook", "Missing supplier prebook");
  }

  const prebook = await getOwnedPrebook(booking.prebook_id, user);
  if (prebook.status !== "active" || !prebook.expires_at || new Date(prebook.expires_at).getTime() <= Date.now()) {
    return moveToReview("payment_verified", "Supplier prebook is no longer active after payment", "Supplier prebook expired or changed");
  }
  if (prebook.requires_confirmation && !prebook.confirmed_at) {
    return moveToReview("payment_verified", "Supplier changes were not confirmed before payment", "Supplier prebook terms were not confirmed");
  }

  let config;
  try {
    config = getLiteapiConfig();
  } catch {
    return moveToReview("payment_verified", "Supplier configuration is unavailable after payment", "Supplier configuration unavailable");
  }
  if (config.mode !== "sandbox" || !config.bookBaseUrl) {
    return moveToReview("payment_verified", "Supplier booking is not available in this environment", "Supplier booking configuration is unavailable");
  }

  const paymentTypes = paymentTypesFromStoredResponse(prebook.supplier_response);
  const validatedPrice = pricingFromStoredResponse(prebook.supplier_response);
  if (
    !paymentTypes?.includes("ACC_CREDIT_CARD") ||
    !validatedPrice ||
    validatedPrice.currency !== String(booking.currency ?? "").trim().toUpperCase() ||
    Math.round(validatedPrice.amount * 100) !== Math.round(Number(booking.amount) * 100) ||
    validatedPrice.currency !== String(prebook.currency ?? "").trim().toUpperCase() ||
    Math.round(validatedPrice.amount * 100) !== Math.round(Number(prebook.supplier_total) * 100) ||
    !prebook.supplier_prebook_id
  ) {
    return moveToReview("payment_verified", "Supplier prebook details do not match the paid booking", "Supplier prebook mismatch after payment");
  }

  const snapshot = prebook.snapshot ?? {};
  const rooms = Array.isArray(snapshot.rooms) ? snapshot.rooms : [];
  let holder;
  let guests;
  try {
    ({ holder, guests } = validatePeople({
      firstName: booking.holder_first_name,
      lastName: booking.holder_last_name,
      email: booking.holder_email,
      phone: booking.holder_phone,
    }, booking.guests, rooms));
  } catch {
    return moveToReview("payment_verified", "Saved guest details failed supplier validation", "Invalid stored guest details");
  }

  const result = await runSupplierBookingFlow({
    booking,
    userId: user.id,
    claim: async () => transitionBooking(booking.id, "payment_verified", "confirming", {
      note: "Verified payment; supplier booking started",
    }),
    loadBooking: () => getBookingForUser(booking.id, user.id),
    callSupplier: async () => {
      const consumed = await transitionPrebook(prebook.id, "active", "consumed", {
        transaction_id_enc: null,
      });
      if (!consumed) throw new Error("Supplier prebook state changed before submission");
      return liteapiRequest({
        service: "book",
        method: "POST",
        path: "/rates/book",
        body: {
          prebookId: prebook.supplier_prebook_id,
          clientReference: booking.reference,
          holder: { firstName: holder.firstName, lastName: holder.lastName, email: holder.email, phone: holder.phone },
          guests,
          payment: { method: "ACC_CREDIT_CARD" },
        },
        timeoutMs: 30000,
      });
    },
    storeResponse: (data) => insertBookingSupplierPayload({
      booking_id: booking.id,
      kind: "book_response",
      payload: safeConfirmationPayload(data && typeof data === "object" ? data : {}),
    }),
    updateSupplier: (data) => updateSupplierBooking(booking.id, {
      supplier_status: data.status,
      supplier_booking_id: data.supplierBookingId,
      supplier_confirmed_at: new Date().toISOString(),
      supplier_last_error: null,
    }),
    confirmBooking: () => transitionBooking(booking.id, "confirming", "confirmed", {
      note: "LiteAPI sandbox booking confirmed after verified payment",
    }),
    markNeedsReview: async ({ reason, data }) => {
      if (!data) {
        await insertBookingSupplierPayload({
          booking_id: booking.id,
          kind: "book_error",
          payload: { outcome: "unknown", code: "SUPPLIER_OUTCOME_UNCERTAIN" },
        }).catch(() => null);
      }
      const updated = await transitionBooking(booking.id, "confirming", "needs_review", {
        note: reason,
        failureReason: reason,
      });
      return updated ?? getBookingForUser(booking.id, user.id);
    },
  });

  return publicResult(result.booking ?? await getBookingForUser(booking.id, user.id),
    result.state === "confirmed" ? safeConfirmationPayload(result.confirmation) : null);
}
