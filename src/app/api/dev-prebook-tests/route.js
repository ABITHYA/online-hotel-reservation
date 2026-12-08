import { signOfferToken, verifyOfferToken } from "@/lib/security/offerToken";
import { encryptField, decryptField, hashField } from "@/lib/security/fieldCrypto";
import {
  readPath, findString, sanitizeResponse, normalizePrebookResponse, comparePrebookTerms, checkValidatedToken,
} from "@/lib/services/liteapi/prebook";
import { validatePrebookInput, validateUuid } from "@/lib/validation/prebook";
import { assertSameOrigin, parseJson } from "@/lib/security/request";
import { AppError } from "@/lib/utils/errors";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

const notFound = () => Response.json({ success: false, error: { code: "NOT_FOUND", message: "Not found" } }, { status: 404 });

function codeOf(fn) {
  try { fn(); return "NO_ERROR"; } catch (e) { return e?.code ?? "UNKNOWN"; }
}

const snapshot = { offerId: "O1", rooms: [], price: { supplierTotal: { amount: 1000, currency: "INR" } } };
const validated = { kind: "validated", hotelId: "lp1", stay: { rooms: [] }, snapshot };

export async function GET() {
  if (process.env.NODE_ENV === "production") return notFound();
  const results = [];
  const check = (name, pass, detail = null) => results.push({ name, pass: Boolean(pass), detail });

  try {
    const aad = "prebooks|transaction_id|row-1";
    const enc = encryptField("txn-SECRET-123", aad);
    check("crypto: round trip", decryptField(enc, aad) === "txn-SECRET-123");
    check("crypto: ciphertext hides the value", !enc.includes("txn-SECRET-123") && enc.startsWith("v1."));
    check("crypto: random IV, so two encryptions differ", encryptField("txn-SECRET-123", aad) !== enc);
    const parts = enc.split(".");
    parts[3] = parts[3].slice(0, -1) + (parts[3].endsWith("A") ? "B" : "A");
    check("crypto: tampered ciphertext is rejected", codeOf(() => decryptField(parts.join("."), aad)) === "DECRYPT_FAILED");
    check("crypto: a different row/column (AAD) is rejected", codeOf(() => decryptField(enc, "prebooks|transaction_id|row-2")) === "DECRYPT_FAILED");
    check("crypto: hash is stable and value-specific", hashField("a") === hashField("a") && hashField("a") !== hashField("b") && hashField("a").length === 64);

    const fixture = { data: { prebookId: "pb-1", transactionId: "tx-1", secretKey: "sk-1", price: 100, currency: "INR", nested: { clientSecret: "cs-1", keep: 5 } } };
    const clean = sanitizeResponse(fixture);
    check("sanitize: removes secretKey, transactionId and secrets anywhere",
      !JSON.stringify(clean).includes("sk-1") && !JSON.stringify(clean).includes("tx-1") && !JSON.stringify(clean).includes("cs-1") && clean.data.nested.keep === 5);
    check("findString: finds a nested key", findString(fixture, "prebookId") === "pb-1");
    const n = normalizePrebookResponse(fixture);
    check("normalize: extracts ids and verified price terms while keeping secrets out of the stored copy",
      n.prebookId === "pb-1" && n.transactionId === "tx-1" && n.secretKey === "sk-1" && !JSON.stringify(n.sanitized).includes("sk-1") && n.terms?.total === 100 && n.terms?.currency === "INR");
    check("normalize: an error object in a 200 body is OFFER_UNAVAILABLE", codeOf(() => normalizePrebookResponse({ error: { code: 2001 } })) === "OFFER_UNAVAILABLE");
    check("normalize: no prebookId is SUPPLIER_INVALID_RESPONSE", codeOf(() => normalizePrebookResponse({ data: {} })) === "SUPPLIER_INVALID_RESPONSE");
    check("normalize: non-object is SUPPLIER_INVALID_RESPONSE", codeOf(() => normalizePrebookResponse("x")) === "SUPPLIER_INVALID_RESPONSE");
    check("readPath: dotted and indexed paths", readPath({ a: { b: [{ c: 7 }] } }, "a.b[0].c") === 7 && readPath({}, "x.y") === undefined);
    const wired = normalizePrebookResponse({ data: { prebookId: "p", price: 1000, currency: "INR" } });
    check("normalize: reads the verified price and currency paths", wired.terms?.total === 1000 && wired.terms?.currency === "INR");
    check("normalize: missing or invalid price terms fail closed",
      codeOf(() => normalizePrebookResponse({ data: { prebookId: "p", price: "1000", currency: "INR" } })) === "SUPPLIER_INVALID_RESPONSE" &&
      codeOf(() => normalizePrebookResponse({ data: { prebookId: "p", price: 1000, currency: "" } })) === "SUPPLIER_INVALID_RESPONSE");
    check("compare: missing or invalid terms are not verified",
      comparePrebookTerms(snapshot, null).verified === false && comparePrebookTerms(snapshot, { total: 1000, currency: null }).verified === false);
    check("compare: same price is verified, no changes", JSON.stringify(comparePrebookTerms(snapshot, { total: 1000, currency: "INR" })) === '{"verified":true,"changes":[]}');
    check("compare: a different price is reported", comparePrebookTerms(snapshot, { total: 1100, currency: "INR" }).changes.includes("price"));
    check("compare: a different currency is reported", comparePrebookTerms(snapshot, { total: 1000, currency: "USD" }).changes.includes("currency"));

    check("token: a listed token is refused", codeOf(() => checkValidatedToken({ ...validated, kind: "listed" })) === "VALIDATED_TOKEN_REQUIRED");
    check("token: a snapshot without a price is refused", codeOf(() => checkValidatedToken({ ...validated, snapshot: { offerId: "O1", price: {} } })) === "VALIDATED_TOKEN_REQUIRED");
    check("token: a changed offer needs acceptChange", codeOf(() => checkValidatedToken({ ...validated, confirmRequired: true })) === "CONFIRMATION_REQUIRED");
    check("token: a changed offer passes with acceptChange", codeOf(() => checkValidatedToken({ ...validated, confirmRequired: true }, { acceptChange: true })) === "NO_ERROR");
    check("token: an unchanged validated token passes", codeOf(() => checkValidatedToken(validated)) === "NO_ERROR");

    const tok = "v1.AAAA.BBBB";
    check("validation: a good body is accepted", validatePrebookInput({ offerToken: tok, acceptChange: true }).acceptChange === true);
    check("validation: price, amount and status are ignored", JSON.stringify(validatePrebookInput({ offerToken: tok, price: 1, amount: 1, status: "active" })) === JSON.stringify({ offerToken: tok, acceptChange: false }));
    check("validation: a bad token format is rejected", codeOf(() => validatePrebookInput({ offerToken: "abc" })) === "VALIDATION_ERROR");
    check("validation: acceptChange must be a boolean", codeOf(() => validatePrebookInput({ offerToken: tok, acceptChange: "yes" })) === "VALIDATION_ERROR");
    check("validation: uuid accepted and rejected correctly",
      validateUuid("123E4567-E89B-12D3-A456-426614174000") === "123e4567-e89b-12d3-a456-426614174000" && codeOf(() => validateUuid("nope")) === "VALIDATION_ERROR");
  } catch (e) {
    return fail(e);
  }

  const failed = results.filter((t) => !t.pass);
  return ok({ allPassed: failed.length === 0, total: results.length, passed: results.length - failed.length, failed: failed.length, failedTests: failed });
}

export async function POST(request) {
  if (process.env.NODE_ENV === "production") return notFound();
  try {
    assertSameOrigin(request);
    const input = await parseJson(request);
    const payload = verifyOfferToken(input.token);
    if (input.mutate === "bad_offer") payload.snapshot.offerId = "invalid-offer-id-for-testing";
    else if (input.mutate === "confirm_required") payload.confirmRequired = true;
    else throw new AppError("VALIDATION_ERROR", "mutate must be bad_offer or confirm_required", 400);
    return ok({ mutate: input.mutate, token: signOfferToken(payload, { ttlSeconds: 300 }) });
  } catch (e) {
    return fail(e);
  }
}
