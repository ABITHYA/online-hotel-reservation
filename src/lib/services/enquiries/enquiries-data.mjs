const CONTROL_CHARACTERS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

export const ENQUIRY_STATUSES = Object.freeze(["open", "awaiting_customer", "resolved"]);

export function normalizeEnquiryStatus(status) {
  if (status === "new" || status === "in_progress") return "open";
  return ENQUIRY_STATUSES.includes(status) ? status : "open";
}

export function scopeCustomerEnquiryQuery(query, userId) {
  if (typeof userId !== "string" || !userId) throw new TypeError("A verified customer ID is required");
  return query.eq("user_id", userId);
}

export function validateEnquiryResponse(input) {
  if (!input || typeof input !== "object" || Array.isArray(input) || Object.keys(input).some((key) => key !== "response")) {
    return { ok: false, message: "Provide a response message." };
  }
  if (typeof input.response !== "string") return { ok: false, message: "Response must be text." };
  const response = input.response.replace(/\r\n?/g, "\n").trim();
  if (response.length < 2 || response.length > 5000 || CONTROL_CHARACTERS.test(response)) {
    return { ok: false, message: "Response must be 2 to 5,000 characters without control characters." };
  }
  return { ok: true, response };
}

export function mapCustomerEnquiry(row) {
  return {
    id: row?.id ?? null,
    subject: row?.subject ?? "",
    message: row?.message ?? "",
    createdAt: row?.created_at ?? null,
    status: normalizeEnquiryStatus(row?.status),
    responses: Array.isArray(row?.responses) ? [...row.responses].sort((left, right) => String(left.created_at ?? "").localeCompare(String(right.created_at ?? ""))).map((response) => ({
      id: response.id,
      message: response.response_text ?? "",
      createdAt: response.created_at ?? null,
    })) : [],
  };
}

export function mapCustomerEnquiries(rows) {
  return Array.isArray(rows) ? rows.map(mapCustomerEnquiry) : [];
}

export function mapEnquiryResponse(row) {
  return {
    id: row?.id ?? null,
    message: row?.response_text ?? "",
    emailStatus: row?.email_status ?? "pending",
    createdAt: row?.created_at ?? null,
  };
}
