import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Trash2, Minus, Plus, AlertTriangle } from 'lucide-react';
import { useCart, useToasts, cartKey } from '@/store/client';
import { useDb } from '@/store/db';
import { useCartView } from '@/hooks/useCartView';
import { usePageMeta } from '@/hooks/usePageMeta';
import { OrderSummary } from '@/components/cart/OrderSummary';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Feedback';
import { ProductImage } from '@/components/ui/Media';
import { checkCoupon, currency } from '@/lib/money';
import { AppError, errorMessage } from '@/lib/errors';
import { cn } from '@/lib/cn';

export function CartPage() {
  usePageMeta('Carrito', 'Revisá los productos de tu carrito antes de finalizar la compra.');
  const navigate = useNavigate();
  const view = useCartView();
  const { lines, setQty, removeLine, setCoupon, clear } = useCart();
  const notify = useToasts((s) => s.notify);
  const coupons = useDb((s) => s.coupons);
  const [code, setCode] = useState('');
  const [couponError, setCouponError] = useState<string>();

  const applyCoupon = (e: FormEvent) => {
    e.preventDefault();
    const normalized = code.trim().toUpperCase();
    if (!normalized) return setCouponError('Ingresá un código.');
    const coupon = coupons.find((c) => c.code === normalized);
    const check = checkCoupon(coupon, view.subtotal);
    if (!check.valid) return setCouponError(check.reason);
    setCouponError(undefined);
    setCoupon(normalized);
    setCode('');
    notify('success', 'Cupón aplicado', `Ahorrás ${currency.format(check.discount)}`);
  };

  if (lines.length === 0) {
    return (
      <section className="mx-auto max-w-3xl px-6 pb-24 pt-16">
        <EmptyState
          icon={<ShoppingBag className="h-10 w-10" aria-hidden />}
          title="Tu carrito está vacío"
          description="Explorá el catálogo y agregá los productos que te interesen."
          action={<Link to="/catalogo"><Button>Ir al catálogo</Button></Link>}
        />
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 md:pt-10">
      <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Tu carrito</h1>
      <p className="mt-2 text-sm text-ink-500">{view.itemCount} {view.itemCount === 1 ? 'producto' : 'productos'}</p>

      {view.removedLines > 0 && (
        <div role="alert" className="mt-6 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
          Quitamos {view.removedLines} {view.removedLines === 1 ? 'producto' : 'productos'} que ya no están disponibles.
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-8 md:mt-10 lg:grid-cols-[1fr_380px] lg:gap-10">
        <ul className="flex flex-col divide-y divide-neutral-200 rounded-3xl border border-neutral-200 bg-white">
          {view.priced.map((p) => {
            const key = cartKey(p.line.productId, p.line.variantId);
            const variantLabel = p.product.variants.find((v) => v.id === p.line.variantId)?.label;
            return (
              <li key={key} className="flex gap-4 p-4 sm:gap-5 sm:p-5">
                <Link to={`/producto/${p.product.slug}`} className="shrink-0" tabIndex={-1} aria-hidden>
                  <ProductImage product={p.product} className="h-20 w-20 rounded-2xl sm:h-24 sm:w-24" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="flex items-start justify-between gap-2 sm:gap-4">
                    <div className="min-w-0">
                      <Link to={`/producto/${p.product.slug}`} className="font-display text-base font-bold leading-snug hover:text-violet-700 sm:text-lg">{p.product.name}</Link>
                      <p className="text-xs text-ink-500">{variantLabel} · {currency.format(p.unitPrice)} c/u</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        removeLine(key);
                        notify('info', 'Producto eliminado del carrito', p.product.name);
                      }}
                      aria-label={`Eliminar ${p.product.name}`}
                      className="rounded-full p-2 text-ink-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </button>
                  </div>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
                    <div className="inline-flex items-center rounded-full border border-neutral-300" role="group" aria-label={`Cantidad de ${p.product.name}`}>
                      <button
                        type="button"
                        aria-label="Quitar uno"
                        disabled={p.line.qty <= 1}
                        onClick={() => {
                          try {
                            setQty(key, p.line.qty - 1, p.available);
                          } catch (err) {
                            notify('error', 'No se pudo actualizar', errorMessage(err));
                          }
                        }}
                        className="p-2.5 hover:text-violet-700 disabled:opacity-30"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden />
                      </button>
                      <span className="min-w-8 text-center text-sm font-semibold" aria-live="polite">{p.line.qty}</span>
                      <button
                        type="button"
                        aria-label="Agregar uno"
                        disabled={p.line.qty >= p.available}
                        onClick={() => {
                          try {
                            setQty(key, p.line.qty + 1, p.available);
                          } catch (err) {
                            notify('error', 'Stock insuficiente', err instanceof AppError ? err.message : errorMessage(err));
                          }
                        }}
                        className="p-2.5 hover:text-violet-700 disabled:opacity-30"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </div>
                    <p className="font-semibold">{currency.format(p.lineTotal)}</p>
                  </div>

                  {p.issue && <p className={cn('text-xs', p.available === 0 ? 'text-red-600' : 'text-amber-700')}>{p.issue}</p>}
                </div>
              </li>
            );
          })}
        </ul>

        <OrderSummary
          totals={view.totals}
          itemCount={view.itemCount}
          couponCode={view.couponState?.valid ? view.couponCode : undefined}
          couponMessage={view.couponState && !view.couponState.valid ? `El cupón ${view.couponCode} no aplica: ${view.couponState.reason}` : undefined}
        >
          <div className="mt-6 flex flex-col gap-4 border-t border-neutral-200 pt-6">
            {view.couponCode ? (
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-violet-50 px-4 py-3 text-sm">
                <span>Cupón <span className="font-mono font-semibold">{view.couponCode}</span></span>
                <button type="button" onClick={() => setCoupon(undefined)} className="text-xs font-medium text-violet-700 underline">Quitar</button>
              </div>
            ) : (
              <form onSubmit={applyCoupon} noValidate className="flex flex-col gap-2">
                <label htmlFor="cupon" className="text-xs font-medium text-ink-700">Código promocional</label>
                <div className="flex gap-2">
                  <input
                    id="cupon"
                    value={code}
                    onChange={(e) => {
                      setCode(e.target.value.toUpperCase());
                      setCouponError(undefined);
                    }}
                    aria-invalid={!!couponError}
                    aria-describedby={couponError ? 'cupon-error' : undefined}
                    placeholder="Ej: BIENVENIDA10"
                    className="flex-1 rounded-xl border border-neutral-300 px-3 py-2.5 font-mono text-sm uppercase focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                  />
                  <Button type="submit" variant="secondary" size="md">Aplicar</Button>
                </div>
                {couponError && <p id="cupon-error" role="alert" className="text-xs text-red-600">{couponError}</p>}
              </form>
            )}

            <Button size="lg" className="w-full" disabled={view.issues.length > 0} onClick={() => navigate('/checkout')}>
              Continuar al checkout
            </Button>
            {view.issues.length > 0 && <p className="text-center text-xs text-red-600">Resolvé los productos sin stock para continuar.</p>}
            <button type="button" onClick={() => { clear(); notify('info', 'Carrito vaciado'); }} className="text-center text-xs text-ink-500 underline">
              Vaciar carrito
            </button>
          </div>
        </OrderSummary>
      </div>
    </section>
  );
}
