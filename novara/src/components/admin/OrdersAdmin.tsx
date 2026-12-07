import { useMemo, useState } from 'react';
import { useDb } from '@/store/db';
import { useToasts } from '@/store/client';
import { adminApi, NEXT_STATUS } from '@/services/admin';
import { errorMessage, AppError } from '@/lib/errors';
import { currency } from '@/lib/money';
import { formatDateTime } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/Feedback';
import { OrderDetails, OrderStatusBadge, OrderTimeline, STATUS_LABEL } from '@/components/account/OrderView';
import { cn } from '@/lib/cn';
import type { Order, OrderStatus } from '@/types';

const FILTERS: Array<{ id: OrderStatus | 'todos'; label: string }> = [
  { id: 'todos', label: 'Todos' },
  { id: 'pendiente', label: 'Pendientes' },
  { id: 'confirmado', label: 'Confirmados' },
  { id: 'preparado', label: 'Preparados' },
  { id: 'enviado', label: 'En camino' },
  { id: 'entregado', label: 'Entregados' },
  { id: 'cancelado', label: 'Cancelados' },
];

function ManageOrder({ order, onClose }: { order: Order; onClose: () => void }) {
  const notify = useToasts((s) => s.notify);
  const [note, setNote] = useState('');
  const [pending, setPending] = useState<OrderStatus | null>(null);
  const next = NEXT_STATUS[order.status] ?? [];
  const locked = order.status === 'entregado' || order.status === 'cancelado';

  const move = async (status: OrderStatus) => {
    setPending(status);
    try {
      await adminApi.setOrderStatus(order.id, status, note.trim() || undefined);
      notify('success', `Pedido ${STATUS_LABEL[status].toLowerCase()}`, order.number);
      setNote('');
    } catch (err) {
      notify('error', 'No se pudo cambiar el estado', err instanceof AppError ? err.message : errorMessage(err));
    } finally {
      setPending(null);
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <OrderDetails order={order} />
      <div className="flex flex-col gap-8">
        <div>
          <h3 className="mb-4 font-display text-lg font-bold">Estado</h3>
          <OrderTimeline order={order} />
        </div>

        {!locked && (
          <div className="flex flex-col gap-4 rounded-2xl border border-neutral-200 p-5">
            <TextField label="Nota interna (opcional)" value={note} onChange={(e) => setNote(e.target.value)} hint="Se guarda en el historial del pedido." />
            <div className="flex flex-wrap gap-2">
              {next.map((s) => (
                <Button key={s} variant={s === 'cancelado' ? 'danger' : 'primary'} size="sm" loading={pending === s} onClick={() => move(s)}>
                  {s === 'cancelado' ? 'Cancelar pedido' : `Marcar como ${STATUS_LABEL[s].toLowerCase()}`}
                </Button>
              ))}
            </div>
          </div>
        )}
        {locked && <p className="text-sm text-ink-500">Este pedido está {order.status === 'cancelado' ? 'cancelado' : 'finalizado'} y no admite cambios.</p>}
        <div className="pt-2"><Button variant="ghost" onClick={onClose}>Cerrar</Button></div>
      </div>
    </div>
  );
}

export function OrdersAdmin() {
  const orders = useDb((s) => s.orders);
  const [filter, setFilter] = useState<OrderStatus | 'todos'>('todos');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...orders]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .filter((o) => filter === 'todos' || o.status === filter)
      .filter((o) => !q || `${o.number} ${o.customerName} ${o.email}`.toLowerCase().includes(q));
  }, [orders, filter, query]);

  const open = orders.find((o) => o.id === openId);

  if (orders.length === 0) {
    return <EmptyState title="Todavía no hay pedidos" description="Cuando un cliente confirme una compra, aparecerá aquí." />;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar pedidos">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)} className={cn('rounded-full border px-4 py-1.5 text-xs transition', filter === f.id ? 'border-violet-600 bg-violet-600 text-white' : 'border-neutral-300 hover:border-violet-300')}>
              {f.label}
            </button>
          ))}
        </div>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Número, cliente o correo" aria-label="Buscar pedidos" className="w-full rounded-full border border-neutral-300 px-4 py-2 text-sm focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30 xl:w-80" />
      </div>

      {rows.length === 0 ? (
        <EmptyState title="Ningún pedido coincide" description="Cambiá el filtro o el término de búsqueda." />
      ) : (
        <>
          {/* Móvil: una tarjeta por pedido, sin scroll horizontal. */}
          <ul className="flex flex-col gap-3 md:hidden" aria-label="Pedidos">
            {rows.map((o) => (
              <li key={o.id} className="rounded-2xl border border-neutral-200 bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold">{o.number}</p>
                    <p className="text-xs text-ink-500">{formatDateTime(o.createdAt)}</p>
                  </div>
                  <OrderStatusBadge status={o.status} />
                </div>
                <div className="mt-3 min-w-0">
                  <p className="truncate font-medium">{o.customerName}</p>
                  <p className="truncate text-xs text-ink-500">{o.email}</p>
                </div>
                <div className="mt-4 flex items-center justify-between gap-3 border-t border-neutral-100 pt-4">
                  <div>
                    <p className="text-xs text-ink-500">{o.deliveryMethod === 'retiro' ? 'Retiro' : o.deliveryMethod === 'express' ? 'Express' : 'Estándar'}</p>
                    <p className="font-semibold">{currency.format(o.total)}</p>
                  </div>
                  <Button size="sm" variant="secondary" onClick={() => setOpenId(o.id)}>Gestionar</Button>
                </div>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-x-auto rounded-3xl border border-neutral-200 bg-white md:block">
          <table className="w-full min-w-[760px] text-left text-sm">
            <caption className="sr-only">Pedidos</caption>
            <thead className="bg-neutral-50 text-[11px] uppercase tracking-wide text-ink-500">
              <tr>
                <th scope="col" className="px-5 py-4">Pedido</th>
                <th scope="col" className="px-5 py-4">Cliente</th>
                <th scope="col" className="px-5 py-4">Entrega</th>
                <th scope="col" className="px-5 py-4">Total</th>
                <th scope="col" className="px-5 py-4">Estado</th>
                <th scope="col" className="px-5 py-4 text-right"><span className="sr-only">Acciones</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {rows.map((o) => (
                <tr key={o.id}>
                  <td className="px-5 py-4">
                    <p className="font-mono text-xs font-semibold">{o.number}</p>
                    <p className="text-xs text-ink-500">{formatDateTime(o.createdAt)}</p>
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-medium">{o.customerName}</p>
                    <p className="text-xs text-ink-500">{o.email}</p>
                  </td>
                  <td className="px-5 py-4 text-ink-600">{o.deliveryMethod === 'retiro' ? 'Retiro' : o.deliveryMethod === 'express' ? 'Express' : 'Estándar'}</td>
                  <td className="px-5 py-4 font-semibold">{currency.format(o.total)}</td>
                  <td className="px-5 py-4"><OrderStatusBadge status={o.status} /></td>
                  <td className="px-5 py-4 text-right">
                    <Button size="sm" variant="secondary" onClick={() => setOpenId(o.id)}>Gestionar</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </>
      )}

      <Modal open={!!open} onClose={() => setOpenId(null)} title={open ? `Pedido ${open.number}` : ''} size="lg">
        {open && <ManageOrder order={open} onClose={() => setOpenId(null)} />}
      </Modal>
    </div>
  );
}
