import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Truck, Zap } from 'lucide-react';
import { useDb } from '@/store/db';
import { useCart, useToasts } from '@/store/client';
import { usePageMeta } from '@/hooks/usePageMeta';
import { ProductGallery } from '@/components/product/ProductGallery';
import { ReviewsSection } from '@/components/product/ReviewsSection';
import { FavoriteButton } from '@/components/ui/FavoriteButton';
import { Badge, Price, Stars } from '@/components/ui/Media';
import { Button } from '@/components/ui/Button';
import { CATEGORIES } from '@/data/seed';
import { ProductCard } from '@/components/home/ProductCard';
import { SectionHeader } from '@/components/home/Sections';
import { ratingOf, totalStock } from '@/lib/catalog';
import { errorMessage, AppError } from '@/lib/errors';
import { cn } from '@/lib/cn';
import { currency, unitPrice } from '@/lib/money';

export function ProductPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const product = useDb((s) => s.products.find((p) => p.slug === slug && !p.archived));
  const products = useDb((s) => s.products);
  const reviews = useDb((s) => s.reviews);
  const addLine = useCart((s) => s.addLine);
  const notify = useToasts((s) => s.notify);

  usePageMeta(product?.name ?? 'Producto', product ? `${product.name} de ${product.brand}. ${product.description.slice(0, 140)}` : undefined);

  const [variantId, setVariantId] = useState<string | undefined>(product?.variants[0]?.id);
  const [qty, setQty] = useState(1);

  const selected = useMemo(() => {
    if (!product) return undefined;
    return product.variants.find((v) => v.id === (variantId ?? product.variants[0]?.id)) ?? product.variants[0];
  }, [product, variantId]);

  const related = useMemo(
    () => (product ? products.filter((p) => p.category === product.category && p.id !== product.id && !p.archived).slice(0, 4) : []),
    [products, product],
  );

  if (!product || !selected) {
    return (
      <section className="mx-auto max-w-lg px-6 py-32 text-center">
        <p className="font-display text-3xl font-bold">Producto no encontrado</p>
        <p className="mt-3 text-ink-500">Puede que ya no esté disponible o que la dirección sea incorrecta.</p>
        <Link to="/catalogo" className="mt-8 inline-block"><Button>Volver al catálogo</Button></Link>
      </section>
    );
  }

  const rating = ratingOf(product.id, reviews);
  const stock = selected.stock;
  const price = unitPrice(product, selected.id);
  const compareAt = product.compareAt && product.compareAt > product.price ? product.compareAt + (price - product.price) : undefined;
  const maxQty = Math.min(stock, 10);

  const add = (goToCheckout: boolean) => {
    try {
      addLine(product.id, selected.id, qty, stock);
      if (goToCheckout) navigate('/checkout');
      else notify('success', 'Agregado al carrito', `${product.name} · ${selected.label} × ${qty}`);
    } catch (err) {
      notify('error', 'No se pudo agregar', err instanceof AppError ? err.message : errorMessage(err));
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 pb-32 pt-6 sm:px-6 md:pt-10 lg:pb-24">
      <nav aria-label="Migas de pan" className="mb-5 overflow-hidden text-ellipsis whitespace-nowrap text-xs text-ink-500 md:mb-8">
        <Link to="/" className="hover:text-violet-700">Inicio</Link> <span aria-hidden>/</span>{' '}
        <Link to={`/catalogo?categoria=${product.category}`} className="hover:text-violet-700">
          {CATEGORIES.find((c) => c.id === product.category)?.name}
        </Link>{' '}
        <span aria-hidden>/</span>{' '}
        <span className="text-ink-900">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-12">
        <ProductGallery product={product} />

        <div className="flex flex-col gap-5 md:gap-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>{product.brand}</Badge>
            {product.offer && <Badge tone="violet">Oferta</Badge>}
          </div>
          <div className="flex items-start justify-between gap-4">
            <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{product.name}</h1>
            <FavoriteButton productId={product.id} name={product.name} className="border border-neutral-200" />
          </div>
          <div className="flex items-center gap-3">
            <Stars value={rating.average} count={rating.count} size="md" />
            <a href="#reseñas-titulo" className="text-sm text-violet-700 underline underline-offset-4">Ver valoraciones</a>
          </div>

          <div>
            <Price value={price} compareAt={compareAt} className="text-2xl" />
            <p className="mt-2 text-xs text-ink-500">Precio en pesos argentinos. Envío calculado en el checkout.</p>
          </div>

          <p className="leading-relaxed text-ink-700">{product.description}</p>

          {product.variants.length > 1 && (
            <fieldset>
              <legend className="mb-3 text-sm font-semibold">Variante: <span className="font-normal text-ink-500">{selected.label}</span></legend>
              <div className="flex flex-wrap gap-2" role="radiogroup">
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    role="radio"
                    aria-checked={v.id === selected.id}
                    disabled={v.stock === 0}
                    onClick={() => {
                      setVariantId(v.id);
                      setQty(1);
                    }}
                    className={cn(
                      'rounded-xl border px-4 py-2 text-sm transition',
                      v.id === selected.id ? 'border-violet-600 bg-violet-50 font-semibold text-violet-800' : 'border-neutral-300 hover:border-violet-300',
                      v.stock === 0 && 'cursor-not-allowed opacity-40 line-through',
                    )}
                  >
                    {v.label}
                    {v.priceDelta !== 0 && <span className="ml-1 text-xs text-ink-500">(+{currency.format(v.priceDelta)})</span>}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <div className="flex flex-col gap-4 rounded-3xl border border-neutral-200 bg-white p-5 sm:p-6">
            <p className={cn('text-sm font-medium', stock === 0 ? 'text-red-600' : stock <= 5 ? 'text-amber-700' : 'text-emerald-700')} aria-live="polite">
              {stock === 0 ? 'Sin stock por el momento' : stock <= 5 ? `¡Últimas ${stock} unidades!` : `En stock · ${stock} disponibles`}
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <div className="inline-flex items-center rounded-full border border-neutral-300" role="group" aria-label="Cantidad">
                <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Quitar uno" className="p-3 hover:text-violet-700 disabled:opacity-30">
                  <Minus className="h-4 w-4" aria-hidden />
                </button>
                <span className="min-w-10 text-center font-semibold" aria-live="polite">{qty}</span>
                <button type="button" onClick={() => setQty((q) => Math.min(maxQty, q + 1))} disabled={qty >= maxQty} aria-label="Agregar uno" className="p-3 hover:text-violet-700 disabled:opacity-30">
                  <Plus className="h-4 w-4" aria-hidden />
                </button>
              </div>
              <Button size="lg" className="flex-1" disabled={stock === 0} onClick={() => add(false)}>
                <ShoppingBag className="h-4 w-4" aria-hidden /> Agregar al carrito
              </Button>
            </div>
            <Button variant="secondary" className="w-full" disabled={stock === 0} onClick={() => add(true)}>
              <Zap className="h-4 w-4" aria-hidden /> Comprar ahora
            </Button>
            <p className="flex items-center gap-2 text-xs text-ink-500">
              <Truck className="h-4 w-4 text-violet-600" aria-hidden /> Envío estándar gratis desde $150.000 · Retiro sin costo
            </p>
            {totalStock(product) !== stock && <p className="text-xs text-ink-400">El stock es por variante.</p>}
          </div>

          <dl className="grid grid-cols-1 gap-x-6 gap-y-4 border-t border-neutral-200 pt-6 text-sm sm:grid-cols-2">
            {Object.entries(product.specs).map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs uppercase tracking-wide text-ink-400">{k}</dt>
                <dd className="mt-1 font-medium text-ink-900">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="mt-14 md:mt-24">
        <ReviewsSection productId={product.id} />
      </div>

      {related.length > 0 && (
        <div className="mt-14 md:mt-24">
          <SectionHeader eyebrow="Te puede interesar" title="Productos relacionados" />
          <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      )}

      {/* Barra de compra fija: solo en móvil y tablet, para comprar sin volver a buscar el botón. */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-white/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-lift backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-ink-500">{selected.label}</p>
            <p className="font-display text-lg font-bold leading-tight text-ink-900">{currency.format(price)}</p>
          </div>
          <Button size="md" className="shrink-0" disabled={stock === 0} onClick={() => add(false)}>
            <ShoppingBag className="h-4 w-4" aria-hidden /> {stock === 0 ? 'Sin stock' : 'Agregar'}
          </Button>
        </div>
      </div>
    </section>
  );
}
