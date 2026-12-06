import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useSession } from '@/store/client';
import { useDb } from '@/store/db';
import { isAdmin } from '@/services/permissions';

/** Exige sesión iniciada. Si no la hay, redirige al login recordando la ruta de origen. */
export function RequireSession({ children }: { children: ReactNode }) {
  const userId = useSession((s) => s.userId);
  const user = useDb((s) => s.users.find((u) => u.id === userId));
  const location = useLocation();
  if (!user) {
    return <Navigate to="/ingresar" replace state={{ from: location.pathname + location.search }} />;
  }
  return <>{children}</>;
}

/** Exige rol administrador. Un cliente autenticado ve un mensaje de acceso denegado. */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const userId = useSession((s) => s.userId);
  const user = useDb((s) => s.users.find((u) => u.id === userId));
  if (!user) return <Navigate to="/ingresar" replace state={{ from: '/admin' }} />;
  if (!isAdmin(user)) {
    return (
      <section className="mx-auto max-w-lg px-6 py-32 text-center">
        <p className="font-display text-3xl font-bold">Acceso restringido</p>
        <p className="mt-3 text-ink-500">Esta sección es solo para administradores de NOVARA.</p>
      </section>
    );
  }
  return <>{children}</>;
}
