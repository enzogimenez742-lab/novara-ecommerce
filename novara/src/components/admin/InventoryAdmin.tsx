import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useDb } from '@/store/db';
import { useToasts } from '@/store/client';
import { adminApi } from '@/services/admin';
import { errorMessage } from '@/lib/errors';
import { downloadCsv, toCsv } from '@/lib/csv';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Feedback';
import { cn } from '@/lib/cn';

const LOW_STOCK = 3;
type Filter = 'todos' | 'bajo' | 'agotado';

function StockRow({ productId, variantId, label, productName, stock }: { productId: string; variantId: string; label: string; productName: string; stock: number }) {
  const [value, setValue] = useState(String(stock));
  const [saving, setSaving] = useState(false);
  const notify = useToasts((s) => s.notify);
  const dirty = Number(value) !== stock;

  const save = async () => {
    const n = Number(value);
    if (!Number.isInteger(n) || n < 0) {
      notify('error', 'Stock inválido', 'Ingresá un número entero mayor o igual a cero.');
      return;
    }
    setSaving(true);
    try {
      await adminApi.setStock(productId, variantId, n);
      notify('success', 'Stock actualizado', `${productName} · ${label}: ${n} u.`);
    } catch (err) {
      notify('error', 'No se pudo actualizar', errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <tr>
      <td className="px-5 py-3 font-medium">{productName}</td>
      <td className="px-5 py-3 text-ink-600">{label}</td>
      <td className="px-5 py-3">
        <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', stock === 0 ? 'bg-red-100 text-red-700' : stock <= LOW_STOCK ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700')}>
          {stock === 0 ? 'Agotado' : stock <= LOW_STOCK ? 'Bajo' : 'OK'}
        </span>
      </td>
      <td className="px-5 py-3">
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor={`stock-${variantId}`}>Stock de {productName} {label}</label>
          <input
            id={`stock-${variantId}`}
            type="number"
            min={0}
            step={1}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="w-24 rounded-xl border border-neutral-300 px-3 py-2 text-sm focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
          />
          <Button size="sm" variant="secondary" disabled={!dirty} loading={saving} onClick={save}>Guardar</Button>
        </div>
      </td>
    </tr>
  );
}

export function InventoryAdmin() {
  const products = useDb((s) => s.products);
  const [filter, setFilter] = useState<Filter>('todos');

  const rows = useMemo(
    () =>
      products
        .filter((p) => !p.archived)
        .flatMap((p) => p.variants.map((v) => ({ productId: p.id, productName: p.name, brand: p.brand, variantId: v.id, label: v.label, stock: v.stock })))
        .filter((r) => (filter === 'agotado' ? r.stock === 0 : filter === 'bajo' ? r.stock > 0 && r.stock <= LOW_STOCK : true))
        .sort((a, b) => a.stock - b.stock),
    [products, filter],
  );

  const exportInventory = () => {
    const csv = toCsv(rows.map((r) => ({ producto: r.productName, marca: r.brand, variante: r.label, stock: r.stock })));
    downloadCsv(`novara-inventario-${new Date().toISOString().slice(0, 10)}.csv`, csv);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex gap-2" role="group" aria-label="Filtrar inventario">
          {([
            { id: 'todos', label: 'Todos' },
            { id: 'bajo', label: `Bajo stock (≤ ${LOW_STOCK})` },
            { id: 'agotado', label: 'Agotados' },
          ] as const).map((f) => (
            <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)} className={cn('rounded-full border px-4 py-1.5 text-xs transition', filter === f.id ? 'border-violet-600 bg-violet-600 text-white' : 'border-neutral-300 hover:border-violet-300')}>
              {f.label}
            </button>
          ))}
        </div>
        <Button variant="secondary" size="sm" onClick={exportInventory} disabled={rows.length === 0}>
          <Download className="h-4 w-4" aria-hidden /> Exportar CSV
        </Button>
      </div>

      {rows.length === 0 ? (
        <EmptyState title="Sin resultados" description="No hay variantes que coincidan con este filtro." />
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-neutral-200 bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <caption className="sr-only">Inventario por variante</caption>
            <thead className="bg-neutral-50 text-[11px] uppercase tracking-wide text-ink-500">
              <tr>
                <th scope="col" className="px-5 py-4">Producto</th>
                <th scope="col" className="px-5 py-4">Variante</th>
                <th scope="col" className="px-5 py-4">Estado</th>
                <th scope="col" className="px-5 py-4">Stock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {rows.map((r) => (
                <StockRow key={r.variantId} productId={r.productId} variantId={r.variantId} label={r.label} productName={r.productName} stock={r.stock} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
