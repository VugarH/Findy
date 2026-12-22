import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { offers, products } from "@/db/schema";
import type { MarketConfig } from "@/config/markets";
import type { WantedBrand } from "@/config/wanted-brands";
import { freshSince, offerIsLive } from "@/modules/catalog/offer-view";

const BRAND = sql<string>`lower(trim(${products.brand}))`;
const formsOf = (brand: WantedBrand) => [brand.name, ...(brand.aliases ?? [])].map((form) => form.toLowerCase());

/** Those of `brands` we have no live product from, whichever store would sell it. */
export async function missingBrands(market: MarketConfig, brands: WantedBrand[]): Promise<WantedBrand[]> {
  if (brands.length === 0) return [];
  const rows = await db
    .selectDistinct({ brand: BRAND })
    .from(products)
    .innerJoin(offers, eq(offers.productId, products.id))
    .where(and(inArray(BRAND, brands.flatMap(formsOf)), offerIsLive(freshSince(market))));
  const live = new Set(rows.map((row) => row.brand));
  return brands.filter((brand) => !formsOf(brand).some((form) => live.has(form)));
}
