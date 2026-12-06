import { useMemo, useState, type FormEvent } from 'react';
import { Pencil, Plus, Archive, RotateCcw, Trash2, Star } from 'lucide-react';
import { useDb } from '@/store/db';
import { useToasts } from '@/store/client';
import { adminApi } from '@/services/admin';
import { BRANDS, CATEGORIES } from '@/data/seed';
import { currency } from '@/lib/money';
import { totalStock } from '@/lib/catalog';
import { errorMessage, AppError } from '@/lib/errors';
import { randomId, slugify } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Checkbox, SelectField, TextAreaField, TextField } from '@/components/ui/Field';
import { Badge, ProductImage } from '@/components/ui/Media';
import { EmptyState } from '@/components/ui/Feedback';
import type { CategoryId, Product, Variant } from '@/types';

type Draft = Omit<Product, 'id' | 'sales' | 'createdAt'> & { id?: string; sales?: number; createdAt?: string };

const emptyDraft = (): Draft => ({
  name: '',
  slug: '',
  brand: BRANDS[0],
  category: 'accesorios',
  price: 0,
  description: '',
  specs: {},
  tags: [],
  variants: [{ id: randomId('var'), label: 'Estándar', priceDelta: 0, stock: 0 }],
  palette: ['#7c3aed', '#2e1065'],
  featured: false,
  offer: false,
  archived: false,
});

const specsToText = (specs: Record<string, string>) => Object.entries(specs).map(([k, v]) => `${k}: ${v}`).join('\n');
const textToSpecs = (text: string): Record<string, string> =>
  Object.fromEntries(
    text
      .split('\n')
      .map((line) => line.split(':').map((s) => s.trim()))
      .filter((parts) => parts.length >= 2 && parts[0] && parts.slice(1).join(':'))
      .map(([k, ...rest]) => [k, rest.join(':')]),
  );

function ProductEditor({ initial, onClose }: { initial: Draft; onClose: () => void }) {
  const notify = useToasts((s) => s.notify);
  const [draft, setDraft] = useState<Draft>(initial);
  const [specsText, setSpecsText] = useState(specsToText(initial.specs));
  const [tagsText, setTagsText] = useState(initial.tags.join(', '));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const setVariant = (idx: number, patch: Partial<Variant>) =>
    setDraft((d) => ({ ...d, variants: d.variants.map((v, i) => (i === idx ? { ...v, ...patch } : v)) }));

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (draft.name.trim().length < 3) next.name = 'Mínimo 3 caracteres.';
    if (!(draft.price > 0)) next.price = 'El precio debe ser mayor a cero.';
    if (draft.compareAt !== undefined && draft.compareAt <= draft.price) next.compareAt = 'Debe ser mayor al precio de venta.';
    if (draft.description.trim().length < 10) next.description = 'Describilo en al menos 10 caracteres.';
    if (draft.variants.some((v) => !v.label.trim())) next.variants = 'Cada variante necesita un nombre.';
    setErrors(next);
    if (Object.keys(next).length) return;

    const product: Product = {
      id: draft.id ?? randomId('p'),
      slug: draft.slug || slugify(draft.name),
      name: draft.name.trim(),
      brand: draft.brand,
      category: draft.category,
      price: Number(draft.price),
      compareAt: draft.compareAt ? Number(draft.compareAt) : undefined,
      description: draft.description.trim(),
      specs: textToSpecs(specsText),
      tags: tagsText.split(',').map((t) => t.trim()).filter(Boolean),
      variants: draft.variants.map((v) => ({ ...v, label: v.label.trim(), priceDelta: Number(v.priceDelta), stock: Number(v.stock) })),
      palette: draft.palette,
      featured: draft.featured,
      offer: draft.offer,
      archived: draft.archived,
      sales: draft.sales ?? 0,
      createdAt: draft.createdAt ?? new Date().toISOString(),
    };

    setSaving(true);
    try {
      await adminApi.saveProduct(product);
      notify('success', draft.id ? 'Producto actualizado' : 'Producto creado', product.name);
      onClose();
    } catch (err) {
      const message = err instanceof AppError ? err.message : errorMessage(err);
      notify('error', 'No se pudo guardar', message);
      setErrors({ form: message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5 md:grid-cols-2">
      <div className="md:col-span-2"><TextField label="Nombre" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} error={errors.name} /></div>
      <SelectField label="Marca" value={draft.brand} onChange={(e) => setDraft({ ...draft, brand: e.target.value })} options={BRANDS.map((b) => ({ value: b, label: b }))} />
      <SelectField label="Categoría" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value as CategoryId })} options={CATEGORIES.map((c) => ({ value: c.id, label: c.name }))} />
      <TextField label="Precio (ARS)" type="number" min={0} value={draft.price || ''} onChange={(e) => setDraft({ ...draft, price: Number(e.target.value) })} error={errors.price} />
      <TextField label="Precio de referencia (opcional)" type="number" min={0} value={draft.compareAt ?? ''} onChange={(e) => setDraft({ ...draft, compareAt: e.target.value ? Number(e.target.value) : undefined })} error={errors.compareAt} hint="Se muestra tachado." />
      <div className="md:col-span-2"><TextAreaField label="Descripción" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} error={errors.description} /></div>
      <TextAreaField label="Especificaciones" hint="Una por línea, formato Clave: valor." value={specsText} onChange={(e) => setSpecsText(e.target.value)} rows={4} />
      <TextAreaField label="Etiquetas" hint="Separadas por coma." value={tagsText} onChange={(e) => setTagsText(e.target.value)} rows={4} />

      <fieldset className="md:col-span-2 rounded-2xl border border-neutral-200 p-4">
        <legend className="px-2 text-xs font-semibold text-ink-700">Variantes y stock</legend>
        <div className="flex flex-col gap-3">
          {draft.variants.map((v, i) => (
            <div key={v.id} className="grid gap-3 sm:grid-cols-[1fr_140px_120px_auto] sm:items-end">
              <TextField label={`Variante ${i + 1}`} value={v.label} onChange={(e) => setVariant(i, { label: e.target.value })} />
              <TextField label="Diferencia de precio" type="number" value={v.priceDelta} onChange={(e) => setVariant(i, { priceDelta: Number(e.target.value) })} />
              <TextField label="Stock" type="number" min={0} value={v.stock} onChange={(e) => setVariant(i, { stock: Number(e.target.value) })} />
              <Button type="button" variant="ghost" size="sm" disabled={draft.variants.length === 1} onClick={() => setDraft({ ...draft, variants: draft.variants.filter((_, j) => j !== i) })} aria-label={`Quitar variante ${v.label}`}>
                <Trash2 className="h-4 w-4" aria-hidden />
              </Button>
            </div>
          ))}
          {errors.variants && <p role="alert" className="text-xs text-red-600">{errors.variants}</p>}
          <div>
            <Button type="button" variant="secondary" size="sm" onClick={() => setDraft({ ...draft, variants: [...draft.variants, { id: randomId('var'), label: '', priceDelta: 0, stock: 0 }] })}>
              <Plus className="h-4 w-4" aria-hidden /> Agregar variante
            </Button>
          </div>
        </div>
      </fieldset>

      <div className="flex flex-wrap gap-6 md:col-span-2">
        <Checkbox label="Destacado en la portada" checked={draft.featured} onChange={(v) => setDraft({ ...draft, featured: v })} />
        <Checkbox label="En oferta" checked={draft.offer} onChange={(v) => setDraft({ ...draft, offer: v })} />
        <Checkbox label="Visible en la tienda" checked={!draft.archived} onChange={(v) => setDraft({ ...draft, archived: !v })} />
      </div>

      {errors.form && <p role="alert" className="text-sm text-red-600 md:col-span-2">{errors.form}</p>}
      <div className="flex justify-end gap-3 md:col-span-2">
        <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button type="submit" loading={saving}>{draft.id ? 'Guardar cambios' : 'Crear producto'}</Button>
      </div>
    </form>
  );
}

export function ProductsAdmin() {
  const products = useDb((s) => s.products);
  const notify = useToasts((s) => s.notify);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Draft | null>(null);
  const [showArchived, setShowArchived] = useState(false);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products
      .filter((p) => (showArchived ? true : !p.archived))
      .filter((p) => !q || `${p.name} ${p.brand}`.toLowerCase().includes(q));
  }, [products, query, showArchived]);

  const toggleArchive = async (p: Product) => {
    try {
      await adminApi.saveProduct({ ...p, archived: !p.archived, featured: p.archived ? p.featured : false, offer: p.archived ? p.offer : false });
      notify('info', p.archived ? 'Producto restaurado' : 'Producto archivado', p.name);
    } catch (err) {
      notify('error', 'No se pudo actualizar', errorMessage(err));
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-4">
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por nombre o marca" aria-label="Buscar productos" className="w-full rounded-full border border-neutral-300 px-4 py-2 text-sm focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30 md:w-72" />
          <Checkbox label="Mostrar archivados" checked={showArchived} onChange={setShowArchived} />
        </div>
        <Button onClick={() => setEditing(emptyDraft())}><Plus className="h-4 w-4" aria-hidden /> Nuevo producto</Button>
      </div>

      {rows.length === 0 ? (
        <EmptyState title="No hay productos para mostrar" description={query ? 'Probá con otro término.' : 'Creá el primer producto para empezar a vender.'} action={!query ? <Button onClick={() => setEditing(emptyDraft())}>Crear producto</Button> : undefined} />
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-neutral-200 bg-white">
          <table className="w-full min-w-[820px] text-left text-sm">
            <caption className="sr-only">Catálogo de productos</caption>
            <thead className="bg-neutral-50 text-[11px] uppercase tracking-wide text-ink-500">
              <tr>
                <th scope="col" className="px-5 py-4">Producto</th>
                <th scope="col" className="px-5 py-4">Categoría</th>
                <th scope="col" className="px-5 py-4">Precio</th>
                <th scope="col" className="px-5 py-4">Stock</th>
                <th scope="col" className="px-5 py-4">Estado</th>
                <th scope="col" className="px-5 py-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {rows.map((p) => (
                <tr key={p.id} className={p.archived ? 'opacity-60' : undefined}>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <ProductImage product={p} className="h-11 w-11 shrink-0 rounded-xl" />
                      <div>
                        <p className="font-medium">{p.name} {p.featured && <Star className="inline h-3 w-3 fill-violet-600 text-violet-600" aria-label="Destacado" />}</p>
                        <p className="text-xs text-ink-500">{p.brand} · {p.variants.length} {p.variants.length === 1 ? 'variante' : 'variantes'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-ink-600">{CATEGORIES.find((c) => c.id === p.category)?.name}</td>
                  <td className="px-5 py-4 font-medium">{currency.format(p.price)}</td>
                  <td className="px-5 py-4">
                    <span className={totalStock(p) === 0 ? 'font-semibold text-red-600' : ''}>{totalStock(p)} u.</span>
                  </td>
                  <td className="px-5 py-4">
                    {p.archived ? <Badge tone="gray">Archivado</Badge> : p.offer ? <Badge tone="violet">Oferta</Badge> : <Badge tone="green">Activo</Badge>}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="secondary" onClick={() => setEditing({ ...p })}><Pencil className="h-3.5 w-3.5" aria-hidden /> Editar</Button>
                      <Button size="sm" variant="ghost" onClick={() => toggleArchive(p)}>
                        {p.archived ? <><RotateCcw className="h-3.5 w-3.5" aria-hidden /> Restaurar</> : <><Archive className="h-3.5 w-3.5" aria-hidden /> Archivar</>}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? 'Editar producto' : 'Nuevo producto'} size="lg">
        {editing && <ProductEditor key={editing.id ?? 'new'} initial={editing} onClose={() => setEditing(null)} />}
      </Modal>
    </div>
  );
}
