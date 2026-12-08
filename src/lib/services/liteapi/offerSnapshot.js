// Pure functions: no network and no secrets.
// Compares a previously shown offer with fresh supplier offers using documented, customer-visible fields only.
import { normalizeCurrency, toMinorUnits } from "../../pricing/money.mjs";

const minorUnits = (m) => (m ? toMinorUnits(m.amount, m.currency) : null);

function moneyEq(a, b) {
  if (!a && !b) return true;
  if (!a || !b) return false;
  const currencyA = normalizeCurrency(a.currency);
  const currencyB = normalizeCurrency(b.currency);
  const amountA = minorUnits(a);
  const amountB = minorUnits(b);
  return currencyA !== null && currencyA === currencyB && amountA !== null && amountA === amountB;
}

const policyKey = (policies) => JSON.stringify((policies ?? []).map((p) => [
  p.cancelTime ?? null,
  normalizeCurrency(p.currency),
  p.amount === null || p.amount === undefined ? null : String(toMinorUnits(p.amount, p.currency)),
  p.type ?? null,
  p.timezone ?? null,
]).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))));

// Reduces a normalized offer (from rates.js) to the fields that identify it and its terms
export function toSnapshot(offer) {
  const rooms = [...(offer.rooms ?? [])]
    .sort((a, b) => (a.occupancyNumber ?? 0) - (b.occupancyNumber ?? 0))
    .map((room) => ({
      occupancyNumber: room.occupancyNumber ?? null,
      name: room.name ?? null,
      boardType: room.boardType ?? null,
      boardName: room.boardName ?? null,
      adults: room.adults ?? null,
      childrenAges: [...(room.childrenAges ?? [])].sort((x, y) => x - y),
      refundableTag: room.cancellation?.refundableTag ?? null,
      policies: (room.cancellation?.policies ?? []).map((p) => ({
        cancelTime: p.cancelTime ?? null,
        amount: p.amount ?? null,
        currency: p.currency ?? null,
        type: p.type ?? null,
        timezone: p.timezone ?? null,
      })),
    }));

  return {
    offerId: offer.offerId,
    rooms,
    price: {
      supplierTotal: offer.price?.supplierTotal ?? null,
      suggestedSellingPrice: offer.price?.suggestedSellingPrice ?? null,
      taxesPayableAtHotel: offer.price?.taxesPayableAtHotel ?? null,
    },
    payment: {
      types: [...(offer.payment?.types ?? [])].sort(),
      schedule: offer.payment?.schedule ?? null,
    },
  };
}

// What the customer is buying: rooms, board, guests, refundable tag, payment type
const productKey = (s) =>
  JSON.stringify([
    s.rooms.map((r) => [r.name, r.boardName, r.boardType, r.adults, r.childrenAges, r.refundableTag]),
    s.payment.types,
    s.payment.schedule,
  ]);

const cancellationKey = (s) => JSON.stringify(s.rooms.map((r) => [r.refundableTag ?? null, policyKey(r.policies)]));

function differences(expected, candidate) {
  const changes = [];
  if (!moneyEq(expected.price.supplierTotal, candidate.price.supplierTotal)) changes.push("price");
  if (!moneyEq(expected.price.suggestedSellingPrice, candidate.price.suggestedSellingPrice)) {
    changes.push("suggestedSellingPrice");
  }
  if (!moneyEq(expected.price.taxesPayableAtHotel, candidate.price.taxesPayableAtHotel)) {
    changes.push("taxesPayableAtHotel");
  }
  if (cancellationKey(expected) !== cancellationKey(candidate)) changes.push("cancellationPolicy");
  return changes;
}

function priceDifference(expected, fresh) {
  const a = expected.price.supplierTotal;
  const b = fresh.price.supplierTotal;
  if (!a || !b || normalizeCurrency(a.currency) !== normalizeCurrency(b.currency)) return null;
  const amountA = minorUnits(a);
  const amountB = minorUnits(b);
  if (amountA === null || amountB === null) return null;
  const currency = normalizeCurrency(a.currency);
  const digits = new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits;
  const amount = Number(amountB - amountA) / (10 ** digits);
  return {
    amount,
    percent: amountA !== 0n ? Math.round((Number(amountB - amountA) / Number(amountA)) * 10000) / 100 : null,
    currency,
  };
}

/**
 * expected: a snapshot (from a verified token). freshOffers: normalized offers from a new rates search.
 * Returns { status: "valid" | "changed" | "unavailable", changes, match, priceDifference }.
 */
export function classifyOffer(expected, freshOffers) {
  const wanted = productKey(expected);
  const wantedMinor = minorUnits(expected.price.supplierTotal) ?? 0n;

  const candidates = [];
  for (const offer of freshOffers) {
    const snapshot = toSnapshot(offer);
    if (productKey(snapshot) !== wanted) continue;
    candidates.push({
      offer,
      snapshot,
      changes: differences(expected, snapshot),
      gap: absBigInt((minorUnits(snapshot.price.supplierTotal) ?? 0n) - wantedMinor),
    });
  }

  if (!candidates.length) {
    return { status: "unavailable", changes: [], match: null, priceDifference: null };
  }

  // Fewest differences first, then the closest price; the sort is stable, so true duplicates keep their order
  candidates.sort((a, b) => a.changes.length - b.changes.length || compareBigInt(a.gap, b.gap));
  const best = candidates[0];

  if (best.changes.length === 0) {
    return { status: "valid", changes: [], match: best.offer, priceDifference: null };
  }
  return {
    status: "changed",
    changes: best.changes,
    match: best.offer,
    priceDifference: priceDifference(expected, best.snapshot),
  };
}

function absBigInt(value) { return value < 0n ? -value : value; }
function compareBigInt(a, b) { return a < b ? -1 : a > b ? 1 : 0; }
