import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db, type Db } from "@/db/client";
import { siteSettings } from "@/db/schema";

/**
 * Changes whenever the published deals do, wherever that happens (the daily job
 * on GitHub, the admin panel, a script). The site files its cached answers under
 * it (deals/cached.ts), so a change is visible on the next page view and nobody
 * has to tell the web server to forget anything.
 */
const KEY = "catalog-version";

export async function readCatalogVersion(): Promise<string> {
  const [row] = await db.select({ value: siteSettings.value }).from(siteSettings).where(eq(siteSettings.key, KEY));
  return typeof row?.value === "string" ? row.value : "none";
}

/** Call after every change to deals, fresh_deals or what their cards show. Inside a transaction, pass it. */
export async function bumpCatalogVersion(tx: Pick<Db, "insert"> = db): Promise<void> {
  const value = randomUUID();
  await tx
    .insert(siteSettings)
    .values({ key: KEY, value, updatedBy: "catalog" })
    .onConflictDoUpdate({ target: siteSettings.key, set: { value, updatedAt: new Date() } });
}
