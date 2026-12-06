import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useDb } from '@/store/db';
import { customerRows, kpis, topProducts, billable } from '@/lib/analytics';
import { currency, SHIPPING_RATES } from '@/lib/money';
import { formatDate } from '@/lib/format';
import { downloadCsv, toCsv } from '@/lib/csv';
import { STATUS_LABEL } from '@/components/account/OrderView';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Feedback';
import { cn } from '@/lib/cn';
import type { Order, OrderStatus } from '@/types';

const PERIODS = [
  { days: 7, label: '7 días' },
  { days: 30, label: '30 días' },
  { days: 90, label: '90 días' },
  { days: 0, label: 'Histórico' },
] as const;

const STATUSES: OrderStatus[] = ['pendiente', 'confirmado', 'preparado', 'enviado', 'entregado', 'cancelado'];
const today = () => new Date().toISOString().slice(0, 10);

export function ReportsAdmin() {
  const orders = useDb((s) => s.orders);
  const users = useDb((s) => s.users);
  const products = useDb((s) => s.products);
  const [days, setDays] = useState<(typeof PERIODS)[number]['days']>(30);

  const scoped = useMemo<Order[]>(() => {
    if (days === 0) return orders;
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    return orders.filter((o) => new Date(o.createdAt).getTime() >= cutoff);
  }, [orders, days]);

  const stats = useMemo(() => kpis(scoped, users), [scoped, users]);
  const top = useMemo(() => topProducts(scoped, 10), [scoped]);
  const byStatus = useMemo(
    () => STATUSES.map((s) => ({ status: s, count: scoped.filter((o) => o.status === s).length })),
    [scoped],
  );
  const byDelivery = useMemo(() => {
    const paid = billable(scoped);
    return (Object.keys(SHIPPING_RATES) as Array<keyof typeof SHIPPING_RATES>).map((m) => ({
      method: SHIPPING_RATES[m].label,
      count: paid.filter((o) => o.deliveryMethod === m).length,
    }));
  }, [scoped]);
  const range = useMemo<[string, string] | null>(() => {
    if (scoped.length === 0) return null;
    const dates = scoped.map((o) => o.createdAt).sort();
    return [dates[0], dates[dates.length - 1]];
  }, [scoped]);
  const discounts = useMemo(() => billable(scoped).reduce((s, o) => s + o.discount, 0), [scoped]);
  const shipping = useMemo(() => billable(scoped).reduce((s, o) => s + o.shippingCost, 0), [scoped]);
  const customers = useMemo(() => {
    const ids = new Set(billable(scoped).map((o) => o.userId ?? o.email));
    return ids.size;
  }, [scoped]);

  const exportOrders = () => {
    const csv = toCsv(
      scoped.map((o) => ({
        pedido: o.number,
        fecha: o.createdAt.slice(0, 10),
        cliente: o.customerName,
        correo: o.email,
        estado: STATUS_LABEL[o.status],
        entrega: SHIPPING_RATES[o.deliveryMethod].label,
        subtotal: o.subtotal,
        descuento: o.discount,
        envio: o.shippingCost,
        total: o.total,
        cupon: o.couponCode ?? '',
      })),
    );
    downloadCsv(`novara-pedidos-${today()}.csv`, csv);
  };

  const exportSales = () => {
    const rows = billable(scoped).flatMap((o) =>
      o.lines.map((l) => ({
        pedido: o.number,
        fecha: o.createdAt.slice(0, 10),
        producto: l.name,
        variante: l.variantLabel,
        cantidad: l.qty,
        precio_unitario: l.unitPrice,
        importe: l.qty * l.unitPrice,
      })),
    );
    downloadCsv(`novara-ventas-detalle-${today()}.csv`, toCsv(rows));
  };

  const exportInventory = () => {
    const rows = products.flatMap((p) =>
      p.variants.map((v) => ({
        producto: p.name,
        marca: p.brand,
        categoria: p.category,
        variante: v.label,
        precio_base: p.price,
        stock: v.stock,
        estado: p.archived ? 'archivado' : 'activo',
      })),
    );
    downloadCsv(`novara-inventario-${today()}.csv`, toCsv(rows));
  };

  const exportCustomers = () => {
    const rows = customerRows(users, orders).map((c) => ({
      nombre: c.name,
      correo: c.email,
      telefono: c.phone,
      pedidos: c.orders,
      gastado: c.spent,
      ultimo_pedido: c.lastOrder ? c.lastOrder.slice(0, 10) : '',
    }));
    downloadCsv(`novara-clientes-${today()}.csv`, toCsv(rows));
  };

  const hasData = orders.length > 0;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap gap-1 rounded-full bg-neutral-100 p-1" role="group" aria-label="Período del informe">
          {PERIODS.map((p) => (
            <button key={p.days} type="button" aria-pressed={days === p.days} onClick={() => setDays(p.days)} className={cn('rounded-full px-4 py-1.5 text-xs font-medium transition', days === p.days ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500 hover:text-ink-900')}>
              {p.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={exportOrders} disabled={scoped.length === 0}><Download className="h-4 w-4" aria-hidden /> Pedidos</Button>
          <Button variant="secondary" size="sm" onClick={exportSales} disabled={billable(scoped).length === 0}><Download className="h-4 w-4" aria-hidden /> Detalle de ventas</Button>
          <Button variant="secondary" size="sm" onClick={exportInventory} disabled={products.length === 0}><Download className="h-4 w-4" aria-hidden /> Inventario</Button>
          <Button variant="secondary" size="sm" onClick={exportCustomers} disabled={users.length === 0}><Download className="h-4 w-4" aria-hidden /> Clientes</Button>
        </div>
      </div>

      {!hasData ? (
        <EmptyState title="Todavía no hay datos para informar" description="Cuando haya pedidos confirmados, el informe se completará automáticamente." />
      ) : (
        <>
          <dl className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: 'Facturación neta', value: currency.format(stats.revenue) },
              { label: 'Pedidos facturados', value: String(stats.orders) },
              { label: 'Ticket promedio', value: currency.format(Math.round(stats.averageTicket)) },
              { label: 'Clientes que compraron', value: String(customers) },
              { label: 'Unidades vendidas', value: String(stats.unitsSold) },
              { label: 'Descuentos otorgados', value: currency.format(discounts) },
              { label: 'Envíos cobrados', value: currency.format(shipping) },
              { label: 'Pedidos cancelados', value: String(stats.cancelled) },
            ].map((k) => (
              <div key={k.label} className="rounded-3xl border border-neutral-200 bg-white p-5">
                <dt className="text-xs font-semibold uppercase tracking-wide text-ink-400">{k.label}</dt>
                <dd className="mt-2 font-display text-2xl font-extrabold tabular-nums">{k.value}</dd>
              </div>
            ))}
          </dl>

          <div className="grid gap-6 xl:grid-cols-2">
            <section aria-labelledby="rep-top" className="rounded-3xl border border-neutral-200 bg-white p-6">
              <h2 id="rep-top" className="mb-4 font-display text-lg font-bold">Ranking de productos</h2>
              {top.length === 0 ? (
                <p className="text-sm text-ink-500">Sin ventas en el período.</p>
              ) : (
                <table className="w-full text-sm">
                  <caption className="sr-only">Productos más vendidos del período</caption>
                  <thead className="text-left text-[11px] uppercase tracking-wide text-ink-500">
                    <tr><th scope="col" className="py-2">Producto</th><th scope="col" className="py-2 text-right">Unidades</th><th scope="col" className="py-2 text-right">Facturación</th></tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {top.map((t) => (
                      <tr key={t.productId}>
                        <td className="py-3 font-medium">{t.name}</td>
                        <td className="py-3 text-right tabular-nums">{t.units}</td>
                        <td className="py-3 text-right tabular-nums">{currency.format(t.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>

            <section aria-labelledby="rep-status" className="rounded-3xl border border-neutral-200 bg-white p-6">
              <h2 id="rep-status" className="mb-4 font-display text-lg font-bold">Pedidos por estado</h2>
              <ul className="flex flex-col gap-3">
                {byStatus.map((s) => {
                  const pct = scoped.length ? Math.round((s.count / scoped.length) * 100) : 0;
                  return (
                    <li key={s.status} className="grid grid-cols-[7rem_1fr_3rem] items-center gap-3 text-sm">
                      <span className="text-ink-700">{STATUS_LABEL[s.status]}</span>
                      <span className="h-2 overflow-hidden rounded-full bg-neutral-100" aria-hidden>
                        <span className="block h-full rounded-full bg-violet-500" style={{ width: `${pct}%` }} />
                      </span>
                      <span className="text-right tabular-nums text-ink-600">{s.count}</span>
                    </li>
                  );
                })}
              </ul>
              <h3 className="mb-3 mt-8 font-display text-base font-bold">Métodos de entrega</h3>
              <ul className="flex flex-col gap-2 text-sm">
                {byDelivery.map((d) => (
                  <li key={d.method} className="flex justify-between"><span className="text-ink-700">{d.method}</span><span className="tabular-nums">{d.count}</span></li>
                ))}
              </ul>
            </section>
          </div>
          <p className="text-xs text-ink-400">
            Pedidos incluidos: {scoped.length}{range ? ` (del ${formatDate(range[0])} al ${formatDate(range[1])})` : ''}. Los importes excluyen pedidos cancelados.
          </p>
        </>
      )}
    </div>
  );
}
