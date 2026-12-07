
import { AppError } from "@/lib/utils/errors";

export const SORT_OPTIONS = ["price_asc", "price_desc", "rating_desc", "stars_desc"];

const isNumber = (v) => typeof v === "number" && Number.isFinite(v);

// Unknown filter keys are ignored. Returns only validated values.
export function validateListingOptions(body) {
  const details = {};
  const filters = {};
  const raw = body.filters;

  if (raw !== undefined) {
    if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
      details.filters = "Filters must be an object";
    } else {
      if (raw.minStars !== undefined) {
        if (Number.isInteger(raw.minStars) && raw.minStars >= 1 && raw.minStars <= 5) {
          filters.minStars = raw.minStars;
        } else {
          details["filters.minStars"] = "Use a whole number from 1 to 5";
        }
      }

      if (raw.minRating !== undefined) {
        if (isNumber(raw.minRating) && raw.minRating >= 0 && raw.minRating <= 10) {
          filters.minRating = raw.minRating;
        } else {
          details["filters.minRating"] = "Use a number from 0 to 10";
        }
      }

      for (const key of ["minPrice", "maxPrice"]) {
        if (raw[key] !== undefined) {
          if (isNumber(raw[key]) && raw[key] >= 0 && raw[key] <= 10_000_000) {
            filters[key] = raw[key];
          } else {
            details[`filters.${key}`] = "Use a number from 0 to 10000000";
          }
        }
      }

      if (
        filters.minPrice !== undefined &&
        filters.maxPrice !== undefined &&
        filters.minPrice > filters.maxPrice
      ) {
        details["filters.maxPrice"] = "maxPrice must be at least minPrice";
      }

      if (raw.refundableOnly !== undefined) {
        if (typeof raw.refundableOnly === "boolean") {
          if (raw.refundableOnly) filters.refundableOnly = true;
        } else {
          details["filters.refundableOnly"] = "Use true or false";
        }
      }
    }
  }

  let sort = "price_asc";
  if (body.sort !== undefined) {
    if (SORT_OPTIONS.includes(body.sort)) sort = body.sort;
    else details.sort = `Sort must be one of: ${SORT_OPTIONS.join(", ")}`;
  }

  if (Object.keys(details).length) {
    throw new AppError("VALIDATION_ERROR", "Invalid input", 400, details);
  }

  return { filters, sort };
}
