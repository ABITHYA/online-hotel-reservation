
import { AppError } from "@/lib/utils/errors";

const HOTEL_ID_RE = /^[\w-]{1,64}$/;

export function validateHotelId(value) {
  const hotelId = typeof value === "string" ? value.trim() : "";

  if (!HOTEL_ID_RE.test(hotelId)) {
    throw new AppError("VALIDATION_ERROR", "Invalid input", 400, {
      hotelId: "A valid hotel id is required",
    });
  }

  return hotelId;
}