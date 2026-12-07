import { verifyPayment } from "@/lib/services/payment/razorpay.service";
import { requireUser } from "@/lib/auth/session";
import { assertSameOrigin, parseJson } from "@/lib/security/request";
import { rateLimit } from "@/lib/security/rateLimit";
import { AppError } from "@/lib/utils/errors";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();

    const limit = rateLimit({
      key: `payment-verify:${user.id}`,
      limit: 10,
      windowMs: 60_000,
    });

    if (!limit.allowed) {
      throw new AppError(
        "RATE_LIMITED",
        "Too many requests. Please wait a moment",
        429,
        { retryAfterSeconds: limit.retryAfter }
      );
    }

    const input = await parseJson(request);

    if (
      !input ||
      typeof input.bookingReference !== "string" ||
      typeof input.razorpay_order_id !== "string" ||
      typeof input.razorpay_payment_id !== "string" ||
      typeof input.razorpay_signature !== "string"
    ) {
      throw new AppError(
        "VALIDATION_ERROR",
        "Payment verification details are incomplete",
        400
      );
    }

    const result = await verifyPayment({
      user,
      reference: input.bookingReference.trim(),
      razorpay_order_id: input.razorpay_order_id,
      razorpay_payment_id: input.razorpay_payment_id,
      razorpay_signature: input.razorpay_signature,
    });

    return ok({ payment: result });
  } catch (e) {
    return fail(e);
  }
}