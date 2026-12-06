import { Heart } from 'lucide-react';
import { useFavorites, useToasts } from '@/store/client';
import { cn } from '@/lib/cn';

export function FavoriteButton({ productId, name, className }: { productId: string; name: string; className?: string }) {
  const active = useFavorites((s) => s.ids.includes(productId));
  const toggle = useFavorites((s) => s.toggle);
  const notify = useToasts((s) => s.notify);
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={active ? `Quitar ${name} de favoritos` : `Agregar ${name} a favoritos`}
      onClick={() => {
        toggle(productId);
        notify('info', active ? 'Quitado de favoritos' : 'Guardado en favoritos', name);
      }}
      className={cn(
        'rounded-full bg-white/90 p-2 shadow-sm transition hover:scale-110 active:scale-95',
        className,
      )}
    >
      <Heart className={cn('h-4 w-4 transition', active ? 'fill-violet-600 text-violet-600' : 'text-ink-500')} aria-hidden />
    </button>
  );
}
