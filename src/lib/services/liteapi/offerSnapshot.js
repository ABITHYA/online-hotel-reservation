// Pure functions: no network and no secrets.
// Compares a previously shown offer with fresh supplier offers using documented, customer-visible fields only.

const cents = (m) => (m ? Math.round(m.amount * 100) : null);

function moneyEq(a, b) {
  if (!a && !b) return true;
  if (!a || !b) return false;
  return a.currency === b.currency && cents(a) === cents(b);
}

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

const deadlineKey = (s) =>
  JSON.stringify(s.rooms.map((r) => r.policies.map((p) => [p.cancelTime, p.type, p.timezone])));

const amountKey = (s) =>
  JSON.stringify(
    s.rooms.map((r) => r.policies.map((p) => [p.amount === null ? null : Math.round(p.amount * 100), p.currency]))
  );

function differences(expected, candidate) {
  const changes = [];
  if (!moneyEq(expected.price.supplierTotal, candidate.price.supplierTotal)) changes.push("price");
  if (!moneyEq(expected.price.suggestedSellingPrice, candidate.price.suggestedSellingPrice)) {
    changes.push("suggestedSellingPrice");
  }
  if (!moneyEq(expected.price.taxesPayableAtHotel, candidate.price.taxesPayableAtHotel)) {
    changes.push("taxesPayableAtHotel");
  }
  if (deadlineKey(expected) !== deadlineKey(candidate)) changes.push("cancellationDeadline");
  if (amountKey(expected) !== amountKey(candidate)) changes.push("cancellationAmount");
  return changes;
}

function priceDifference(expected, fresh) {
  const a = expected.price.supplierTotal;
  const b = fresh.price.supplierTotal;
  if (!a || !b || a.currency !== b.currency) return null;
  const amount = Math.round((b.amount - a.amount) * 100) / 100;
  return {
    amount,
    percent: a.amount ? Math.round((amount / a.amount) * 10000) / 100 : null,
    currency: a.currency,
  };
}

/**
 * expected: a snapshot (from a verified token). freshOffers: normalized offers from a new rates search.
 * Returns { status: "valid" | "changed" | "unavailable", changes, match, priceDifference }.
 */
export function classifyOffer(expected, freshOffers) {
  const wanted = productKey(expected);
  const wantedCents = cents(expected.price.supplierTotal) ?? 0;

  const candidates = [];
  for (const offer of freshOffers) {
    const snapshot = toSnapshot(offer);
    if (productKey(snapshot) !== wanted) continue;
    candidates.push({
      offer,
      snapshot,
      changes: differences(expected, snapshot),
      gap: Math.abs((cents(snapshot.price.supplierTotal) ?? 0) - wantedCents),
    });
  }

  if (!candidates.length) {
    return { status: "unavailable", changes: [], match: null, priceDifference: null };
  }

  // Fewest differences first, then the closest price; the sort is stable, so true duplicates keep their order
  candidates.sort((a, b) => a.changes.length - b.changes.length || a.gap - b.gap);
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
