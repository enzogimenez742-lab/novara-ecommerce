import { Link } from 'react-router-dom';
import { ArrowRight, Cpu, Headphones, Smartphone, Watch, Laptop, Lightbulb, Cable } from 'lucide-react';
import { CATEGORIES, BRANDS } from '@/data/seed';
import { useDb } from '@/store/db';
import { ProductCard } from './ProductCard';
import type { CategoryId, Product } from '@/types';
import type { ReactNode } from 'react';

const CATEGORY_ICONS: Record<CategoryId, ReactNode> = {
  audio: <Headphones className="h-6 w-6" aria-hidden />,
  smartphones: <Smartphone className="h-6 w-6" aria-hidden />,
  computadoras: <Laptop className="h-6 w-6" aria-hidden />,
  accesorios: <Cable className="h-6 w-6" aria-hidden />,
  hogar: <Lightbulb className="h-6 w-6" aria-hidden />,
  wearables: <Watch className="h-6 w-6" aria-hidden />,
};

export function SectionHeader({ eyebrow, title, linkTo, linkLabel }: { eyebrow: string; title: string; linkTo?: string; linkLabel?: string }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 md:mb-10">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-600">{eyebrow}</p>
        <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-3xl md:text-4xl">{title}</h2>
      </div>
      {linkTo && (
        <Link to={linkTo} className="inline-flex items-center gap-1.5 text-sm font-medium text-violet-700 hover:gap-2.5">
          {linkLabel ?? 'Ver todo'} <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      )}
    </div>
  );
}

export function CategoryGrid() {
  const products = useDb((s) => s.products);
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-6">
      {CATEGORIES.map((c) => {
        const count = products.filter((p) => p.category === c.id && !p.archived).length;
        return (
          <Link
            key={c.id}
            to={`/catalogo?categoria=${c.id}`}
            className="group flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-white p-4 transition hover:border-violet-300 hover:shadow-card sm:gap-4 sm:rounded-3xl sm:p-6"
          >
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-violet-50 text-violet-600 transition group-hover:bg-violet-600 group-hover:text-white">
              {CATEGORY_ICONS[c.id]}
            </span>
            <div>
              <p className="font-display text-base font-bold sm:text-lg">{c.name}</p>
              <p className="text-xs text-ink-500">{count} productos</p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

export function ProductRail({ products }: { products: Product[] }) {
  if (products.length === 0) {
    return <p className="rounded-3xl border border-dashed border-neutral-300 py-12 text-center text-sm text-ink-500">Todavía no hay productos en esta selección.</p>;
  }
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}

export function BrandStrip() {
  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
      {BRANDS.map((b) => (
        <li key={b}>
          <Link to={`/catalogo?marca=${encodeURIComponent(b)}`} className="flex items-center justify-center gap-2 rounded-2xl border border-neutral-200 bg-white px-4 py-6 font-display text-lg font-bold text-ink-700 transition hover:border-violet-300 hover:text-violet-700">
            <Cpu className="h-4 w-4 text-violet-400" aria-hidden />
            {b}
          </Link>
        </li>
      ))}
    </ul>
  );
}
