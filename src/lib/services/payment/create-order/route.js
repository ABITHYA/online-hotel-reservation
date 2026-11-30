import { createPaymentOrder } from "@/lib/services/payment/razorpay.service";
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
      key: `payment-create:${user.id}`,
      limit: 5,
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
      !input.bookingReference.trim()
    ) {
      throw new AppError(
        "VALIDATION_ERROR",
        "A valid booking reference is required",
        400
      );
    }

    const payment = await createPaymentOrder({
      user,
      reference: input.bookingReference.trim(),
    });

    return ok(
      { payment, reused: payment.reused },
      payment.reused ? 200 : 201
    );
  } catch (e) {
    return fail(e);
  }
}