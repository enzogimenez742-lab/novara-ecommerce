import { useState, type FormEvent } from 'react';
import { Star } from 'lucide-react';
import { BRANDS, CATEGORIES } from '@/data/seed';
import { Checkbox } from '@/components/ui/Field';
import type { CatalogQuery } from '@/lib/catalog';
import { cn } from '@/lib/cn';
import type { CategoryId } from '@/types';

interface Props {
  query: CatalogQuery;
  onChange: (next: Partial<CatalogQuery>) => void;
  counts: Partial<Record<CategoryId, number>>;
}

const toggleIn = <T,>(list: T[], value: T): T[] => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

const RATINGS = [4, 3, 2] as const;
const inputClass = 'w-full rounded-xl border border-neutral-300 px-3 py-3 text-sm focus:border-violet-500 sm:py-2 focus:outline-none focus:ring-2 focus:ring-violet-500/30';

export function CatalogFilters({ query, onChange, counts }: Props) {
  const [min, setMin] = useState(query.min?.toString() ?? '');
  const [max, setMax] = useState(query.max?.toString() ?? '');
  const [priceError, setPriceError] = useState<string>();

  // Los precios se aplican al salir del campo o al enviar, no en cada tecla.
  const commitPrice = () => {
    const lo = min ? Number(min) : undefined;
    const hi = max ? Number(max) : undefined;
    if (lo !== undefined && hi !== undefined && lo > hi) {
      setPriceError('El mínimo no puede superar al máximo.');
      return;
    }
    setPriceError(undefined);
    onChange({ min: lo, max: hi, page: 1 });
  };

  const onPriceSubmit = (e: FormEvent) => {
    e.preventDefault();
    commitPrice();
  };

  const hasActive =
    query.categories.length > 0 ||
    query.brands.length > 0 ||
    query.min !== undefined ||
    query.max !== undefined ||
    query.minRating > 0 ||
    query.inStock;

  return (
    <aside aria-label="Filtros" className="flex flex-col gap-8">
      {hasActive && (
        <button
          type="button"
          onClick={() => {
            setMin('');
            setMax('');
            setPriceError(undefined);
            onChange({ categories: [], brands: [], min: undefined, max: undefined, minRating: 0, inStock: false, page: 1 });
          }}
          className="self-start text-sm font-medium text-violet-700 underline underline-offset-4"
        >
          Limpiar todos los filtros
        </button>
      )}

      <fieldset>
        <legend className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-400">Categoría</legend>
        <div className="flex flex-col gap-3">
          {CATEGORIES.map((c) => (
            <Checkbox
              key={c.id}
              label={
                <>
                  {c.name} <span className="text-ink-400">({counts[c.id] ?? 0})</span>
                </>
              }
              checked={query.categories.includes(c.id)}
              onChange={() => onChange({ categories: toggleIn(query.categories, c.id), page: 1 })}
            />
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-400">Marca</legend>
        <div className="flex flex-col gap-3">
          {BRANDS.map((b) => (
            <Checkbox key={b} label={b} checked={query.brands.includes(b)} onChange={() => onChange({ brands: toggleIn(query.brands, b), page: 1 })} />
          ))}
        </div>
      </fieldset>

      <form onSubmit={onPriceSubmit} noValidate>
        <fieldset>
          <legend className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-400">Precio (ARS)</legend>
          <div className="flex items-center gap-2">
            <label className="sr-only" htmlFor="precio-min">
              Precio mínimo
            </label>
            <input
              id="precio-min"
              inputMode="numeric"
              placeholder="Mín."
              value={min}
              onChange={(e) => setMin(e.target.value.replace(/\D/g, ''))}
              onBlur={commitPrice}
              aria-invalid={!!priceError}
              className={inputClass}
            />
            <span className="text-ink-400" aria-hidden>
              –
            </span>
            <label className="sr-only" htmlFor="precio-max">
              Precio máximo
            </label>
            <input
              id="precio-max"
              inputMode="numeric"
              placeholder="Máx."
              value={max}
              onChange={(e) => setMax(e.target.value.replace(/\D/g, ''))}
              onBlur={commitPrice}
              aria-invalid={!!priceError}
              className={inputClass}
            />
          </div>
          {priceError && (
            <p role="alert" className="mt-2 text-xs text-red-600">
              {priceError}
            </p>
          )}
        </fieldset>
      </form>

      <fieldset>
        <legend className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-400">Valoración</legend>
        <div className="flex flex-col gap-2">
          {RATINGS.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={query.minRating === r}
              onClick={() => onChange({ minRating: query.minRating === r ? 0 : r, page: 1 })}
              className={cn(
                'flex min-h-[44px] items-center gap-2 rounded-xl px-3 py-2 text-sm transition',
                query.minRating === r ? 'bg-violet-50 text-violet-800 ring-1 ring-violet-300' : 'hover:bg-neutral-100',
              )}
            >
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className={cn('h-3.5 w-3.5', i < r ? 'fill-amber-400 text-amber-400' : 'text-neutral-300')} aria-hidden />
              ))}
              <span>y más</span>
            </button>
          ))}
        </div>
      </fieldset>

      <Checkbox label="Solo con stock disponible" checked={query.inStock} onChange={(v) => onChange({ inStock: v, page: 1 })} />
    </aside>
  );
}
