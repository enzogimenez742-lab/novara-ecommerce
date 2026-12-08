import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { cn } from '@/lib/cn';
import { currency } from '@/lib/money';
import type { Product } from '@/types';

/**
 * Placeholder fotográfico generado con la paleta del producto.
 * Reemplazar por <img> cuando existan fotografías (ver README, sección "Imágenes").
 * `shade` permite variar el tono para simular una galería.
 */
export function ProductImage({ product, shade = 0, className }: { product: Pick<Product, 'name' | 'palette'>; shade?: number; className?: string }) {
  const [from, to] = product.palette;
  const angle = 120 + shade * 35;
  return (
    <div
      role="img"
      aria-label={`Imagen de ${product.name}`}
      className={cn('relative overflow-hidden', className)}
      style={{ background: `linear-gradient(${angle}deg, ${from} 0%, ${to} 100%)` }}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.35),transparent_55%)]" />
      <span className="absolute inset-0 flex items-center justify-center font-display text-7xl font-extrabold text-white/25 select-none">
        {product.name.charAt(0)}
      </span>
    </div>
  );
}

export function Stars({ value, count, size = 'sm' }: { value: number; count?: number; size?: 'sm' | 'md' }) {
  const cls = size === 'md' ? 'h-5 w-5' : 'h-3.5 w-3.5';
  return (
    <div className="flex items-center gap-1.5">
      <div className="flex" role="img" aria-label={`${value.toFixed(1)} de 5 estrellas`}>
        {Array.from({ length: 5 }).map((_, i) => (
          <Star key={i} className={cn(cls, i < Math.round(value) ? 'fill-amber-400 text-amber-400' : 'text-neutral-300')} aria-hidden />
        ))}
      </div>
      {count !== undefined && <span className="text-xs text-ink-500">({count})</span>}
    </div>
  );
}

export function Price({ value, compareAt, className }: { value: number; compareAt?: number; className?: string }) {
  const discount = compareAt && compareAt > value ? Math.round((1 - value / compareAt) * 100) : null;
  return (
    <div className={cn('flex flex-wrap items-baseline gap-2', className)}>
      <span className="font-display text-xl font-bold text-ink-900">{currency.format(value)}</span>
      {compareAt && compareAt > value && (
        <>
          <span className="text-sm text-ink-400 line-through">{currency.format(compareAt)}</span>
          <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-700">-{discount}%</span>
        </>
      )}
    </div>
  );
}

export function Badge({ children, tone = 'violet' }: { children: ReactNode; tone?: 'violet' | 'green' | 'red' | 'gray' | 'amber' }) {
  const tones = {
    violet: 'bg-violet-100 text-violet-700',
    green: 'bg-emerald-100 text-emerald-700',
    red: 'bg-red-100 text-red-700',
    gray: 'bg-neutral-200 text-ink-700',
    amber: 'bg-amber-100 text-amber-800',
  };
  return <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide', tones[tone])}>{children}</span>;
}

export function Pagination({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (p: number) => void }) {
  if (totalPages <= 1) return null;
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1,
  );
  return (
    <nav aria-label="Paginación" className="mt-12 flex flex-wrap items-center justify-center gap-1">
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        aria-label="Página anterior"
        className="grid h-11 w-11 place-items-center rounded-full hover:bg-neutral-100 disabled:opacity-30 sm:h-9 sm:w-9"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden />
      </button>
      {pages.map((p, i) => (
        <span key={p} className="flex items-center">
          {i > 0 && pages[i - 1] !== p - 1 && <span className="px-2 text-ink-400">…</span>}
          <button
            type="button"
            onClick={() => onChange(p)}
            aria-current={p === page ? 'page' : undefined}
            className={cn(
              'h-11 min-w-11 rounded-full px-3 text-sm transition sm:h-9 sm:min-w-9',
              p === page ? 'bg-violet-600 text-white' : 'hover:bg-neutral-100',
            )}
          >
            {p}
          </button>
        </span>
      ))}
      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page >= totalPages}
        aria-label="Página siguiente"
        className="grid h-11 w-11 place-items-center rounded-full hover:bg-neutral-100 disabled:opacity-30 sm:h-9 sm:w-9"
      >
        <ChevronRight className="h-4 w-4" aria-hidden />
      </button>
    </nav>
  );
}
