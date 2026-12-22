import { cache } from "react";
import type { CategorySlug } from "@/config/categories";
import type { MarketConfig } from "@/config/markets";
import type { ProductCardData } from "@/modules/catalog/card";
import { readCatalogVersion } from "./catalog-version";
import { cacheKeyOf, isCommonFacets, isCommonFresh, isCommonList } from "./cache-rules";
import { countFreshDeals, listFreshDeals } from "./fresh";
import { getDealFacets, getDealStats, listDeals, type DealFacets, type DealFilters, type DealStats } from "./queries";

/**
 * The deal pages' database answers, kept between visits. Pages themselves are
 * made per request (sign-in, theme, security nonce), but everyone sees the same
 * deals, and those change once a day.
 *
 * Only for pages: jobs and scripts, and anything about one person's products,
 * use deals/queries.ts and deals/fresh.ts directly. Off in development, where
 * the database is often changed by hand.
 */

/** Under one version answers only age because offers expire (`staleAfterHours`), so an hour is plenty. An old answer is served while the new one is fetched. */
const REFRESH_SECONDS = 3600;

/** One small read per request. */
const catalogVersion = cache(readCatalogVersion);

async function remember<T>(name: string, market: MarketConfig, args: unknown, load: () => Promise<T>): Promise<T> {
  if (process.env.NODE_ENV !== "production") return load();
  const { unstable_cache } = await import("next/cache");
  const key = [name, process.env.BUILD_KEY ?? "", market.code, await catalogVersion(), cacheKeyOf(args)];
  return unstable_cache(load, key, { revalidate: REFRESH_SECONDS })();
}

export async function cachedDeals(market: MarketConfig, filters: DealFilters = {}): Promise<{ items: ProductCardData[]; total: number }> {
  const load = () => listDeals(market, filters);
  return isCommonList(filters) ? remember("deals", market, filters, load) : load();
}

export async function cachedDealFacets(market: MarketConfig, category?: CategorySlug, stores?: string[]): Promise<DealFacets> {
  const load = () => getDealFacets(market, category, stores);
  return isCommonFacets(stores) ? remember("facets", market, { category, stores }, load) : load();
}

export async function cachedDealStats(market: MarketConfig): Promise<DealStats> {
  const stats = await remember("stats", market, {}, () => getDealStats(market));
  // Cached answers are JSON: the date comes back as text.
  return { ...stats, lastRunAt: stats.lastRunAt && new Date(stats.lastRunAt) };
}

export async function cachedFreshDeals(market: MarketConfig, options: Parameters<typeof listFreshDeals>[1]): Promise<ProductCardData[]> {
  const load = () => listFreshDeals(market, options);
  return isCommonFresh(options) ? remember("fresh", market, options, load) : load();
}

export async function cachedFreshCount(market: MarketConfig, options: NonNullable<Parameters<typeof countFreshDeals>[1]> = {}): ReturnType<typeof countFreshDeals> {
  const load = () => countFreshDeals(market, options);
  return isCommonFresh(options) ? remember("fresh-count", market, options, load) : load();
}
