function invalid(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function cleanText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function isValidSender(value) {
  if (typeof value !== "string" || /[\u0000-\u001f\u007f]/.test(value)) return false;
  const sender = value.trim();
  const match = sender.match(/^(?:[^<>\r\n]+\s+)?<([^<>\s]+)>$/);
  const address = match ? match[1] : sender;
  return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(address);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function formatDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return "";
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return "";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function relatedOne(value) {
  return Array.isArray(value) ? value[0] ?? null : value ?? null;
}

export function getBookingEmailConfiguration(env = process.env) {
  const apiKey = cleanText(env.RESEND_API_KEY);
  const from = cleanText(env.BOOKING_EMAIL_FROM);
  if (!apiKey || !isValidSender(from)) {
    throw invalid("EMAIL_CONFIG_MISSING", "Booking email delivery is not configured");
  }
  return { apiKey, from };
}

export function prepareBookingConfirmationEmail({ booking, userId, recipient, from }) {
  if (!booking || typeof userId !== "string" || booking.user_id !== userId) {
    throw invalid("BOOKING_NOT_FOUND", "Booking was not found");
  }
  if (booking.status !== "confirmed" || booking.payment_status !== "paid") {
    throw invalid("BOOKING_NOT_CONFIRMED", "A paid, confirmed booking is required to send this email");
  }

  const reference = cleanText(booking.reference);
  const hotel = relatedOne(booking.hotel);
  const hotelName = cleanText(hotel?.name);
  const checkIn = formatDate(booking.check_in);
  const checkOut = formatDate(booking.check_out);
  const roomCount = Number(booking.rooms_count);
  const adults = Number(booking.adults);
  const children = Array.isArray(booking.children_ages) ? booking.children_ages.length : 0;
  const amount = Number(booking.amount);
  const currency = cleanText(booking.currency).toUpperCase();
  const to = cleanText(recipient);
  const sender = cleanText(from);

  if (!reference || reference.length > 128 || /[\u0000-\u001f\u007f]/.test(reference)) {
    throw invalid("BOOKING_REFERENCE_MISSING", "A valid booking reference is required");
  }
  if (!hotelName || !checkIn || !checkOut || !Number.isInteger(roomCount) || roomCount < 1) {
    throw invalid("BOOKING_DETAILS_UNAVAILABLE", "Required booking details are unavailable");
  }
  if (!Number.isInteger(adults) || adults < 1 || !Number.isFinite(amount) || amount <= 0 || !/^[A-Z]{3}$/.test(currency)) {
    throw invalid("BOOKING_DETAILS_UNAVAILABLE", "Required payment details are unavailable");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to) || !isValidSender(sender)) {
    throw invalid("EMAIL_CONFIG_MISSING", "Booking email delivery is not configured");
  }

  const roomName = cleanText(booking.room_name);
  const roomSummary = `${roomCount} ${roomCount === 1 ? "room" : "rooms"}${roomName ? ` · ${roomName}` : ""}`;
  const guestSummary = `${adults} ${adults === 1 ? "adult" : "adults"}${children ? ` · ${children} ${children === 1 ? "child" : "children"}` : ""}`;
  let paymentSummary;
  try {
    paymentSummary = new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    paymentSummary = `${currency} ${amount.toFixed(2)}`;
  }

  const details = [
    ["Booking reference", reference],
    ["Hotel", hotelName],
    ["Check-in", checkIn],
    ["Check-out", checkOut],
    ["Rooms", roomSummary],
    ["Guests", guestSummary],
    ["Payment", `Paid · ${paymentSummary}`],
  ];
  const htmlRows = details.map(([label, value]) => `<tr><th style="padding:10px 14px;text-align:left;color:#686868;font-weight:500">${escapeHtml(label)}</th><td style="padding:10px 14px;text-align:right;color:#252525;font-weight:600">${escapeHtml(value)}</td></tr>`).join("");
  const text = [
    "Your Staylane booking is confirmed.",
    ...details.map(([label, value]) => `${label}: ${value}`),
  ].join("\n");

  return {
    from: sender,
    to,
    subject: `Staylane booking confirmed · ${reference}`,
    html: `<div style="margin:0;background:#f7f5f0;padding:32px 12px;font-family:Arial,sans-serif;color:#252525"><div style="max-width:600px;margin:0 auto;background:#fff;border:1px solid #e7e3dc;border-radius:18px;overflow:hidden"><div style="padding:28px 30px;background:#174c43;color:#fff"><p style="margin:0 0 8px;font-size:12px;letter-spacing:2px;text-transform:uppercase">Staylane</p><h1 style="margin:0;font-size:25px">Your stay is confirmed</h1></div><div style="padding:24px 20px"><p style="margin:0 0 18px;line-height:1.6">Your payment is confirmed and your hotel booking is ready. Keep this email for your records.</p><table role="presentation" style="width:100%;border-collapse:collapse">${htmlRows}</table><p style="margin:22px 0 0;color:#686868;font-size:13px;line-height:1.6">We look forward to helping you travel well.</p></div></div></div>`,
    text,
    idempotencyKey: `booking-confirmation/${booking.id}`,
  };
}

export async function deliverBookingConfirmationEmail(email, send) {
  let result;
  try {
    result = await send({
      from: email.from,
      to: email.to,
      subject: email.subject,
      html: email.html,
      text: email.text,
    }, { idempotencyKey: email.idempotencyKey });
  } catch {
    throw invalid("EMAIL_DELIVERY_FAILED", "We could not send the confirmation email. Please try again later");
  }

  if (result?.error || typeof result?.data?.id !== "string" || !result.data.id) {
    throw invalid("EMAIL_DELIVERY_FAILED", "We could not send the confirmation email. Please try again later");
  }
  return { emailId: result.data.id };
}
