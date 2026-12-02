export const str = (v) => (typeof v === "string" && v.trim() !== "" ? v : null);
export const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : null);

export function money(entry) {
  const amount = num(entry?.amount);
  const currency = str(entry?.currency);
  return amount === null || currency === null ? null : { amount, currency };
}

// Accepts either [{amount, currency}] or {amount, currency}
export function firstMoney(value) {
  return money(Array.isArray(value) ? value[0] : value);
}

// Returns null for an empty list, any missing amount, or mixed currencies
export function sumMoney(list) {
  if (!list.length || list.some((m) => m === null)) return null;
  const currency = list[0].currency;
  if (list.some((m) => m.currency !== currency)) return null;
  const amount = Math.round(list.reduce((sum, m) => sum + m.amount, 0) * 100) / 100;
  return { amount, currency };
}

// A string or a list of strings -> a list of non-empty strings
export function stringList(value) {
  const items = Array.isArray(value) ? value : [value];
  return items.filter((v) => typeof v === "string" && v.trim() !== "");
}