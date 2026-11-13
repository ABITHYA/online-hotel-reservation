import { AppError } from "@/lib/utils/errors";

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