import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronDown, ChevronRight, Store, Truck } from "lucide-react";
import type { OfferView } from "@/modules/catalog/offer-view";
import { shownDiscount, type DealVerdict } from "@/modules/catalog/summary";
import { shownPrice, usualItemMinor } from "@/modules/catalog/price-parts";
import { getI18n } from "@/i18n/server";
import { fmt } from "@/i18n/format";
import { CartButton } from "@/components/cart/cart-button";
import { buttonClass } from "@/components/ui/button";
import { ScopeTag } from "@/components/ui/scope-tag";
import { scopeLabel } from "@/i18n/scope-label";

interface Props {
  offer: OfferView;
  /** Whether this offer is a deal, and who confirms it. */
  deal: DealVerdict | null;
  /** One line under the price: verified discount, the store's own claim, or not a deal. */
  note?: ReactNode;
  /** Between the store line and the buttons, e.g. the sizes. */
  children?: ReactNode;
  /** Smaller actions under the main buttons (price alert, share). */
  extraActions?: ReactNode;
}

/**
 * The buy box: the best offer's full price, the store, and the way to it. The
 * cost breakdown is folded away under one line, since most people only need
 * the total.
 */
export async function OfferPanel({ offer, deal, note, children, extraActions }: Props) {
  const { t, money, href } = await getI18n();

  const { landed, supplier } = offer;
  // The store's own discount, else the one from our history; our check is the note under the price.
  const before = shownDiscount(offer, deal);
  // The store's price big, its crossed-out price and percent beside it, what delivery and customs add below.
  const price = shownPrice({
    totalMinor: landed.totalMinor,
    itemMinor: landed.itemMinor,
    usualItemMinor: before ? usualItemMinor(landed.itemMinor, offer.priceMinor, before.wasPriceMinor) : null,
    usualTotalMinor: before?.wasLandedMinor ?? null,
  });
  const storeDiscounted = offer.listPriceMinor !== null && offer.listPriceMinor > offer.priceMinor;
  const lines = [
    { label: t.product.item, value: landed.itemMinor, always: true },
    { label: landed.shippingEstimated ? t.product.shippingEstimated : t.product.shipping, value: landed.shippingMinor, always: true },
    { label: t.product.duty, value: landed.dutyMinor },
    { label: t.product.vat, value: landed.vatMinor },
    { label: t.product.fee, value: landed.feeMinor },
  ].filter((line) => line.always || line.value > 0);

  return (
    <section className="rounded-2xl border border-brand bg-surface p-4 shadow-card ring-1 ring-brand md:p-5">
      {/* First thing in the box: new visitors look for who sells it before the price. */}
      <Link
        href={href(`/deals?store=${encodeURIComponent(supplier.id)}`)}
        className="group/store mb-3 inline-flex max-w-full items-center gap-2 rounded-xl border border-line bg-surface-2 px-3 py-2 text-sm transition-colors hover:border-brand/60"
      >
        <Store className="size-4 shrink-0 text-brand-strong" aria-hidden />
        <span className="shrink-0 text-muted">{t.product.store}:</span>
        <span className="truncate font-bold text-brand-strong group-hover/store:underline underline-offset-2">{supplier.name}</span>
        <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden />
      </Link>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <p className="text-3xl font-extrabold tracking-tight text-ink md:text-4xl">{money(price.mainMinor)}</p>
        {before && price.wasMinor !== null && (
          <>
            <span className="text-lg font-medium tabular-nums text-muted line-through">{money(price.wasMinor)}</span>
            <span className="rounded-md bg-deal px-2 py-0.5 text-sm font-bold text-on-deal">−{before.pct}%</span>
          </>
        )}
      </div>
      <p className="mt-1 text-xs text-muted">
        {price.extraMinor !== null ? fmt(t.deal.extra, { extra: money(price.extraMinor) }) : t.deal.totalHint}
      </p>
      {note && <div className="mt-2">{note}</div>}

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
        <ScopeTag scope={supplier.scope} label={scopeLabel(t, supplier.scope, supplier.originCountry)} />
        <span className="flex items-center gap-1 text-muted">
          <Truck className="size-4" aria-hidden />
          {fmt(t.product.deliveryRange, offer.delivery)}
        </span>
      </div>

      {children && <div className="mt-4">{children}</div>}

      <div className="mt-5 grid gap-2 sm:grid-cols-2">
        <a href={`/go/${offer.offerId}`} target="_blank" rel="nofollow sponsored noopener" className={buttonClass({})}>
          {t.product.goToStore}
          <ArrowUpRight className="size-4" aria-hidden />
        </a>
        <CartButton offerId={offer.offerId} variant="button" />
      </div>
      {extraActions && <div className="mt-2 grid grid-cols-3 gap-2">{extraActions}</div>}

      <details open className="group mt-4 border-t border-line pt-3">
        <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
          {t.product.priceBreakdown}
          <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <dl className="mt-3 space-y-1.5 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted">{fmt(t.product.storePriceAt, { store: supplier.name })}</dt>
            <dd className="flex items-baseline gap-2 tabular-nums">
              {storeDiscounted && (
                <span className="text-xs text-muted line-through">{money(offer.listPriceMinor!, offer.currency)}</span>
              )}
              <span className="font-semibold text-ink">{money(offer.priceMinor, offer.currency)}</span>
            </dd>
          </div>
          {lines.map((line) => (
            <div key={line.label} className="flex justify-between gap-4">
              <dt className="text-muted">{line.label}</dt>
              <dd className="tabular-nums text-ink">{money(line.value)}</dd>
            </div>
          ))}
          <div className="flex justify-between gap-4 border-t border-line pt-2 font-bold">
            <dt>{t.product.total}</dt>
            <dd className="tabular-nums">{money(landed.totalMinor)}</dd>
          </div>
          {before && (
            <p className="pt-1 text-xs text-muted">
              {fmt(before.source === "store" ? t.product.wasStore : t.product.wasInOurChecks, { store: supplier.name })}
            </p>
          )}
        </dl>
      </details>
    </section>
  );
}
