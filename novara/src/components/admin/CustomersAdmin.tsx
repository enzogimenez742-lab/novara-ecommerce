import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useDb } from '@/store/db';
import { customerRows } from '@/lib/analytics';
import { currency } from '@/lib/money';
import { formatDate } from '@/lib/format';
import { downloadCsv, toCsv } from '@/lib/csv';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Feedback';

export function CustomersAdmin() {
  const users = useDb((s) => s.users);
  const orders = useDb((s) => s.orders);
  const [query, setQuery] = useState('');

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return customerRows(users, orders).filter((c) => !q || `${c.name} ${c.email} ${c.phone}`.toLowerCase().includes(q));
  }, [users, orders, query]);

  const exportCustomers = () => {
    const csv = toCsv(
      rows.map((c) => ({
        nombre: c.name,
        correo: c.email,
        telefono: c.phone,
        pedidos: c.orders,
        gastado: c.spent,
        ultimo_pedido: c.lastOrder ? c.lastOrder.slice(0, 10) : '',
      })),
    );
    downloadCsv(`novara-clientes-${new Date().toISOString().slice(0, 10)}.csv`, csv);
  };

  if (users.filter((u) => u.role === 'cliente').length === 0) {
    return <EmptyState title="Sin clientes registrados" description="Los clientes que creen una cuenta aparecerán aquí." />;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por nombre, correo o teléfono" aria-label="Buscar clientes" className="w-full rounded-full border border-neutral-300 px-4 py-2 text-sm focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30 md:w-96" />
        <Button variant="secondary" size="sm" onClick={exportCustomers} disabled={rows.length === 0}>
          <Download className="h-4 w-4" aria-hidden /> Exportar CSV
        </Button>
      </div>

      {rows.length === 0 ? (
        <EmptyState title="Sin resultados" description="Ningún cliente coincide con la búsqueda." />
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-neutral-200 bg-white">
          <table className="w-full min-w-[720px] text-left text-sm">
            <caption className="sr-only">Clientes</caption>
            <thead className="bg-neutral-50 text-[11px] uppercase tracking-wide text-ink-500">
              <tr>
                <th scope="col" className="px-5 py-4">Cliente</th>
                <th scope="col" className="px-5 py-4">Teléfono</th>
                <th scope="col" className="px-5 py-4 text-right">Pedidos</th>
                <th scope="col" className="px-5 py-4 text-right">Total gastado</th>
                <th scope="col" className="px-5 py-4">Último pedido</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {rows.map((c) => (
                <tr key={c.id}>
                  <td className="px-5 py-4">
                    <p className="font-medium">{c.name}</p>
                    <p className="text-xs text-ink-500">{c.email}</p>
                  </td>
                  <td className="px-5 py-4 text-ink-600">{c.phone || '—'}</td>
                  <td className="px-5 py-4 text-right tabular-nums">{c.orders}</td>
                  <td className="px-5 py-4 text-right font-semibold tabular-nums">{currency.format(c.spent)}</td>
                  <td className="px-5 py-4 text-ink-600">{c.lastOrder ? formatDate(c.lastOrder) : 'Sin pedidos'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
