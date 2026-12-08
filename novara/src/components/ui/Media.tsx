import { useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { cn } from '@/lib/cn';
import { currency } from '@/lib/money';
import type { Product } from '@/types';

/** Foto de demostración estable por producto y posición (picsum.photos). Reemplazable con `product.images`. */
export const productPhoto = (product: Pick<Product, 'slug' | 'images'>, index = 0, size = 800): string =>
  product.images?.[index] ?? `https://picsum.photos/seed/novara-${product.slug}-${index}/${size}/${size}`;

/**
 * Fotografía del producto con degradado de la paleta como fondo mientras carga
 * o si la imagen falla (así nunca queda un hueco roto). `shade` es el índice de la foto en la galería.
 */
export function ProductImage({ product, shade = 0, className, priority = false }: { product: Pick<Product, 'name' | 'palette' | 'slug' | 'images'>; shade?: number; className?: string; priority?: boolean }) {
  const [from, to] = product.palette;
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const angle = 120 + shade * 35;
  return (
    <div className={cn('relative overflow-hidden', className)} style={{ background: `linear-gradient(${angle}deg, ${from} 0%, ${to} 100%)` }}>
      {!failed && (
        <img
          key={`${product.slug}-${shade}`}
          src={productPhoto(product, shade)}
          alt={`${product.name}${shade ? `, vista ${shade + 1}` : ''}`}
          width={800}
          height={800}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={cn('absolute inset-0 h-full w-full object-cover transition-opacity duration-500', loaded ? 'opacity-100' : 'opacity-0')}
        />
      )}
      {(failed || !loaded) && (
        <span aria-hidden className="absolute inset-0 flex select-none items-center justify-center font-display text-7xl font-extrabold text-white/25">
          {product.name.charAt(0)}
        </span>
      )}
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
