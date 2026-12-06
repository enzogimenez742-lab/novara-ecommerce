import type { ReactNode } from 'react';
import { currency, SHIPPING_RATES } from '@/lib/money';
import type { Totals } from '@/lib/money';
import type { DeliveryMethod } from '@/types';

export function OrderSummary({
  totals,
  delivery,
  itemCount,
  couponCode,
  couponMessage,
  children,
}: {
  totals: Totals;
  delivery?: DeliveryMethod;
  itemCount: number;
  couponCode?: string;
  couponMessage?: string;
  children?: ReactNode;
}) {
  return (
    <aside aria-labelledby="resumen-titulo" className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-card lg:sticky lg:top-28">
      <h2 id="resumen-titulo" className="font-display text-xl font-bold">Resumen</h2>
      <dl className="mt-6 flex flex-col gap-3 text-sm">
        <div className="flex justify-between">
          <dt className="text-ink-500">Productos ({itemCount})</dt>
          <dd className="font-medium">{currency.format(totals.subtotal)}</dd>
        </div>
        {totals.discount > 0 && (
          <div className="flex justify-between text-emerald-700">
            <dt>Descuento {couponCode && <span className="font-mono text-xs">({couponCode})</span>}</dt>
            <dd className="font-medium">−{currency.format(totals.discount)}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt className="text-ink-500">Envío{delivery && <span className="text-ink-400"> · {SHIPPING_RATES[delivery].label}</span>}</dt>
          <dd className="font-medium">{delivery ? (totals.shipping === 0 ? 'Gratis' : currency.format(totals.shipping)) : 'Se calcula al elegir'}</dd>
        </div>
        <div className="mt-2 flex justify-between border-t border-neutral-200 pt-4 text-base">
          <dt className="font-semibold">Total</dt>
          <dd className="font-display text-2xl font-extrabold">{currency.format(totals.total)}</dd>
        </div>
      </dl>
      {couponMessage && <p className="mt-4 text-xs text-ink-500">{couponMessage}</p>}
      {children}
    </aside>
  );
}
