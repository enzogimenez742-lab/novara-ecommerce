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
    <article className="group relative flex flex-col overflow-hidden rounded-3xl border border-neutral-200 bg-white transition duration-300 hover:-translate-y-1 hover:border-violet-200 hover:shadow-lift">
      <div className="relative">
        <Link to={`/producto/${product.slug}`} tabIndex={-1} aria-hidden className="block">
          <ProductImage product={product} className="aspect-[4/3] transition duration-700 group-hover:scale-[1.04]" />
        </Link>
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.offer && <Badge>Oferta</Badge>}
          {stock === 0 && <Badge tone="gray">Sin stock</Badge>}
          {stock > 0 && stock <= 3 && <Badge tone="amber">Últimas unidades</Badge>}
        </div>
        <FavoriteButton productId={product.id} name={product.name} className="absolute right-3 top-3 z-10" />
      </div>

      <div className="flex flex-1 flex-col gap-2 p-5">
        <p className="text-xs font-medium uppercase tracking-wide text-ink-400">{product.brand}</p>
        <h3 className="font-display text-lg font-bold leading-snug text-ink-900">
          <Link to={`/producto/${product.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {product.name}
          </Link>
        </h3>
        <Stars value={average} count={count} />
        <div className="mt-auto pt-3">
          {multiple && <p className="mb-1 text-xs text-ink-500">Desde</p>}
          <Price value={multiple ? from : product.price} compareAt={multiple ? undefined : product.compareAt} />
        </div>
      </div>
    </article>
  );
}
