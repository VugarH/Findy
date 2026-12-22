import type { DealFilters } from "./queries";

/**
 * Which answers are worth keeping: those many visitors ask for. Rare filter
 * mixes would fill the cache with pages nobody opens twice. Pure.
 */

const COMMON_PAGES = 5;

const atMostOne = (list?: string[]) => (list?.length ?? 0) <= 1;
const earlyPage = (options: { limit?: number; offset?: number }) => (options.offset ?? 0) < COMMON_PAGES * (options.limit ?? 20);

export function isCommonList(filters: DealFilters): boolean {
  const rare = filters.productIds || filters.sizes?.length || filters.priceMin || filters.priceMax;
  return !rare && atMostOne(filters.brands) && atMostOne(filters.stores) && earlyPage(filters);
}

export function isCommonFacets(stores?: string[]): boolean {
  return atMostOne(stores);
}

export function isCommonFresh(options: { query?: string; categories?: string[]; stores?: string[]; limit?: number; offset?: number }): boolean {
  return !options.query && atMostOne(options.categories) && atMostOne(options.stores) && earlyPage(options);
}

/** The same choices give the same key, whatever their order; empty ones do not count. */
export function cacheKeyOf(args: unknown): string {
  const entries = Object.entries(args as Record<string, unknown>).filter(([, value]) => value !== undefined && !(Array.isArray(value) && value.length === 0));
  return JSON.stringify(entries.sort(([a], [b]) => (a < b ? -1 : 1)));
}
