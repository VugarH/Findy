import type { MarketConfig } from "@/config/markets";
import { isWellKnownBrand } from "@/config/well-known-brands";
import { badgesFor, scoreDeal, type DealBadge } from "@/modules/deals/scoring";
import type { OfferView, ProductWithOffers } from "./offer-view";

/** The verified discount on a product's best offer. */
export interface DealVerdict {
  usualLandedMinor: number;
  savingsMinor: number;
  /** Discount on the landed total — consistent with the prices shown to users. */
  discountPct: number;
  score: number;
  badges: DealBadge[];
  /** True when our price history backs the discount; false for a store's own claim. */
  verified: boolean;
}

export interface ProductSummary {
  /** Cheapest in-stock offer by landed cost. */
  best: OfferView;
  bestLocal: OfferView | null;
  bestGlobal: OfferView | null;
  offerCount: number;
  /** Present only when the best offer is a verified discount. */
  deal: DealVerdict | null;
}

/**
 * Picks the best offers for a product and decides whether it is a real deal.
 * The single source of truth for the daily job, search results and product page.
 */
export function summarizeProduct(entry: ProductWithOffers, market: MarketConfig): ProductSummary | null {
  const available = entry.offers.filter((offer) => offer.inStock);
  if (available.length === 0) return null;

  const best = available[0];
  const bestLocal = available.find((offer) => offer.supplier.scope === "local") ?? null;
  const bestGlobal = available.find((offer) => offer.supplier.scope === "global") ?? null;

  // Colour variants from the same store are not competition for each other.
  const nextBestElsewhere = available.find((offer) => offer.supplier.id !== best.supplier.id);

  return { best, bestLocal, bestGlobal, offerCount: available.length, deal: judgeDeal(best, nextBestElsewhere, market, isWellKnownBrand(entry.product.brand)) };
}

/** Unverified store claims rank below verified discounts of the same size. */
const STORE_CLAIM_SCORE_FACTOR = 0.7;
/**
 * A store discount our long history does not confirm (the "was" price is not
 * what the item usually costs) ranks lower still. Only listed while the market
 * keeps store claims (market.deals.keepStoreClaims).
 */
const STANDING_CLAIM_SCORE_FACTOR = 0.5;

interface DiscountBasis {
  /** Landed price the offer is discounted from. */
  usualLandedMinor: number;
  /** Discount on the store's own price (before delivery and customs). */
  discountBasisPct: number;
  /** True when the reference is our own price history, false when it is the store's crossed-out price. */
  verified: boolean;
  /** A store's price that our long history does not confirm (see STANDING_CLAIM_SCORE_FACTOR). */
  standing?: boolean;
}

/**
 * What an offer's price is compared with. With enough history, our history —
 * and when it does not confirm a discount, the store's own crossed-out price
 * only if the market keeps store claims (ranked lower). Before that, the
 * store's price (when the market allows showing store claims).
 */
function discountBasis(offer: OfferView, market: MarketConfig): DiscountBasis | null {
  const { verdict } = offer;
  const storeClaim =
    market.deals.showStoreClaims && offer.listLandedMinor !== null && offer.listPriceMinor
      ? {
          usualLandedMinor: offer.listLandedMinor,
          discountBasisPct: ((offer.listPriceMinor - offer.priceMinor) / offer.listPriceMinor) * 100,
          verified: false,
        }
      : null;
  if (verdict !== null && verdict.historyDays >= market.deals.minHistoryDays) {
    const history =
      offer.usualLandedMinor === null
        ? null
        : { usualLandedMinor: offer.usualLandedMinor, discountBasisPct: verdict.realDiscountPct, verified: true };
    if (history && history.discountBasisPct >= market.deals.minRealDiscountPct) return history;
    return market.deals.keepStoreClaims && storeClaim ? { ...storeClaim, standing: true } : history;
  }
  return storeClaim;
}

function judgeDeal(best: OfferView, nextBest: OfferView | undefined, market: MarketConfig, wellKnownBrand: boolean): DealVerdict | null {
  const basis = discountBasis(best, market);
  if (!basis || basis.discountBasisPct < market.deals.minRealDiscountPct) return null;
  const { usualLandedMinor, discountBasisPct, verified: hasHistory } = basis;
  const savingsMinor = usualLandedMinor - best.landed.totalMinor;
  if (savingsMinor <= 0) return null;

  const signals = {
    realDiscountPct: discountBasisPct,
    vsNextBestPct: nextBest
      ? ((nextBest.landed.totalMinor - best.landed.totalMinor) / nextBest.landed.totalMinor) * 100
      : 0,
    trustScore: best.supplier.trustScore,
    deliveryMaxDays: best.delivery.max,
    isLowest: hasHistory && best.verdict !== null && best.verdict.isLowest,
    wellKnownBrand,
  };
  const factor = hasHistory ? 1 : basis.standing ? STANDING_CLAIM_SCORE_FACTOR : STORE_CLAIM_SCORE_FACTOR;
  const score = Math.round(scoreDeal(signals) * factor);

  return {
    usualLandedMinor,
    savingsMinor,
    discountPct: Math.round((savingsMinor / usualLandedMinor) * 100),
    score,
    badges: badgesFor(signals, score),
    verified: hasHistory,
  };
}

export interface ShownDiscount {
  /** Discount on the store's price, in whole percent. */
  pct: number;
  /** The price it is discounted from, in the store's currency. */
  wasPriceMinor: number;
  /** Landed total at that price. */
  wasLandedMinor: number;
  savingsMinor: number;
  /** Who says so: the store's crossed-out price, or our own price history. */
  source: "store" | "history";
}

/**
 * The discount cards and badges show. The store's own crossed-out price when it
 * has one; when it cut a price without saying so, the price we usually recorded
 * (only for a deal our history confirms). Never both mixed into one number.
 */
export function shownDiscount(offer: OfferView, deal: DealVerdict | null): ShownDiscount | null {
  return storeDiscount(offer) ?? (deal?.verified ? historyDiscount(offer) : null);
}

function historyDiscount(offer: OfferView): ShownDiscount | null {
  const { verdict, usualLandedMinor } = offer;
  if (!verdict || usualLandedMinor === null || verdict.usualMinor <= offer.priceMinor) return null;
  const pct = Math.round(((verdict.usualMinor - offer.priceMinor) / verdict.usualMinor) * 100);
  const savingsMinor = usualLandedMinor - offer.landed.totalMinor;
  return pct >= 1 && savingsMinor > 0
    ? { pct, wasPriceMinor: verdict.usualMinor, wasLandedMinor: usualLandedMinor, savingsMinor, source: "history" }
    : null;
}

/** The discount the store itself shows (its crossed-out price). */
export function storeDiscount(offer: OfferView): ShownDiscount | null {
  if (offer.listPriceMinor === null || offer.listLandedMinor === null || offer.listPriceMinor <= offer.priceMinor) return null;
  const pct = Math.round(((offer.listPriceMinor - offer.priceMinor) / offer.listPriceMinor) * 100);
  const savingsMinor = offer.listLandedMinor - offer.landed.totalMinor;
  return pct >= 1 && savingsMinor > 0 ? { pct, wasPriceMinor: offer.listPriceMinor, wasLandedMinor: offer.listLandedMinor, savingsMinor, source: "store" } : null;
}
