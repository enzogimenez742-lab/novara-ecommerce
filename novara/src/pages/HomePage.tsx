import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Truck, PackageSearch } from 'lucide-react';
import { useDb } from '@/store/db';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Button } from '@/components/ui/Button';
import { ProductImage } from '@/components/ui/Media';
import { Newsletter } from '@/components/home/Newsletter';
import { BrandStrip, CategoryGrid, ProductRail, SectionHeader } from '@/components/home/Sections';

function Hero() {
  const featured = useDb((s) => s.products.find((p) => p.slug === 'smartphone-novara-x9' && !p.archived));
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-neutral-50 via-white to-violet-50">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-10 md:grid-cols-2 md:gap-12 md:py-20">
        <div className="animate-fade-up">
          <p className="inline-flex items-center gap-2 rounded-full bg-violet-100 px-4 py-1.5 text-xs font-semibold text-violet-700">
            Nueva colección 2026
          </p>
          <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-ink-900 sm:text-5xl md:mt-6 md:text-7xl md:leading-[1.05]">
            Tecnología que <span className="text-violet-600">se siente</span> premium.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-ink-500 sm:text-lg md:mt-6">
            Equipos seleccionados por su diseño, su rendimiento y su garantía. Envíos a todo el país y retiro sin costo en nuestra tienda.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap md:mt-10">
            <Link to="/catalogo" className="sm:w-auto"><Button size="lg" className="w-full sm:w-auto">Explorar catálogo <ArrowRight className="h-4 w-4" aria-hidden /></Button></Link>
            <Link to="/catalogo?orden=novedades" className="sm:w-auto"><Button size="lg" variant="secondary" className="w-full sm:w-auto">Novedades</Button></Link>
          </div>
        </div>
        <div className="relative animate-fade-in">
          <div className="absolute -inset-6 -z-10 rounded-[3rem] bg-violet-200/40 blur-3xl" aria-hidden />
          {featured ? (
            <Link to={`/producto/${featured.slug}`} className="group block">
              <ProductImage product={featured} className="aspect-[4/3] rounded-[2rem] shadow-lift transition duration-700 group-hover:-translate-y-2 sm:aspect-[4/5] sm:rounded-[2.5rem]" />
            </Link>
          ) : (
            <div className="aspect-[4/3] rounded-[2rem] bg-neutral-200 sm:aspect-[4/5] sm:rounded-[2.5rem]" aria-hidden />
          )}
        </div>
      </div>
    </section>
  );
}

function Promises() {
  const items = [
    { icon: Truck, title: 'Entrega estándar, express o retiro', text: 'Envío gratis en compras desde $150.000 con entrega estándar.' },
    { icon: ShieldCheck, title: 'Compra con datos validados', text: 'Revisamos stock y precios antes de confirmar tu pedido.' },
    { icon: PackageSearch, title: 'Seguimiento de tu pedido', text: 'Seguí cada etapa desde tu cuenta o con tu número de pedido.' },
  ];
  return (
    <section className="border-y border-neutral-200 bg-white">
      <ul className="mx-auto grid max-w-7xl gap-8 px-6 py-10 md:grid-cols-3">
        {items.map((i) => (
          <li key={i.title} className="flex items-start gap-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-violet-50 text-violet-600"><i.icon className="h-5 w-5" aria-hidden /></span>
            <div>
              <p className="font-semibold">{i.title}</p>
              <p className="text-sm text-ink-500">{i.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function HomePage() {
  usePageMeta(null, 'NOVARA: tecnología, accesorios y electrónica premium. Compra online con envío a todo el país.');

  // El selector devuelve la referencia original del store (estable).
  // El filtrado y el orden se hacen afuera, con useMemo, para evitar el bucle infinito de zustand v5.
  const allProducts = useDb((s) => s.products);
  const products = useMemo(() => allProducts.filter((p) => !p.archived), [allProducts]);
  const featured = useMemo(() => products.filter((p) => p.featured).slice(0, 4), [products]);
  const offers = useMemo(() => products.filter((p) => p.offer).slice(0, 4), [products]);
  const bestsellers = useMemo(() => [...products].sort((a, b) => b.sales - a.sales).slice(0, 4), [products]);

  return (
    <>
      <Hero />
      <Promises />

      <section className="mx-auto max-w-7xl px-6 py-14 md:py-24">
        <SectionHeader eyebrow="Categorías" title="Explorá por categoría" />
        <CategoryGrid />
      </section>

      <section className="mx-auto max-w-7xl px-6 pb-14 md:pb-24">
        <SectionHeader eyebrow="Selección" title="Productos destacados" linkTo="/catalogo" />
        <ProductRail products={featured} />
      </section>

      <section className="bg-neutral-100/70 py-14 md:py-24">
        <div className="mx-auto max-w-7xl px-6">
          <SectionHeader eyebrow="Ofertas especiales" title="Precios que no vas a encontrar en otro lado" linkTo="/catalogo?orden=precio-asc" linkLabel="Ver precios" />
          <ProductRail products={offers} />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-14 md:py-24">
        <SectionHeader eyebrow="Lo más comprado" title="Más vendidos" linkTo="/catalogo?orden=popularidad" linkLabel="Ver ranking" />
        <ProductRail products={bestsellers} />
      </section>

      <section className="mx-auto max-w-7xl px-6 pb-14 md:pb-24">
        <SectionHeader eyebrow="Marcas" title="Marcas destacadas" />
        <BrandStrip />
      </section>

      <section className="mx-auto max-w-7xl px-6 pb-14 md:pb-24">
        <div className="rounded-[2rem] bg-gradient-to-r from-violet-600 to-violet-800 px-6 py-12 text-center text-white sm:rounded-[2.5rem] sm:px-8 sm:py-16 md:px-16">
          <h2 className="font-display text-3xl font-extrabold md:text-4xl">Sumate a NOVARA</h2>
          <p className="mx-auto mt-4 max-w-xl text-violet-100">Recibí novedades, lanzamientos y ofertas antes que nadie.</p>
          <div className="mx-auto mt-8 max-w-xl rounded-3xl bg-white p-6 text-left">
            <Newsletter />
          </div>
        </div>
      </section>
    </>
  );
}