import { Link } from 'react-router-dom';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Button } from '@/components/ui/Button';

export function NotFoundPage() {
  usePageMeta('Página no encontrada');
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center px-6 py-32 text-center">
      <p className="font-display text-7xl font-extrabold text-violet-600">404</p>
      <h1 className="mt-4 font-display text-2xl font-bold">No encontramos esta página</h1>
      <p className="mt-3 text-ink-500">Puede que el enlace esté desactualizado o que el producto ya no esté disponible.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/"><Button>Ir al inicio</Button></Link>
        <Link to="/catalogo"><Button variant="secondary">Ver catálogo</Button></Link>
      </div>
    </section>
  );
}
