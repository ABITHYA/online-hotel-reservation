import { normalizeCurrency, toMinorUnits } from "../../pricing/money.mjs";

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

  const result = { total, currency: normalizeCurrency(currency) };
  const roomTypes = readPath(raw, "data.roomTypes");
  if (Array.isArray(roomTypes)) {
    result.rooms = roomTypes.flatMap((room) => {
      const rates = Array.isArray(room?.rates) ? room.rates : [];
      return rates.map((rate) => {
        const cancellation = rate?.cancellationPolicies ?? room?.cancellationPolicies;
        return {
          name: typeof rate?.name === "string" ? rate.name : null,
          boardType: typeof rate?.boardType === "string" ? rate.boardType : null,
          boardName: typeof rate?.boardName === "string" ? rate.boardName : null,
          refundableTag: typeof cancellation?.refundableTag === "string" ? cancellation.refundableTag : null,
          policies: (Array.isArray(cancellation?.cancelPolicyInfos) ? cancellation.cancelPolicyInfos : []).map((policy) => ({
            cancelTime: typeof policy?.cancelTime === "string" ? policy.cancelTime : null,
            amount: typeof policy?.amount === "number" && Number.isFinite(policy.amount) ? policy.amount : null,
            currency: normalizeCurrency(policy?.currency),
            type: typeof policy?.type === "string" ? policy.type : null,
            timezone: typeof policy?.timezone === "string" ? policy.timezone : null,
          })),
        };
      });
    });
  }
  return result;
}

function policyKey(policy) {
  return JSON.stringify([
    policy.cancelTime ?? null,
    policy.amount === null || policy.amount === undefined ? null : String(toMinorUnits(policy.amount, policy.currency)),
    normalizeCurrency(policy.currency),
    policy.type ?? null,
    policy.timezone ?? null,
  ]);
}

export function comparePrebookTerms(snapshot, terms) {
  const currency = normalizeCurrency(terms?.currency);
  if (!terms || !Number.isFinite(terms.total) || terms.total <= 0 || !currency) {
    return { verified: false, changes: [] };
  }

  const expected = snapshot.price.supplierTotal;
  const changes = [];
  if (currency !== normalizeCurrency(expected.currency)) changes.push("currency");
  const actualMinor = toMinorUnits(terms.total, currency);
  const expectedMinor = toMinorUnits(expected.amount, expected.currency);
  if (actualMinor === null || expectedMinor === null || actualMinor !== expectedMinor) changes.push("price");

  if (Array.isArray(terms.rooms)) {
    const expectedPolicies = (snapshot.rooms ?? []).map((room) => [room.refundableTag ?? null, (room.policies ?? []).map(policyKey).sort()]);
    const actualPolicies = terms.rooms.map((room) => [room.refundableTag ?? null, (room.policies ?? []).map(policyKey).sort()]);
    if (JSON.stringify(expectedPolicies) !== JSON.stringify(actualPolicies)) changes.push("cancellationPolicy");
  }

  return { verified: true, changes };
}
