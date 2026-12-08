import crypto from "node:crypto";

export function verifyRazorpayWebhookSignature(body, signature, secret) {
  if (!signature || !/^[a-f0-9]{64}$/i.test(signature) || typeof secret !== "string" || !secret) {
    return false;
  }
  const expected = crypto.createHmac("sha256", secret).update(body).digest("hex");
  const receivedBuffer = Buffer.from(signature, "hex");
  const expectedBuffer = Buffer.from(expected, "hex");
  return receivedBuffer.length === expectedBuffer.length && crypto.timingSafeEqual(receivedBuffer, expectedBuffer);
}
