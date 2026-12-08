import { useEffect, useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { currency } from '@/lib/money';
import { cn } from '@/lib/cn';

/** Barra de compra fija para móvil: aparece cuando el botón "Agregar al carrito" sale de la pantalla. */
export function MobileBuyBar({ price, disabled, onAdd }: { price: number; disabled: boolean; onAdd: () => void }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const target = document.getElementById('btn-agregar');
    if (!target) return;
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(target);
    return () => io.disconnect();
  }, []);
  return (
    <div
      aria-hidden={!show}
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
      className={cn('fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-neutral-200 bg-white/95 px-4 pt-3 backdrop-blur transition-transform duration-300 lg:hidden', show ? 'translate-y-0' : 'invisible translate-y-full')}
    >
      <div className="min-w-0">
        <p className="text-xs text-ink-500">Precio</p>
        <p className="font-display text-lg font-bold">{currency.format(price)}</p>
      </div>
      <Button className="flex-1" disabled={disabled} onClick={onAdd} tabIndex={show ? 0 : -1}>
        <ShoppingBag className="h-4 w-4" aria-hidden /> Agregar
      </Button>
    </div>
  );
}
