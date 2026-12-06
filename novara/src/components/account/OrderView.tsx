import { Check, Clock, Package, PackageCheck, Truck, XCircle, ChefHat } from 'lucide-react';
import { Badge } from '@/components/ui/Media';
import { currency } from '@/lib/money';
import { formatDateTime, formatDate } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { Order, OrderStatus } from '@/types';

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pendiente: 'Pendiente',
  confirmado: 'Confirmado',
  preparado: 'Preparado',
  enviado: 'En camino',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
};

const STATUS_TONE: Record<OrderStatus, 'violet' | 'green' | 'red' | 'gray' | 'amber'> = {
  pendiente: 'amber',
  confirmado: 'violet',
  preparado: 'violet',
  enviado: 'violet',
  entregado: 'green',
  cancelado: 'red',
};

const FLOW: Array<{ status: OrderStatus; icon: typeof Check }> = [
  { status: 'confirmado', icon: Check },
  { status: 'preparado', icon: ChefHat },
  { status: 'enviado', icon: Truck },
  { status: 'entregado', icon: PackageCheck },
];

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>;
}

/** Línea de tiempo del pedido. Muestra solo las etapas alcanzadas y la siguiente pendiente. */
export function OrderTimeline({ order }: { order: Order }) {
  if (order.status === 'cancelado') {
    const cancel = order.timeline.find((e) => e.status === 'cancelado');
    return (
      <div className="flex items-start gap-3 rounded-2xl bg-red-50 p-5 text-sm text-red-800">
        <XCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
        <div>
          <p className="font-semibold">Pedido cancelado</p>
          {cancel && <p className="text-xs text-red-700">{formatDateTime(cancel.at)}{cancel.note ? ` · ${cancel.note}` : ''}</p>}
        </div>
      </div>
    );
  }

  const reached = new Set(order.timeline.map((e) => e.status));
  const currentIndex = FLOW.findIndex((f) => f.status === order.status);

  return (
    <ol className="flex flex-col gap-0" aria-label="Estado del pedido">
      {FLOW.map((step, i) => {
        const done = reached.has(step.status) || (currentIndex >= 0 && i <= currentIndex);
        const current = step.status === order.status;
        const event = order.timeline.find((e) => e.status === step.status);
        const Icon = done ? step.icon : Clock;
        return (
          <li key={step.status} className="relative flex gap-4 pb-8 last:pb-0" aria-current={current ? 'step' : undefined}>
            {i < FLOW.length - 1 && (
              <span aria-hidden className={cn('absolute left-[18px] top-10 h-[calc(100%-2.5rem)] w-px', done && i < currentIndex ? 'bg-violet-400' : 'bg-neutral-200')} />
            )}
            <span className={cn('relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full border-2', done ? 'border-violet-600 bg-violet-600 text-white' : 'border-neutral-300 bg-white text-ink-400', current && 'ring-4 ring-violet-100')}>
              <Icon className="h-4 w-4" aria-hidden />
            </span>
            <div className="pt-1.5">
              <p className={cn('text-sm font-semibold', done ? 'text-ink-900' : 'text-ink-400')}>{STATUS_LABEL[step.status]}</p>
              <p className="text-xs text-ink-500">{event ? formatDateTime(event.at) : 'Pendiente'}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function OrderDetails({ order }: { order: Order }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wide text-ink-400">Pedido</p>
          <p className="font-mono text-lg font-semibold">{order.number}</p>
          <p className="text-xs text-ink-500">Realizado el {formatDate(order.createdAt)}</p>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      <ul className="divide-y divide-neutral-200 rounded-2xl border border-neutral-200">
        {order.lines.map((l) => (
          <li key={`${l.productId}-${l.variantId}`} className="flex items-center justify-between gap-4 p-4 text-sm">
            <div>
              <p className="font-medium">{l.name}</p>
              <p className="text-xs text-ink-500">{l.variantLabel} × {l.qty}</p>
            </div>
            <p className="font-semibold">{currency.format(l.unitPrice * l.qty)}</p>
          </li>
        ))}
      </ul>

      <dl className="flex flex-col gap-2 text-sm">
        <div className="flex justify-between"><dt className="text-ink-500">Subtotal</dt><dd>{currency.format(order.subtotal)}</dd></div>
        {order.discount > 0 && (
          <div className="flex justify-between text-emerald-700"><dt>Descuento ({order.couponCode})</dt><dd>−{currency.format(order.discount)}</dd></div>
        )}
        <div className="flex justify-between"><dt className="text-ink-500">Envío</dt><dd>{order.shippingCost === 0 ? 'Gratis' : currency.format(order.shippingCost)}</dd></div>
        <div className="flex justify-between border-t border-neutral-200 pt-3 text-base"><dt className="font-semibold">Total</dt><dd className="font-display text-xl font-extrabold">{currency.format(order.total)}</dd></div>
      </dl>

      <div className="rounded-2xl bg-neutral-50 p-4 text-sm">
        <p className="flex items-center gap-2 font-medium"><Package className="h-4 w-4 text-violet-600" aria-hidden /> {order.deliveryMethod === 'retiro' ? 'Retiro en tienda' : 'Envío a domicilio'}</p>
        {order.shippingAddress && <p className="mt-1 text-ink-600">{order.shippingAddress}</p>}
      </div>
    </div>
  );
}
