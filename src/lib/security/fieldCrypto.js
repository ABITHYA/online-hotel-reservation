
import "server-only";
import crypto from "node:crypto";
import { AppError } from "@/lib/utils/errors";

const VERSION = "v1";
const b64 = (buf) => Buffer.from(buf).toString("base64url");

function masterKey() {
  const key = process.env.FIELD_ENCRYPTION_KEY
    ? Buffer.from(process.env.FIELD_ENCRYPTION_KEY, "base64")
    : null;

  if (!key || key.length !== 32) {
    throw new AppError(
      "CONFIG_MISSING",
      "FIELD_ENCRYPTION_KEY is not set or is not 32 bytes of base64",
      500
    );
  }

  return key;
}

// One master key, two derived keys: one for encryption, one for lookup hashes
function subKey(label) {
  return Buffer.from(
    crypto.hkdfSync(
      "sha256",
      masterKey(),
      Buffer.alloc(0),
      `hotel-booking:${label}`,
      32
    )
  );
}

// AES-256-GCM. AAD binds the value to its row and column.
export function encryptField(plaintext, aad) {
  if (typeof plaintext !== "string" || plaintext === "") {
    throw new AppError("INTERNAL_ERROR", "Nothing to encrypt", 500);
  }

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", subKey("enc"), iv);

  cipher.setAAD(Buffer.from(aad));

  const ciphertext = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final()
  ]);

  return [
    VERSION,
    b64(iv),
    b64(cipher.getAuthTag()),
    b64(ciphertext)
  ].join(".");
}

export function decryptField(payload, aad) {
  const fail = () =>
    new AppError("DECRYPT_FAILED", "Stored data could not be read", 500);

  const key = subKey("enc");

  if (typeof payload !== "string") throw fail();

  const parts = payload.split(".");
  if (parts.length !== 4 || parts[0] !== VERSION) throw fail();

  try {
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      key,
      Buffer.from(parts[1], "base64url")
    );

    decipher.setAAD(Buffer.from(aad));
    decipher.setAuthTag(Buffer.from(parts[2], "base64url"));

    return Buffer.concat([
      decipher.update(Buffer.from(parts[3], "base64url")),
      decipher.final()
    ]).toString("utf8");
  } catch {
    throw fail();
  }
}

// HMAC-SHA256: allows lookup without storing the original value
export function hashField(value) {
  return crypto
    .createHmac("sha256", subKey("hash"))
    .update(String(value))
    .digest("hex");
}
