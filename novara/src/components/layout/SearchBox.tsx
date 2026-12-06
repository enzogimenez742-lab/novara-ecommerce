import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { useDb } from '@/store/db';
import { useDebounce } from '@/hooks/useDebounce';
import { suggest } from '@/lib/catalog';
import { currency } from '@/lib/money';
import { ProductImage } from '@/components/ui/Media';
import { cn } from '@/lib/cn';

/** Buscador con sugerencias en vivo. Navegable con teclado (flechas, Enter, Escape). */
export function SearchBox({ className, onNavigate }: { className?: string; onNavigate?: () => void }) {
  const products = useDb((s) => s.products);
  const navigate = useNavigate();
  const [value, setValue] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const debounced = useDebounce(value, 150);
  const listId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);

  const results = useMemo(() => suggest(products, debounced), [products, debounced]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const submit = (term: string) => {
    setOpen(false);
    onNavigate?.();
    navigate(term.trim() ? `/catalogo?q=${encodeURIComponent(term.trim())}` : '/catalogo');
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(-1, i - 1));
    } else if (e.key === 'Escape') {
      setOpen(false);
    } else if (e.key === 'Enter') {
      if (active >= 0 && results[active]) {
        setOpen(false);
        onNavigate?.();
        navigate(`/producto/${results[active].slug}`);
      } else {
        submit(value);
      }
    }
  };

  return (
    <div ref={wrapRef} className={cn('relative', className)} role="search">
      <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" aria-hidden />
      <input
        type="search"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        role="combobox"
        aria-expanded={open && results.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        placeholder="Buscar productos o marcas"
        aria-label="Buscar productos"
        className="w-full rounded-full border border-neutral-200 bg-neutral-50 py-2.5 pl-11 pr-10 text-sm placeholder:text-ink-400 focus:border-violet-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/30"
      />
      {value && (
        <button
          type="button"
          onClick={() => {
            setValue('');
            setOpen(false);
          }}
          aria-label="Limpiar búsqueda"
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink-400 hover:text-ink-900"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      )}

      {open && debounced.trim().length >= 2 && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-lift animate-fade-in">
          {results.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-ink-500">No encontramos productos para “{debounced}”.</p>
          ) : (
            <ul id={listId} role="listbox" aria-label="Sugerencias">
              {results.map((p, i) => (
                <li key={p.id} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
                  <button
                    type="button"
                    onMouseEnter={() => setActive(i)}
                    onClick={() => {
                      setOpen(false);
                      onNavigate?.();
                      navigate(`/producto/${p.slug}`);
                    }}
                    className={cn('flex w-full items-center gap-3 px-4 py-3 text-left transition', i === active ? 'bg-violet-50' : 'hover:bg-neutral-50')}
                  >
                    <ProductImage product={p} className="h-10 w-10 shrink-0 rounded-lg" />
                    <span className="flex-1">
                      <span className="block text-sm font-medium text-ink-900">{p.name}</span>
                      <span className="block text-xs text-ink-500">{p.brand}</span>
                    </span>
                    <span className="text-sm font-semibold">{currency.format(p.price)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            onClick={() => submit(value)}
            className="flex w-full items-center justify-center border-t border-neutral-100 px-4 py-3 text-sm font-medium text-violet-700 hover:bg-violet-50"
          >
            Ver todos los resultados
          </button>
        </div>
      )}
    </div>
  );
}
