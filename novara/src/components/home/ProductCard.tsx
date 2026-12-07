import { Link } from 'react-router-dom';
import { ProductImage, Price, Stars, Badge } from '@/components/ui/Media';
import { FavoriteButton } from '@/components/ui/FavoriteButton';
import { ratingOf, totalStock, minPrice } from '@/lib/catalog';
import { useDb } from '@/store/db';
import type { Product } from '@/types';

/** Tarjeta de producto reutilizable en catálogo, portada y relacionados. */
export function ProductCard({ product }: { product: Product }) {
  const reviews = useDb((s) => s.reviews);
  const { average, count } = ratingOf(product.id, reviews);
  const stock = totalStock(product);
  const from = minPrice(product);
  const multiple = product.variants.length > 1;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white transition duration-300 hover:-translate-y-1 hover:border-violet-200 hover:shadow-lift sm:rounded-3xl">
      <div className="relative">
        <Link to={`/producto/${product.slug}`} tabIndex={-1} aria-hidden className="block">
          <ProductImage product={product} className="aspect-square transition duration-700 group-hover:scale-[1.04] sm:aspect-[4/3]" />
        </Link>
        <div className="absolute left-2 top-2 flex max-w-[calc(100%-3.5rem)] flex-wrap gap-1 sm:left-3 sm:top-3 sm:gap-1.5">
          {product.offer && <Badge>Oferta</Badge>}
          {stock === 0 && <Badge tone="gray">Sin stock</Badge>}
          {stock > 0 && stock <= 3 && <Badge tone="amber">Últimas unidades</Badge>}
        </div>
        <FavoriteButton productId={product.id} name={product.name} className="absolute right-2 top-2 z-10 sm:right-3 sm:top-3" />
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-3 sm:gap-2 sm:p-5">
        <p className="truncate text-[11px] font-medium uppercase tracking-wide text-ink-400 sm:text-xs">{product.brand}</p>
        <h3 className="font-display text-sm font-bold leading-snug text-ink-900 sm:text-lg">
          <Link to={`/producto/${product.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {product.name}
          </Link>
        </h3>
        <Stars value={average} count={count} />
        <div className="mt-auto pt-2 sm:pt-3">
          {multiple && <p className="mb-0.5 text-[11px] text-ink-500 sm:mb-1 sm:text-xs">Desde</p>}
          <Price compact value={multiple ? from : product.price} compareAt={multiple ? undefined : product.compareAt} />
        </div>
      </div>
    </article>
  );
}
