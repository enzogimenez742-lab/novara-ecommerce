import { useState } from 'react';
import { ProductImage } from '@/components/ui/Media';
import type { Product } from '@/types';
import { cn } from '@/lib/cn';

/** Galería con miniaturas navegables con teclado. */
export function ProductGallery({ product }: { product: Product }) {
  const [index, setIndex] = useState(0);
  const shades = [0, 1, 2];
  return (
    <div className="flex flex-col gap-4 md:flex-row-reverse md:gap-6">
      <ProductImage product={product} shade={shades[index]} className="aspect-[4/3] w-full rounded-[1.75rem] shadow-card sm:aspect-square sm:rounded-[2rem] md:flex-1" />
      <div role="tablist" aria-label="Miniaturas" className="flex gap-2.5 sm:gap-3 md:flex-col">
        {shades.map((s, i) => (
          <button
            key={s}
            type="button"
            role="tab"
            aria-selected={index === i}
            aria-label={`Ver imagen ${i + 1} de ${shades.length}`}
            onClick={() => setIndex(i)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight' || e.key === 'ArrowDown') setIndex((v) => (v + 1) % shades.length);
              if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') setIndex((v) => (v - 1 + shades.length) % shades.length);
            }}
            className={cn('h-16 w-16 overflow-hidden rounded-2xl ring-2 transition sm:h-20 sm:w-20', index === i ? 'ring-violet-600' : 'ring-transparent hover:ring-violet-200')}
          >
            <ProductImage product={product} shade={s} className="h-full w-full" />
          </button>
        ))}
      </div>
    </div>
  );
}
