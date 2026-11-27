import { NextResponse } from "next/server";
import { Resend } from "resend";
import { requireUser } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { assertSameOrigin } from "@/lib/security/request";
import { rateLimit } from "@/lib/security/rateLimit";

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function POST(request, { params }) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const limit = rateLimit({
  key: `confirmation-email:${user.id}`,
  limit: 3,
  windowMs: 15 * 60 * 1000,
});

if (!limit.allowed) {
  return NextResponse.json(
    { error: "Too many email requests. Please try again later." },
    { status: 429 }
  );
}
    const { id } = await params;
    if (
  typeof id !== "string" ||
  !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
) {
  return NextResponse.json(
    { error: "Invalid booking ID" },
    { status: 400 }
  );
}

    if (!process.env.RESEND_API_KEY) {
      return NextResponse.json(
        { error: "Email service is not configured" },
        { status: 500 }
      );
    }

    if (!process.env.BOOKING_EMAIL_FROM) {
      return NextResponse.json(
        { error: "Booking email sender is not configured" },
        { status: 500 }
      );
    }

    const supabase = getSupabaseAdmin();

    const { data: booking, error } = await supabase
      .from("bookings")
      .select(`
        id,
        reference,
        user_id,
        check_in,
        check_out,
        status,
        payment_status,
        amount,
        currency,
        hotels(name, city, country)
      `)
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { error: "Could not retrieve booking" },
        { status: 500 }
      );
    }

    if (!booking) {
      return NextResponse.json(
        { error: "Booking not found" },
        { status: 404 }
      );
    }

    if (
      booking.status !== "confirmed" ||
      booking.payment_status !== "paid"
    ) {
      return NextResponse.json(
        { error: "Booking is not confirmed and paid" },
        { status: 400 }
      );
    }

    if (!user.email) {
      return NextResponse.json(
        { error: "Your account has no email address" },
        { status: 400 }
      );
    }

    const resend = new Resend(process.env.RESEND_API_KEY);

    const { error: emailError } = await resend.emails.send({
      from: process.env.BOOKING_EMAIL_FROM,
      to: user.email,
      subject: `Booking confirmation - ${booking.reference}`,
      html: `
        <h2>Booking Confirmed!</h2>
        <p>Your hotel booking has been confirmed.</p>

       
        <p><strong>Booking reference:</strong> ${escapeHtml(booking.reference)}</p>
        <p><strong>Hotel:</strong> ${escapeHtml(booking.hotels?.name || "Hotel")}</p>

        <p><strong>Location:</strong> ${
  escapeHtml(booking.hotels?.city || "")
}, ${escapeHtml(booking.hotels?.country || "")}</p>
<p><strong>Check-in:</strong> ${escapeHtml(booking.check_in)}</p>
<p><strong>Check-out:</strong> ${escapeHtml(booking.check_out)}</p>
<p><strong>Amount paid:</strong> ${
  escapeHtml(booking.currency || "")
} ${escapeHtml(booking.amount)}</p>

        <p>Thank you for booking with us!</p>
      `,
    });

    if (emailError) {
      console.error("Resend email error:", emailError);

      return NextResponse.json(
        { error: "Could not send confirmation email" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      message: "Confirmation email sent",
    });
  } catch (error) {
    if (error?.status === 401) {
      return NextResponse.json(
        { error: "Please sign in" },
        { status: 401 }
      );
    }

    console.error(
  "Confirmation email error:",
  error?.code || error?.name || "Unknown error"
);

    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 }
    );
  }
}