function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

function validSender(value) {
  if (typeof value !== "string" || /[\u0000-\u001f\u007f]/.test(value)) return false;
  const match = value.trim().match(/^(?:[^<>\r\n]+\s+)?<([^<>\s]+)>$/);
  const address = match ? match[1] : value.trim();
  return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(address);
}

export function prepareEnquiryResponseEmail({ enquiry, response, from }) {
  const responseText = typeof response === "string" ? response : response?.response;
  const responseId = typeof response === "object" ? response?.id : null;
  if (!enquiry?.id || !enquiry?.subject || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(enquiry.email || "") || !validSender(from) || typeof responseText !== "string" || !responseText.trim()) {
    return null;
  }
  const subject = `Staylane support response: ${enquiry.subject}`;
  const text = `Our support team responded to your enquiry.\n\nSubject: ${enquiry.subject}\nReference: ${enquiry.id}\n\n${responseText}\n\nYou can view this response in your Staylane profile.`;
  const html = `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#282522"><h1>Staylane support response</h1><p>Our support team responded to your enquiry.</p><p><strong>Subject:</strong> ${escapeHtml(enquiry.subject)}<br><strong>Reference:</strong> ${escapeHtml(enquiry.id)}</p><div style="white-space:pre-wrap;border-left:3px solid #417252;padding:12px 16px">${escapeHtml(responseText)}</div><p>You can view this response in your Staylane profile.</p></div>`;
  return {
    from: from.trim(),
    to: enquiry.email,
    subject,
    text,
    html,
    idempotencyKey: `enquiry-response/${enquiry.id}/${responseId ?? "new"}`,
  };
}

export async function deliverEnquiryResponseEmail(email, send) {
  if (!email || typeof send !== "function") return { status: "not_configured", emailId: null };
  try {
    const result = await send({ from: email.from, to: email.to, subject: email.subject, text: email.text, html: email.html }, { idempotencyKey: email.idempotencyKey });
    if (result?.error) return { status: "failed", emailId: null };
    if (typeof result?.data?.id !== "string" || !result.data.id) return { status: "unknown", emailId: null };
    return { status: "sent", emailId: result.data.id };
  } catch {
    return { status: "unknown", emailId: null };
  }
}
