import "server-only";
import crypto from "node:crypto";
import { AppError } from "@/lib/utils/errors";

const VERSION = "v1";
const MAX_TOKEN_LENGTH = 12000;

// Provisional lifetimes. Phase 8 will check them against LiteAPI's real prebook behaviour.
export const LISTED_TTL_SECONDS = 15 * 60;
export const VALIDATED_TTL_SECONDS = 5 * 60;

function getSecret() {
  const secret = process.env.OFFER_TOKEN_SECRET;
  if (!secret || secret.length < 32) {
    throw new AppError("CONFIG_MISSING", "OFFER_TOKEN_SECRET is not set or is shorter than 32 characters", 500);
  }
  return secret;
}

const sign = (data, secret) => crypto.createHmac("sha256", secret).update(data).digest("base64url");

const invalid = () =>
  new AppError("INVALID_OFFER_TOKEN", "This offer is not valid. Please search again", 400);

// The token is readable by the browser (it only contains offer terms and prices) but cannot be altered.
export function signOfferToken(payload, { ttlSeconds, now = Date.now() }) {
  const secret = getSecret();
  const iat = Math.floor(now / 1000);
  const body = Buffer.from(
    JSON.stringify({ ...payload, v: 1, iat, exp: iat + ttlSeconds })
  ).toString("base64url");
  const data = `${VERSION}.${body}`;
  return `${data}.${sign(data, secret)}`;
}

export function verifyOfferToken(token, { now = Date.now() } = {}) {
  const secret = getSecret();
  if (typeof token !== "string" || token.length > MAX_TOKEN_LENGTH) throw invalid();

  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== VERSION) throw invalid();
  const [version, body, signature] = parts;

  const expected = Buffer.from(sign(`${version}.${body}`, secret));
  const given = Buffer.from(signature);
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) throw invalid();

  let payload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    throw invalid();
  }
  if (!payload || typeof payload !== "object" || typeof payload.exp !== "number") throw invalid();

  if (Math.floor(now / 1000) >= payload.exp) {
    throw new AppError("OFFER_EXPIRED", "This price is no longer current. Please search again", 409);
  }
  return payload;
}