import { AppError } from "@/lib/utils/errors";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const asString = (v) => (typeof v === "string" ? v : null);
const byteLength = (s) => new TextEncoder().encode(s).length;

function normalizeEmail(value, details) {
  const email = asString(value)?.trim().toLowerCase();
  if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
    details.email = "A valid email is required";
    return null;
  }
  return email;
}

function throwIfInvalid(details) {
  if (Object.keys(details).length) {
    throw new AppError("VALIDATION_ERROR", "Invalid input", 400, details);
  }
}

export function validateSignup(body) {
  const details = {};
  const email = normalizeEmail(body.email, details);

  const password = asString(body.password);
  // bcrypt (used by Supabase) only uses the first 72 bytes
  if (!password || password.length < 8 || byteLength(password) > 72) {
    details.password = "Password must be 8 to 72 characters";
  }

  let fullName = "";
  if (body.fullName !== undefined) {
    const name = asString(body.fullName)?.trim();
    if (name === undefined || name === null || name.length > 100) {
      details.fullName = "Full name must be text up to 100 characters";
    } else {
      fullName = name;
    }
  }

  throwIfInvalid(details);
  return { email, password, fullName };
}

export function validateLogin(body) {
  const details = {};
  const email = normalizeEmail(body.email, details);

  const password = asString(body.password);
  if (!password || password.length > 128) {
    details.password = "Password is required";
  }

  throwIfInvalid(details);
  return { email, password };
}