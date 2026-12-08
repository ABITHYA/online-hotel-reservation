const PROFILE_FIELDS = new Set(["full_name", "phone", "whatsapp_notifications_enabled"]);
const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/;

/** Validate and sanitize the only profile fields customers may update. */
export function validateProfileUpdate(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, message: "Provide profile details to update." };
  }

  if (Object.keys(input).some((key) => !PROFILE_FIELDS.has(key))) {
    return { ok: false, message: "Only your name and phone number can be changed." };
  }

  const updates = {};

  if (Object.hasOwn(input, "full_name")) {
    if (typeof input.full_name !== "string") {
      return { ok: false, message: "Enter a valid full name." };
    }

    const fullName = input.full_name.trim();
    if (
      fullName.length < 2 ||
      fullName.length > 100 ||
      CONTROL_CHARACTERS.test(fullName)
    ) {
      return {
        ok: false,
        message: "Full name must be between 2 and 100 characters.",
      };
    }
    updates.full_name = fullName;
  }

  if (Object.hasOwn(input, "phone")) {
    if (input.phone !== null && typeof input.phone !== "string") {
      return { ok: false, message: "Enter a valid phone number." };
    }

    const phone = typeof input.phone === "string" ? input.phone.trim() : "";
    if (
      phone.length > 20 ||
      CONTROL_CHARACTERS.test(phone) ||
      !/^[+0-9().\-\s]*$/.test(phone)
    ) {
      return { ok: false, message: "Enter a valid phone number (20 characters or fewer)." };
    }
    updates.phone = phone || null;
  }

  if (Object.hasOwn(input, "whatsapp_notifications_enabled")) {
    if (typeof input.whatsapp_notifications_enabled !== "boolean") {
      return { ok: false, message: "WhatsApp consent must be true or false." };
    }
    updates.whatsapp_notifications_enabled = input.whatsapp_notifications_enabled;
  }

  if (Object.keys(updates).length === 0) {
    return { ok: false, message: "Provide profile details to update." };
  }

  return { ok: true, updates };
}
