import { Link } from 'react-router-dom';
import { Newsletter } from '@/components/home/Newsletter';
import { CATEGORIES } from '@/data/seed';

export function Footer() {
  return (
    <footer className="mt-24 border-t border-neutral-200 bg-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-12 sm:grid-cols-2 md:grid-cols-4 md:gap-12 md:py-16">
        <div>
          <p className="font-display text-2xl font-extrabold text-violet-700">NOVARA</p>
          <p className="mt-4 text-sm leading-relaxed text-ink-500">Tecnología, accesorios y electrónica premium seleccionados con criterio.</p>
        </div>
        <div>
          <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-ink-400">Categorías</p>
          <ul className="flex flex-col gap-2 text-sm">
            {CATEGORIES.map((c) => (
              <li key={c.id}>
                <Link to={`/catalogo?categoria=${c.id}`} className="text-ink-700 hover:text-violet-700">{c.name}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="text-sm">
          <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-ink-400">Ayuda</p>
          <ul className="flex flex-col gap-2 text-ink-700">
            <li><Link to="/cuenta/pedidos" className="hover:text-violet-700">Seguimiento de pedidos</Link></li>
            <li><Link to="/ingresar" className="hover:text-violet-700">Mi cuenta</Link></li>
            <li><span>Envíos a todo el país · Demo sin cobro real</span></li>
          </ul>
        </div>
        <div>
          <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-ink-400">Newsletter</p>
          <Newsletter compact />
        </div>
      </div>
      <div className="border-t border-neutral-100 px-6 py-6 text-center text-xs text-ink-400">
        © {new Date().getFullYear()} NOVARA. Tienda ficticia con fines de demostración. No se procesan pagos reales.
      </div>
    </footer>
  );
}
