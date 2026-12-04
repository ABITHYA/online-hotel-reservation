import { AppError } from "@/lib/utils/errors";
import { validateGuestRoomMapping } from "@/lib/services/booking/guest-room-mapping.mjs";

export const cleanText = (value, max) =>
  typeof value === "string" && value.trim() && value.trim().length <= max
    ? value.trim()
    : null;

const validEmail = (value) =>
  typeof value === "string" &&
  value.length <= 254 &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

const validPhone = (value) =>
  typeof value === "string" &&
  /^[+0-9() -]{7,24}$/.test(value.trim()) &&
  (value.match(/\d/g) ?? []).length >= 7 &&
  (value.match(/\d/g) ?? []).length <= 15;

export function paymentTypesFromStoredResponse(value, depth = 0) {
  if (!value || typeof value !== "object" || depth > 8) return null;
  if (Array.isArray(value.paymentTypes)) return value.paymentTypes;
  for (const child of Object.values(value)) {
    const found = paymentTypesFromStoredResponse(child, depth + 1);
    if (found) return found;
  }
  return null;
}

export function pricingFromStoredResponse(value) {
  const data = value?.data ?? value;
  const amount = Number(data?.price);
  const currency = typeof data?.currency === "string" ? data.currency.trim().toUpperCase() : "";
  if (!Number.isFinite(amount) || amount < 0 || !/^[A-Z]{3}$/.test(currency)) return null;
  return { amount, currency };
}

export function validatePeople(holderInput, guestsInput, rooms) {
  const holder = {
    firstName: cleanText(holderInput?.firstName, 100),
    lastName: cleanText(holderInput?.lastName, 100),
    email: typeof holderInput?.email === "string" ? holderInput.email.trim().toLowerCase() : "",
    phone: typeof holderInput?.phone === "string" ? holderInput.phone.trim() : "",
  };

  if (!holder.firstName || !holder.lastName || !validEmail(holder.email) || !validPhone(holder.phone)) {
    throw new AppError("INVALID_HOLDER", "Enter a valid holder name, email, and phone", 400);
  }

  if (!Array.isArray(guestsInput) || !guestsInput.length || guestsInput.length > 30) {
    throw new AppError("INVALID_GUESTS", "Guest details are required", 400);
  }

  try {
    validateGuestRoomMapping(guestsInput, rooms);
  } catch (error) {
    throw new AppError(error.code ?? "INVALID_GUESTS", error.message, error.code === "INVALID_PREBOOK" ? 409 : 400);
  }

  const guests = guestsInput.map((guest) => {
    const occupancyNumber = Number(guest?.occupancyNumber);
    const firstName = cleanText(guest?.firstName, 100);
    const lastName = cleanText(guest?.lastName, 100);
    const email = typeof guest?.email === "string" ? guest.email.trim().toLowerCase() : "";

    if (!firstName || !lastName || !validEmail(email)) {
      throw new AppError("INVALID_GUESTS", "Enter valid guest names and email addresses", 400);
    }

    return { occupancyNumber, firstName, lastName, email };
  });

  return { holder, guests };
}

export function safeConfirmationPayload(data) {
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
