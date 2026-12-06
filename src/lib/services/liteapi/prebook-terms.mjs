export const PREBOOK_PATHS = { total: "data.price", currency: "data.currency" };

export function readPath(obj, path) {
  if (!path) return undefined;

  let cur = obj;
  for (const part of path.replace(/\[(\d+)\]/g, ".$1").split(".")) {
    if (cur === null || typeof cur !== "object") return undefined;
    cur = cur[part];
  }
  return cur;
}

export function extractPrebookTerms(raw, paths = PREBOOK_PATHS) {
  if (!paths?.total || !paths.currency) return null;

  const total = readPath(raw, paths.total);
  const currency = readPath(raw, paths.currency);
  if (
    typeof total !== "number" ||
    !Number.isFinite(total) ||
    total <= 0 ||
    typeof currency !== "string" ||
    !/^[A-Z]{3}$/.test(currency.trim().toUpperCase())
  ) {
    return null;
  }

  return { total, currency: currency.trim().toUpperCase() };
}
