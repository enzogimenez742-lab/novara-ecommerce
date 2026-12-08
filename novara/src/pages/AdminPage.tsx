import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RotateCcw } from 'lucide-react';
import { useDb } from '@/store/db';
import { useSession, useToasts } from '@/store/client';
import { seedDemoAccounts } from '@/services/auth';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Button } from '@/components/ui/Button';
import { AdminOverview } from '@/components/admin/AdminOverview';
import { ProductsAdmin } from '@/components/admin/ProductsAdmin';
import { InventoryAdmin } from '@/components/admin/InventoryAdmin';
import { OrdersAdmin } from '@/components/admin/OrdersAdmin';
import { CustomersAdmin } from '@/components/admin/CustomersAdmin';
import { CouponsAdmin } from '@/components/admin/CouponsAdmin';
import { ReportsAdmin } from '@/components/admin/ReportsAdmin';
import { cn } from '@/lib/cn';

const TABS = [
  { id: 'resumen', label: 'Resumen', component: AdminOverview },
  { id: 'productos', label: 'Productos', component: ProductsAdmin },
  { id: 'inventario', label: 'Inventario', component: InventoryAdmin },
  { id: 'pedidos', label: 'Pedidos', component: OrdersAdmin },
  { id: 'clientes', label: 'Clientes', component: CustomersAdmin },
  { id: 'cupones', label: 'Cupones', component: CouponsAdmin },
  { id: 'reportes', label: 'Reportes', component: ReportsAdmin },
] as const;

type TabId = (typeof TABS)[number]['id'];

export function AdminPage() {
  usePageMeta('Panel de administración');
  const [params, setParams] = useSearchParams();
  const requested = params.get('tab');
  const active = TABS.find((t) => t.id === requested) ?? TABS[0];
  const [confirmReset, setConfirmReset] = useState(false);
  const notify = useToasts((s) => s.notify);

  const select = (id: TabId) => {
    const next = new URLSearchParams(params);
    next.set('tab', id);
    setParams(next, { replace: true });
  };

  const resetDemo = async () => {
    useDb.getState().resetDb();
    useSession.getState().logout();
    await seedDemoAccounts();
    setConfirmReset(false);
    notify('info', 'Datos demo restablecidos', 'Volvé a iniciar sesión con una cuenta demo.');
  };

  const Panel = active.component;

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-600">Administración</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight">Panel de NOVARA</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {confirmReset ? (
            <>
              <span className="text-sm text-ink-600">¿Borrar pedidos, cambios y crear datos demo?</span>
              <Button size="sm" variant="danger" onClick={resetDemo}>Sí, restablecer</Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirmReset(false)}>Cancelar</Button>
            </>
          ) : (
            <Button size="sm" variant="secondary" onClick={() => setConfirmReset(true)}>
              <RotateCcw className="h-4 w-4" aria-hidden /> Restablecer datos demo
            </Button>
          )}
        </div>
      </header>

      <div role="tablist" aria-label="Secciones del panel" className="mb-8 flex gap-1 overflow-x-auto border-b border-neutral-200">
        {TABS.map((t) => (
          <button
            key={t.id}
            id={`tab-${t.id}`}
            role="tab"
            type="button"
            aria-selected={active.id === t.id}
            aria-controls="admin-panel"
            tabIndex={active.id === t.id ? 0 : -1}
            onClick={() => select(t.id)}
            className={cn(
              '-mb-px whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition',
              active.id === t.id ? 'border-violet-600 text-violet-700' : 'border-transparent text-ink-500 hover:text-ink-900',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div id="admin-panel" role="tabpanel" aria-labelledby={`tab-${active.id}`}>
        <Panel />
      </div>
    </section>
  );
}
