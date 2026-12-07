import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, SearchX, X } from 'lucide-react';
import { useDb } from '@/store/db';
import { usePageMeta } from '@/hooks/usePageMeta';
import { applyCatalog, parseQuery, PAGE_SIZE, SORT_OPTIONS, toParams, type CatalogQuery } from '@/lib/catalog';
import { CATEGORIES } from '@/data/seed';
import { CatalogFilters } from '@/components/catalog/CatalogFilters';
import { ProductCard } from '@/components/home/ProductCard';
import { Button } from '@/components/ui/Button';
import { EmptyState, Skeleton } from '@/components/ui/Feedback';
import { Pagination } from '@/components/ui/Media';
import { Modal } from '@/components/ui/Modal';
import type { CategoryId } from '@/types';

export function CatalogPage() {
  const [params, setParams] = useSearchParams();
  const query = useMemo(() => parseQuery(params), [params]);
  const products = useDb((s) => s.products);
  const reviews = useDb((s) => s.reviews);
  const [loading, setLoading] = useState(false);
  const [mobileFilters, setMobileFilters] = useState(false);

  const categoryName = query.categories.length === 1 ? CATEGORIES.find((c) => c.id === query.categories[0])?.name : undefined;
  usePageMeta(categoryName ?? (query.q ? `Búsqueda: ${query.q}` : 'Catálogo'), 'Catálogo NOVARA: filtrá por categoría, precio, marca y valoración.');

  // Muestra el estado de carga en cada cambio de filtros, como lo haría una consulta al servidor.
  const key = params.toString();
  useEffect(() => {
    setLoading(true);
    const id = window.setTimeout(() => setLoading(false), 280);
    return () => window.clearTimeout(id);
  }, [key]);

  const result = useMemo(() => applyCatalog(products, reviews, query), [products, reviews, query]);

  const counts = useMemo(() => {
    const out: Partial<Record<CategoryId, number>> = {};
    for (const c of CATEGORIES) out[c.id] = products.filter((p) => p.category === c.id && !p.archived).length;
    return out;
  }, [products]);

  const update = (next: Partial<CatalogQuery>) => {
    setParams(toParams({ ...query, ...next }), { replace: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const reset = () => setParams(new URLSearchParams(), { replace: true });

  const activeChips = [
    ...query.categories.map((c) => ({ label: CATEGORIES.find((x) => x.id === c)?.name ?? c, remove: () => update({ categories: query.categories.filter((x) => x !== c), page: 1 }) })),
    ...query.brands.map((b) => ({ label: b, remove: () => update({ brands: query.brands.filter((x) => x !== b), page: 1 }) })),
    ...(query.q ? [{ label: `“${query.q}”`, remove: () => update({ q: '', page: 1 }) }] : []),
    ...(query.minRating > 0 ? [{ label: `${query.minRating}★ y más`, remove: () => update({ minRating: 0, page: 1 }) }] : []),
    ...(query.inStock ? [{ label: 'En stock', remove: () => update({ inStock: false, page: 1 }) }] : []),
  ];

  const filtersProps = { query, onChange: update, counts };

  return (
    <section className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 md:pt-10">
      <nav aria-label="Migas de pan" className="mb-4 text-xs text-ink-500 md:mb-6">
        <Link to="/" className="hover:text-violet-700">Inicio</Link> <span aria-hidden>/</span>{' '}
        <span className="text-ink-900">{categoryName ?? 'Catálogo'}</span>
      </nav>

      <header className="mb-6 flex flex-col gap-4 md:mb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{categoryName ?? 'Catálogo'}</h1>
          <p className="mt-2 text-sm text-ink-500" aria-live="polite">
            {loading ? 'Actualizando resultados…' : `${result.total} ${result.total === 1 ? 'producto' : 'productos'}`}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="secondary" size="sm" className="lg:hidden" onClick={() => setMobileFilters(true)}>
            <SlidersHorizontal className="h-4 w-4" aria-hidden /> Filtros
          </Button>
          <label htmlFor="orden" className="sr-only">Ordenar por</label>
          <select
            id="orden"
            value={query.sort}
            onChange={(e) => update({ sort: e.target.value as CatalogQuery['sort'], page: 1 })}
            className="rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
      </header>

      {activeChips.length > 0 && (
        <ul className="mb-8 flex flex-wrap gap-2" aria-label="Filtros activos">
          {activeChips.map((chip) => (
            <li key={chip.label}>
              <button type="button" onClick={chip.remove} className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-3 py-1.5 text-xs font-medium text-violet-800 hover:bg-violet-100">
                {chip.label} <X className="h-3 w-3" aria-hidden /> <span className="sr-only">Quitar filtro</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_1fr] lg:gap-10">
        <div className="hidden lg:block">
          <CatalogFilters {...filtersProps} />
        </div>

        <div>
          {loading ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-3" aria-label="Cargando productos">
              {Array.from({ length: PAGE_SIZE / 2 }).map((_, i) => (
                <Skeleton key={i} className="h-64 sm:h-80" />
              ))}
            </div>
          ) : result.items.length === 0 ? (
            <EmptyState
              icon={<SearchX className="h-8 w-8" aria-hidden />}
              title="No encontramos productos con esos filtros"
              description="Probá quitando algún filtro o buscando con otros términos."
              action={<Button variant="secondary" size="sm" onClick={reset}>Ver todo el catálogo</Button>}
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-3">
                {result.items.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
              <Pagination page={result.page} totalPages={result.totalPages} onChange={(p) => update({ page: p })} />
            </>
          )}
        </div>
      </div>

      <Modal open={mobileFilters} onClose={() => setMobileFilters(false)} title="Filtros">
        <CatalogFilters {...filtersProps} />
        <div className="mt-8 sticky bottom-0 bg-white pt-4">
          <Button className="w-full" onClick={() => setMobileFilters(false)}>
            Ver {result.total} {result.total === 1 ? 'producto' : 'productos'}
          </Button>
        </div>
      </Modal>
    </section>
  );
}
