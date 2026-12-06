import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { useDb } from '@/store/db';
import { useSession } from '@/store/client';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Feedback';
import { OrderDetails, OrderTimeline } from '@/components/account/OrderView';
import type { Order } from '@/types';

/**
 * Confirmación del pedido. El detalle se muestra si el pedido acaba de crearse en esta sesión
 * o si pertenece a la cuenta que está navegando. Un invitado ve el seguimiento con número y correo.
 */
export function OrderConfirmationPage() {
  const { number } = useParams();
  const location = useLocation();
  const userId = useSession((s) => s.userId);
  const stored = useDb((s) => s.orders.find((o) => o.number === number));
  const fresh = (location.state as { order?: Order } | null)?.order;
  const order = fresh && fresh.number === number ? fresh : stored;
  const visible = order && (fresh?.number === number || (order.userId && order.userId === userId));

  usePageMeta(`Pedido ${number ?? ''}`);

  if (!order || !visible) {
    return (
      <section className="mx-auto max-w-xl px-6 py-24 text-center">
        <EmptyState
          title="No podemos mostrar este pedido"
          description="Si realizaste la compra como invitado, usá tu número de pedido y tu correo en la página de seguimiento."
          action={<Link to="/cuenta/pedidos"><Button variant="secondary">Seguir un pedido</Button></Link>}
        />
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-5xl px-6 pb-24 pt-16">
      <div className="mb-12 flex flex-col items-center text-center animate-fade-up">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-emerald-600">
          <CheckCircle2 className="h-9 w-9" aria-hidden />
        </span>
        <h1 className="mt-6 font-display text-4xl font-extrabold tracking-tight">¡Gracias por tu compra!</h1>
        <p className="mt-3 max-w-md text-ink-500">
          Enviamos la confirmación a <span className="font-medium text-ink-900">{order.email}</span>. Tu número de pedido es{' '}
          <span className="font-mono font-semibold text-ink-900">{order.number}</span>.
        </p>
      </div>

      <div className="grid gap-8 md:grid-cols-[1fr_1fr]">
        <div className="rounded-3xl border border-neutral-200 bg-white p-8">
          <h2 className="mb-6 font-display text-xl font-bold">Detalle</h2>
          <OrderDetails order={order} />
        </div>
        <div className="rounded-3xl border border-neutral-200 bg-white p-8">
          <h2 className="mb-6 font-display text-xl font-bold">Estado</h2>
          <OrderTimeline order={order} />
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to={order.userId ? `/cuenta/pedidos/${order.number}` : '/cuenta/pedidos'}>
              <Button variant="secondary">Seguir mi pedido</Button>
            </Link>
            <Link to="/catalogo"><Button variant="ghost">Seguir comprando</Button></Link>
          </div>
        </div>
      </div>
    </section>
  );
}
