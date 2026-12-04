import "server-only";

import crypto from "node:crypto";
import { AppError } from "@/lib/utils/errors";
import { getOwnedPrebook } from "@/lib/services/booking/prebook.service";
import { getHotelBySupplierId } from "@/lib/db/hotels.repo";
import { createBooking, getBookingByPrebookForUser } from "@/lib/db/bookings.repo";
import { pricingFromStoredResponse, paymentTypesFromStoredResponse, validatePeople } from "@/lib/services/booking/booking-details";

const MAX_BOOKING_AMOUNT = 9999999999.99;

function validatePrice(prebook) {
  const price = pricingFromStoredResponse(prebook.supplier_response);
  const amountPaise = price ? Math.round(price.amount * 100) : NaN;
  if (
    !price ||
    price.currency !== String(prebook.currency ?? "").trim().toUpperCase() ||
    Math.round(Number(prebook.supplier_total) * 100) !== amountPaise ||
    !Number.isSafeInteger(amountPaise) ||
    amountPaise <= 0 ||
    price.amount > MAX_BOOKING_AMOUNT ||
    Math.abs(price.amount * 100 - amountPaise) > 1e-7 ||
    price.currency !== "INR"
  ) {
    throw new AppError("PREBOOK_PRICE_UNVERIFIED", "The reservation price is not valid for payment", 409);
  }
  if (!paymentTypesFromStoredResponse(prebook.supplier_response)?.includes("ACC_CREDIT_CARD")) {
    throw new AppError("PAYMENT_METHOD_UNAVAILABLE", "This reservation does not support the payment method", 409);
  }
  return price;
}

function validateStay(prebook, rooms) {
  const stay = prebook.stay ?? {};
  const checkIn = stay.checkIn;
  const checkOut = stay.checkOut;
  if (
    typeof checkIn !== "string" ||
    typeof checkOut !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(checkIn) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(checkOut) ||
    checkOut <= checkIn ||
    rooms.length < 1 ||
    rooms.length > 10
  ) {
    throw new AppError("INVALID_PREBOOK", "The stored reservation details are incomplete", 409);
  }
  return { checkIn, checkOut };
}

function toPublicBooking(booking) {
  return {
    id: booking.id,
    reference: booking.reference,
    status: booking.status,
    payment_status: booking.payment_status,
    amount: booking.amount,
    currency: booking.currency,
    expires_at: booking.expires_at,
  };
}

export async function createPendingBookingFromPrebook({ user, prebookId, holder: holderInput, guests: guestsInput }) {
  if (!user?.id) throw new AppError("UNAUTHENTICATED", "Please sign in to continue", 401);
  const prebook = await getOwnedPrebook(prebookId, user);

  // A retry for the same owned prebook returns the original local booking.
  const prior = await getBookingByPrebookForUser(prebook.id, user.id);
  if (prior) return { booking: toPublicBooking(prior), created: false };

  if (prebook.status !== "active" || !prebook.expires_at || new Date(prebook.expires_at).getTime() <= Date.now()) {
    throw new AppError("PREBOOK_NOT_BOOKABLE", "This reservation is no longer available to book", 409);
  }
  if (prebook.requires_confirmation && !prebook.confirmed_at) {
    throw new AppError("PREBOOK_NOT_CONFIRMED", "Confirm the supplier changes before booking", 409);
  }

  const snapshot = prebook.snapshot ?? {};
  const rooms = Array.isArray(snapshot.rooms) ? snapshot.rooms : [];
  if (typeof prebook.supplier_prebook_id !== "string" || !prebook.supplier_prebook_id.trim()) {
    throw new AppError("INVALID_PREBOOK", "The supplier reservation reference is missing", 409);
  }
  const price = validatePrice(prebook);
  const { checkIn, checkOut } = validateStay(prebook, rooms);
  const { holder, guests } = validatePeople(holderInput, guestsInput, rooms);
  const hotel = await getHotelBySupplierId(prebook.hotel_supplier_id);
  if (!hotel) throw new AppError("HOTEL_NOT_FOUND", "Hotel details are not available for this reservation", 409);

  const adults = rooms.reduce((sum, room) => sum + Number(room.adults), 0);
  const childrenAges = rooms.flatMap((room) => Array.isArray(room.childrenAges) ? room.childrenAges : []);
  if (!Number.isInteger(adults) || adults < 1 || adults > 30 || childrenAges.some((age) => !Number.isInteger(age) || age < 0 || age > 18)) {
    throw new AppError("INVALID_PREBOOK", "The stored reservation occupancy is invalid", 409);
  }

  const row = {
    reference: `SL-${crypto.randomUUID()}`,
    user_id: user.id,
    hotel_id: hotel.id,
    idempotency_key: `liteapi-book:${prebook.id}`,
    prebook_id: prebook.id,
    room_name: rooms.map((room) => room.name).filter(Boolean).join(", ") || null,
    room_details: rooms,
    supplier_offer_id: snapshot.offerId ?? null,
    supplier_rate_id: null,
    board_name: rooms[0]?.boardName ?? null,
    refundable_tag: rooms[0]?.refundableTag ?? null,
    cancellation_policy: rooms.map((room) => room.policies ?? []),
    check_in: checkIn,
    check_out: checkOut,
    adults,
    children_ages: childrenAges,
    rooms_count: rooms.length,
    holder_first_name: holder.firstName,
    holder_last_name: holder.lastName,
    holder_email: holder.email,
    holder_phone: holder.phone,
    guests,
    amount: price.amount,
    currency: price.currency,
    price_validated_at: prebook.confirmed_at ?? prebook.created_at,
    supplier_prebook_id: prebook.supplier_prebook_id,
    supplier_status: null,
    payment_mode: "ACC_CREDIT_CARD",
    status: "pending_payment",
    payment_status: "unpaid",
    expires_at: prebook.expires_at,
  };

  try {
    const booking = await createBooking(row);
    return { booking: toPublicBooking(booking), created: true };
  } catch (error) {
    if (error?.code !== "DUPLICATE_BOOKING") throw error;
    const existing = await getBookingByPrebookForUser(prebook.id, user.id);
    if (existing) return { booking: toPublicBooking(existing), created: false };
    throw error;
  }
}
