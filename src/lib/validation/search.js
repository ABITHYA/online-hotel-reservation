import { AppError } from "@/lib/utils/errors";

// ---------- Destination query (Phase 4.2, unchanged) ----------

// Letters (any language), numbers, spaces and common place-name punctuation
const QUERY_RE = /^[\p{L}\p{N}\s,.'’()&\/-]+$/u;

export function validateDestinationQuery(value) {
  const q = typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
  if (q.length < 2 || q.length > 100 || !QUERY_RE.test(q)) {
    throw new AppError("VALIDATION_ERROR", "Invalid input", 400, {
      q: "Enter 2 to 100 characters: letters, numbers, spaces and , . ' ( ) & / -",
    });
  }
  return q;
}

// ---------- Hotel search (Phase 4.3) ----------

const DAY_MS = 24 * 60 * 60 * 1000;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const PLACE_ID_RE = /^[\w-]{5,300}$/;

const MAX_ROOMS = 4;
const MAX_ADULTS_PER_ROOM = 6;
const MAX_CHILDREN_PER_ROOM = 4;
const MAX_CHILD_AGE = 17;
const MAX_NIGHTS = 30;
const MAX_ADVANCE_DAYS = 365;

// Strict YYYY-MM-DD that is also a real calendar date (rejects 2026-02-30)
function parseDate(value) {
  if (typeof value !== "string" || !DATE_RE.test(value)) return null;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const valid =
    date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
  return valid ? date : null;
}

// "Today" in India, since the site serves Indian customers
function todayIST() {
  const text = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  return parseDate(text);
}

function validateRooms(value, details) {
  if (!Array.isArray(value) || value.length < 1 || value.length > MAX_ROOMS) {
    details.rooms = `Provide 1 to ${MAX_ROOMS} rooms`;
    return null;
  }

  const rooms = [];
  value.forEach((room, i) => {
    const adults = room?.adults;
    const children = room?.children === undefined ? [] : room.children;

    if (!Number.isInteger(adults) || adults < 1 || adults > MAX_ADULTS_PER_ROOM) {
      details[`rooms[${i}].adults`] = `Adults must be a whole number from 1 to ${MAX_ADULTS_PER_ROOM}`;
    } else if (
      !Array.isArray(children) ||
      children.length > MAX_CHILDREN_PER_ROOM ||
      children.some((age) => !Number.isInteger(age) || age < 0 || age > MAX_CHILD_AGE)
    ) {
      details[`rooms[${i}].children`] =
        `Children must be up to ${MAX_CHILDREN_PER_ROOM} ages, each 0 to ${MAX_CHILD_AGE}`;
    } else {
      rooms.push({ adults, children });
    }
  });

  return rooms.length === value.length ? rooms : null;
}

// Only the fields below are read; anything else the client sends (price, currency, status) is ignored
export function validateSearchInput(body) {
  const details = {};

  const placeId = typeof body.placeId === "string" ? body.placeId.trim() : "";
  const hotelIds = body.hotelIds === undefined ? [] : body.hotelIds;
  if (!Array.isArray(hotelIds) || hotelIds.length > 20 || hotelIds.some((id) => typeof id !== "string" || !/^[\w-]{1,64}$/.test(id.trim()))) {
    details.hotelIds = "Provide up to 20 valid hotel IDs";
  }
  const validHotelIds = Array.isArray(hotelIds) ? [...new Set(hotelIds.map((id) => typeof id === "string" ? id.trim() : ""))] : [];
  // "All stays": a whole-country search, used when no destination is chosen
  const countryCode = typeof body.countryCode === "string" ? body.countryCode.trim().toUpperCase() : "";
  if (body.countryCode !== undefined && !/^[A-Z]{2}$/.test(countryCode)) {
    details.countryCode = "Use a 2-letter country code, for example IN";
  }
  const modes = [placeId !== "", validHotelIds.length > 0, countryCode !== ""].filter(Boolean).length;
  if (modes !== 1 || (placeId && !PLACE_ID_RE.test(placeId))) {
    details.placeId = "Provide either a valid destination, hotel IDs or a country";
  }

  const checkInDate = parseDate(body.checkIn);
  const checkOutDate = parseDate(body.checkOut);
  if (!checkInDate) details.checkIn = "Use the format YYYY-MM-DD";
  if (!checkOutDate) details.checkOut = "Use the format YYYY-MM-DD";

  if (checkInDate && checkOutDate) {
    const today = todayIST();
    const nights = Math.round((checkOutDate - checkInDate) / DAY_MS);
    if (checkInDate < today) details.checkIn = "Check-in cannot be in the past";
    else if ((checkInDate - today) / DAY_MS > MAX_ADVANCE_DAYS) {
      details.checkIn = `Check-in must be within ${MAX_ADVANCE_DAYS} days`;
    }
    if (nights < 1) details.checkOut = "Check-out must be after check-in";
    else if (nights > MAX_NIGHTS) details.checkOut = `Stays are limited to ${MAX_NIGHTS} nights`;
  }

  const rooms = validateRooms(body.rooms, details);

  let nationality = "IN";
  if (body.nationality !== undefined) {
    const value = typeof body.nationality === "string" ? body.nationality.trim().toUpperCase() : "";
    if (/^[A-Z]{2}$/.test(value)) nationality = value;
    else details.nationality = "Use a 2-letter country code, for example IN";
  }

  const page = body.page === undefined ? 1 : body.page;
  const limit = body.limit === undefined ? 20 : body.limit;
  if (!Number.isInteger(page) || page < 1 || page > 1000) details.page = "Page must be a whole number from 1";
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) details.limit = "Limit must be 1 to 50";

  if (Object.keys(details).length) {
    throw new AppError("VALIDATION_ERROR", "Invalid input", 400, details);
  }

  return {
    search: {
      ...(PLACE_ID_RE.test(placeId) ? { placeId } : countryCode ? { countryCode } : { hotelIds: validHotelIds }),
      checkIn: body.checkIn,
      checkOut: body.checkOut,
      rooms,
      nationality,
    },
    page,
    limit,
  };
}
