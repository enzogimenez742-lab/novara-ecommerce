import { useMemo, useState } from 'react';
import { Banknote, PackageCheck, Receipt, ShoppingBag, Users, AlertTriangle } from 'lucide-react';
import { useDb } from '@/store/db';
import { kpis, revenueByDay, topProducts } from '@/lib/analytics';
import { currency } from '@/lib/money';
import { totalStock } from '@/lib/catalog';
import { formatDateTime } from '@/lib/format';
import { RevenueChart } from './RevenueChart';
import { OrderStatusBadge } from '@/components/account/OrderView';
import { EmptyState } from '@/components/ui/Feedback';
import { cn } from '@/lib/cn';

const PERIODS = [7, 14, 30] as const;

function Kpi({ icon: Icon, label, value, hint }: { icon: typeof Banknote; label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-3xl border border-neutral-200 bg-white p-6">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-ink-400">{label}</span>
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-violet-50 text-violet-600"><Icon className="h-4 w-4" aria-hidden /></span>
      </div>
      <p className="mt-4 font-display text-3xl font-extrabold">{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-500">{hint}</p>}
    </div>
  );
}

export function AdminOverview() {
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>(14);
  const orders = useDb((s) => s.orders);
  const users = useDb((s) => s.users);
  const products = useDb((s) => s.products);

  const stats = useMemo(() => kpis(orders, users), [orders, users]);
  const series = useMemo(() => revenueByDay(orders, period), [orders, period]);
  const top = useMemo(() => topProducts(orders), [orders]);
  const lowStock = useMemo(
    () => products.filter((p) => !p.archived).flatMap((p) => p.variants.filter((v) => v.stock <= 3).map((v) => ({ p, v }))),
    [products],
  );
  const recent = useMemo(() => [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5), [orders]);

  return (
    <div className="flex flex-col gap-8">
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={Banknote} label="Facturación" value={currency.format(stats.revenue)} hint="Excluye pedidos cancelados" />
        <Kpi icon={ShoppingBag} label="Pedidos" value={String(stats.orders)} hint={`${stats.cancelled} cancelados`} />
        <Kpi icon={Receipt} label="Ticket promedio" value={currency.format(Math.round(stats.averageTicket))} />
        <Kpi icon={Users} label="Clientes" value={String(stats.customers)} hint={`${stats.unitsSold} unidades vendidas`} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <section aria-labelledby="chart-title" className="rounded-3xl border border-neutral-200 bg-white p-6">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2 id="chart-title" className="font-display text-lg font-bold">Facturación diaria</h2>
            <div className="flex gap-1 rounded-full bg-neutral-100 p-1" role="group" aria-label="Período">
              {PERIODS.map((p) => (
                <button key={p} type="button" aria-pressed={period === p} onClick={() => setPeriod(p)} className={cn('rounded-full px-3 py-1 text-xs font-medium transition', period === p ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500')}>
                  {p} días
                </button>
              ))}
            </div>
          </div>
          <RevenueChart data={series} />
        </section>

        <section aria-labelledby="top-title" className="rounded-3xl border border-neutral-200 bg-white p-6">
          <h2 id="top-title" className="mb-5 font-display text-lg font-bold">Productos más vendidos</h2>
          {top.length === 0 ? (
            <p className="text-sm text-ink-500">Sin ventas registradas.</p>
          ) : (
            <ol className="flex flex-col gap-4">
              {top.map((t, i) => (
                <li key={t.productId} className="flex items-center gap-3">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-violet-50 text-xs font-bold text-violet-700">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{t.name}</p>
                    <p className="text-xs text-ink-500">{t.units} unidades</p>
                  </div>
                  <p className="text-sm font-semibold">{currency.format(t.revenue)}</p>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section aria-labelledby="recent-title" className="rounded-3xl border border-neutral-200 bg-white p-6">
          <h2 id="recent-title" className="mb-5 font-display text-lg font-bold">Pedidos recientes</h2>
          {recent.length === 0 ? (
            <EmptyState title="Sin pedidos todavía" description="Los pedidos aparecerán aquí en cuanto se confirmen." />
          ) : (
            <ul className="divide-y divide-neutral-100">
              {recent.map((o) => (
                <li key={o.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div>
                    <p className="font-mono text-xs font-semibold">{o.number}</p>
                    <p className="text-xs text-ink-500">{o.customerName} · {formatDateTime(o.createdAt)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <OrderStatusBadge status={o.status} />
                    <span className="font-semibold">{currency.format(o.total)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="stock-title" className="rounded-3xl border border-neutral-200 bg-white p-6">
          <h2 id="stock-title" className="mb-5 flex items-center gap-2 font-display text-lg font-bold">
            <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden /> Stock bajo o agotado
          </h2>
          {lowStock.length === 0 ? (
            <p className="flex items-center gap-2 text-sm text-ink-500"><PackageCheck className="h-4 w-4 text-emerald-600" aria-hidden /> Todo el inventario tiene existencias suficientes.</p>
          ) : (
            <ul className="divide-y divide-neutral-100">
              {lowStock.map(({ p, v }) => (
                <li key={`${p.id}-${v.id}`} className="flex items-center justify-between py-3 text-sm">
                  <span>{p.name} <span className="text-ink-500">· {v.label}</span></span>
                  <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', v.stock === 0 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800')}>
                    {v.stock === 0 ? 'Agotado' : `${v.stock} u.`}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 text-xs text-ink-400">
            Stock total del catálogo: {products.filter((p) => !p.archived).reduce((s, p) => s + totalStock(p), 0)} unidades
          </p>
        </section>
      </div>
    </div>
  );
}
