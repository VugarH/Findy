export type DealBadge = "lowest_price" | "top_deal" | "fast_delivery";

export interface DealSignals {
  realDiscountPct: number;
  /** How much cheaper (landed) this offer is than the next-best store, in %. */
  vsNextBestPct: number;
  /** Supplier trust, 0–100. */
  trustScore: number;
  deliveryMaxDays: number;
  isLowest: boolean;
  /** A brand most shoppers recognise (config/well-known-brands.ts). */
  wellKnownBrand: boolean;
}

const WEIGHTS = { discount: 45, vsNextBest: 10, trust: 5, delivery: 10, lowest: 15, brand: 15 } as const;
const TOP_DEAL_SCORE = 70;

/**
 * 0–100 ranking score. Tune the weights here; nothing else depends on how the
 * number is made, only that higher means a better deal.
 */
export function scoreDeal(signals: DealSignals): number {
  const discount = discountFactor(signals.realDiscountPct) * WEIGHTS.discount;
  const vsNextBest = clamp01(signals.vsNextBestPct / 25) * WEIGHTS.vsNextBest;
  const trust = clamp01((signals.trustScore - 50) / 50) * WEIGHTS.trust;
  const delivery = deliveryFactor(signals.deliveryMaxDays) * WEIGHTS.delivery;
  const lowest = signals.isLowest ? WEIGHTS.lowest : 0;
  const brand = signals.wellKnownBrand ? WEIGHTS.brand : 0;
  return Math.round(discount + vsNextBest + trust + delivery + lowest + brand);
}

export function badgesFor(signals: DealSignals, score: number): DealBadge[] {
  const badges: DealBadge[] = [];
  if (signals.isLowest) badges.push("lowest_price");
  if (score >= TOP_DEAL_SCORE) badges.push("top_deal");
  if (signals.deliveryMaxDays <= 3) badges.push("fast_delivery");
  return badges;
}

/**
 * Most of the points come by 40 %, the rest up to 75 %, so −70 % still beats
 * −40 %. Beyond that it is usually a leftover size or an old collection.
 */
function discountFactor(pct: number): number {
  return clamp01(pct / 40) * 0.75 + clamp01((pct - 40) / 35) * 0.25;
}

function deliveryFactor(maxDays: number): number {
  if (maxDays <= 3) return 1;
  if (maxDays <= 10) return 0.6;
  if (maxDays <= 20) return 0.3;
  return 0;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}
