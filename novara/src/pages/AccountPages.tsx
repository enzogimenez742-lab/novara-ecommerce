import { useMemo, useState, type FormEvent } from 'react';
import { Link, NavLink, Outlet, useNavigate, useParams } from 'react-router-dom';
import { MapPin, Package, Pencil, Trash2, User, Heart, LogOut, Plus } from 'lucide-react';
import { useDb } from '@/store/db';
import { useSession, useToasts, useFavorites } from '@/store/client';
import { authApi } from '@/services/auth';
import { ordersApi } from '@/services/orders';
import { delay } from '@/services/net';
import { canCustomerCancel } from '@/services/permissions';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Button } from '@/components/ui/Button';
import { TextField, SelectField } from '@/components/ui/Field';
import { EmptyState } from '@/components/ui/Feedback';
import { Modal } from '@/components/ui/Modal';
import { OrderDetails, OrderStatusBadge, OrderTimeline } from '@/components/account/OrderView';
import { ProductCard } from '@/components/home/ProductCard';
import { formatDate } from '@/lib/format';
import { currency } from '@/lib/money';
import { AppError, errorMessage } from '@/lib/errors';
import { cn } from '@/lib/cn';
import type { Address, User as UserType } from '@/types';

function useCurrentUser(): UserType | undefined {
  const userId = useSession((s) => s.userId);
  return useDb((s) => s.users.find((u) => u.id === userId));
}

/* ------------------------------ Layout ------------------------------ */

export function AccountLayout() {
  usePageMeta('Mi cuenta');
  const user = useCurrentUser();
  const navigate = useNavigate();
  const notify = useToasts((s) => s.notify);
  const links = [
    { to: '/cuenta', label: 'Perfil', icon: User, end: true },
    { to: '/cuenta/direcciones', label: 'Direcciones', icon: MapPin },
    { to: '/cuenta/pedidos', label: 'Pedidos', icon: Package },
    { to: '/favoritos', label: 'Favoritos', icon: Heart },
  ];

  return (
    <section className="mx-auto max-w-7xl px-6 pb-24 pt-10">
      <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-600">Mi cuenta</p>
          <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight">Hola, {user?.name.split(' ')[0]}</h1>
        </div>
        <button
          type="button"
          onClick={() => {
            authApi.logout();
            notify('info', 'Sesión cerrada');
            navigate('/');
          }}
          className="inline-flex items-center gap-2 self-start text-sm text-ink-500 hover:text-red-600"
        >
          <LogOut className="h-4 w-4" aria-hidden /> Cerrar sesión
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[220px_1fr] lg:gap-10">
        <nav aria-label="Secciones de la cuenta" className="-mx-4 sm:mx-0">
          <ul className="flex gap-2 overflow-x-auto px-4 pb-1 sm:px-0 lg:flex-col">
            {links.map((l) => (
              <li key={l.to}>
                <NavLink
                  to={l.to}
                  end={l.end}
                  className={({ isActive }) =>
                    cn('flex items-center gap-3 whitespace-nowrap rounded-2xl px-4 py-3 text-sm transition', isActive ? 'bg-violet-600 text-white' : 'text-ink-700 hover:bg-neutral-100')
                  }
                >
                  <l.icon className="h-4 w-4" aria-hidden /> {l.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------ Perfil ------------------------------ */

export function ProfilePage() {
  usePageMeta('Perfil');
  const user = useCurrentUser();
  const notify = useToasts((s) => s.notify);
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const [saving, setSaving] = useState(false);
  if (!user) return null;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (name.trim().length < 3) next.name = 'El nombre es demasiado corto.';
    if (!/^\+?[0-9\s()-]{7,20}$/.test(phone.trim())) next.phone = 'El teléfono no es válido.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setSaving(true);
    try {
      await authApi.updateProfile(user.id, { name, phone });
      notify('success', 'Perfil actualizado');
    } catch (err) {
      notify('error', 'No se pudo guardar', errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-3xl border border-neutral-200 bg-white p-8">
      <h2 className="font-display text-2xl font-bold">Datos personales</h2>
      <form onSubmit={onSubmit} noValidate className="mt-8 grid max-w-xl gap-5">
        <TextField label="Nombre y apellido" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} />
        <TextField label="Correo electrónico" value={user.email} readOnly disabled hint="El correo es tu identificador y no puede cambiarse en la demo." />
        <TextField label="Teléfono" value={phone} onChange={(e) => setPhone(e.target.value)} error={errors.phone} />
        <div>
          <Button type="submit" loading={saving}>Guardar cambios</Button>
        </div>
      </form>
      <p className="mt-10 text-xs text-ink-400">Cuenta creada el {formatDate(user.createdAt)} · Rol: {user.role === 'admin' ? 'Administrador' : 'Cliente'}</p>
    </div>
  );
}

/* ------------------------------ Direcciones ------------------------------ */

const EMPTY_ADDRESS = { label: 'Casa', recipient: '', street: '', city: '', province: '', zip: '', phone: '' };
const PROVINCES = ['Chaco', 'Buenos Aires', 'Córdoba', 'Corrientes', 'Formosa', 'Misiones', 'Santa Fe', 'Mendoza', 'Tucumán', 'Otra'];

export function AddressesPage() {
  usePageMeta('Direcciones');
  const user = useCurrentUser();
  const notify = useToasts((s) => s.notify);
  const [editing, setEditing] = useState<(Omit<Address, 'id'> & { id?: string }) | null>(null);
  const [toRemove, setToRemove] = useState<Address | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof Address, string>>>({});
  const [saving, setSaving] = useState(false);
  if (!user) return null;

  const onSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const next: typeof errors = {};
    if (!editing.label.trim()) next.label = 'Ponele un nombre (Casa, Trabajo…).';
    if (editing.street.trim().length < 3) next.street = 'Ingresá calle y número.';
    if (editing.city.trim().length < 2) next.city = 'Ingresá la localidad.';
    if (!editing.province) next.province = 'Elegí una provincia.';
    if (!/^[A-Za-z0-9 -]{4,8}$/.test(editing.zip.trim())) next.zip = 'Código postal no válido.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    try {
      await authApi.saveAddress(user.id, { ...editing, recipient: user.name, phone: user.phone });
      notify('success', 'Dirección guardada');
      setEditing(null);
    } catch (err) {
      notify('error', 'No se pudo guardar la dirección', errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!toRemove) return;
    try {
      await authApi.removeAddress(user.id, toRemove.id);
      notify('info', 'Dirección eliminada', toRemove.label);
    } catch (err) {
      notify('error', 'No se pudo eliminar', errorMessage(err));
    } finally {
      setToRemove(null);
    }
  };

  const set = (k: keyof Address) => (e: { target: { value: string } }) => {
    setEditing((p) => (p ? { ...p, [k]: e.target.value } : p));
    setErrors((p) => ({ ...p, [k]: undefined }));
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl font-bold">Direcciones guardadas</h2>
        <Button size="sm" onClick={() => setEditing({ ...EMPTY_ADDRESS })}>
          <Plus className="h-4 w-4" aria-hidden /> Nueva dirección
        </Button>
      </div>

      {user.addresses.length === 0 ? (
        <EmptyState icon={<MapPin className="h-8 w-8" aria-hidden />} title="No tenés direcciones guardadas" description="Guardalas para completar tus compras más rápido." />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {user.addresses.map((a) => (
            <li key={a.id} className="flex flex-col gap-3 rounded-3xl border border-neutral-200 bg-white p-6">
              <p className="font-semibold">{a.label}</p>
              <p className="text-sm text-ink-600">{a.street}<br />{a.city}, {a.province} · CP {a.zip}</p>
              <div className="mt-auto flex gap-2 pt-2">
                <Button size="sm" variant="secondary" onClick={() => setEditing({ ...a })}><Pencil className="h-3.5 w-3.5" aria-hidden /> Editar</Button>
                <Button size="sm" variant="danger" onClick={() => setToRemove(a)}><Trash2 className="h-3.5 w-3.5" aria-hidden /> Eliminar</Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? 'Editar dirección' : 'Nueva dirección'}>
        {editing && (
          <form onSubmit={onSave} noValidate className="grid gap-5 sm:grid-cols-2">
            <TextField label="Nombre de la dirección" value={editing.label} onChange={set('label')} error={errors.label} />
            <div className="sm:col-span-2"><TextField label="Calle y número" value={editing.street} onChange={set('street')} error={errors.street} /></div>
            <TextField label="Localidad" value={editing.city} onChange={set('city')} error={errors.city} />
            <SelectField label="Provincia" value={editing.province} onChange={set('province')} error={errors.province} options={[{ value: '', label: 'Elegí una provincia', disabled: true }, ...PROVINCES.map((p) => ({ value: p, label: p }))]} />
            <TextField label="Código postal" value={editing.zip} onChange={set('zip')} error={errors.zip} />
            <div className="flex items-end justify-end gap-3 sm:col-span-2">
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancelar</Button>
              <Button type="submit" loading={saving}>Guardar</Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={!!toRemove} onClose={() => setToRemove(null)} title="¿Eliminar dirección?">
        <p className="text-ink-600">Se quitará “{toRemove?.label}” de tus direcciones guardadas. Los pedidos anteriores no se modifican.</p>
        <div className="mt-8 flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setToRemove(null)}>Cancelar</Button>
          <Button variant="danger" onClick={remove}>Eliminar</Button>
        </div>
      </Modal>
    </div>
  );
}

/* ------------------------------ Pedidos ------------------------------ */

export function OrdersPage() {
  usePageMeta('Mis pedidos');
  const user = useCurrentUser();
  const orders = useDb((s) => s.orders);
  const mine = useMemo(() => (user ? orders.filter((o) => o.userId === user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) : []), [orders, user]);

  if (mine.length === 0) {
    return (
      <EmptyState
        icon={<Package className="h-8 w-8" aria-hidden />}
        title="Todavía no hiciste pedidos"
        description="Cuando compres, vas a ver acá el estado de cada envío."
        action={<Link to="/catalogo"><Button>Explorar catálogo</Button></Link>}
      />
    );
  }

  return (
    <ul className="flex flex-col gap-4">
      {mine.map((o) => (
        <li key={o.id}>
          <Link to={`/cuenta/pedidos/${o.number}`} className="flex flex-col gap-3 rounded-3xl border border-neutral-200 bg-white p-6 transition hover:border-violet-300 hover:shadow-card sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-mono text-sm font-semibold">{o.number}</p>
              <p className="text-xs text-ink-500">{formatDate(o.createdAt)} · {o.lines.reduce((s, l) => s + l.qty, 0)} productos</p>
            </div>
            <div className="flex items-center gap-4">
              <OrderStatusBadge status={o.status} />
              <p className="font-semibold">{currency.format(o.total)}</p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function OrderDetailPage() {
  const { number } = useParams();
  const user = useCurrentUser();
  const order = useDb((s) => s.orders.find((o) => o.number === number));
  const notify = useToasts((s) => s.notify);
  const [confirm, setConfirm] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  usePageMeta(`Pedido ${number ?? ''}`);

  if (!order || !user || order.userId !== user.id) {
    return (
      <EmptyState title="No encontramos este pedido" description="Revisá el número o volvé a tus pedidos." action={<Link to="/cuenta/pedidos"><Button variant="secondary">Mis pedidos</Button></Link>} />
    );
  }

  const cancellable = canCustomerCancel(user, order);

  const cancel = async () => {
    setCancelling(true);
    try {
      await ordersApi.cancel(order.id, user);
      notify('success', 'Pedido cancelado', 'El stock fue liberado.');
      setConfirm(false);
    } catch (err) {
      notify('error', 'No se pudo cancelar', err instanceof AppError ? err.message : errorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1fr]">
      <div className="rounded-3xl border border-neutral-200 bg-white p-8">
        <OrderDetails order={order} />
        {cancellable && (
          <div className="mt-8 border-t border-neutral-200 pt-6">
            <Button variant="danger" onClick={() => setConfirm(true)}>Cancelar pedido</Button>
          </div>
        )}
      </div>
      <div className="rounded-3xl border border-neutral-200 bg-white p-8">
        <h2 className="mb-6 font-display text-xl font-bold">Seguimiento</h2>
        <OrderTimeline order={order} />
      </div>

      <Modal open={confirm} onClose={() => setConfirm(false)} title="¿Cancelar el pedido?">
        <p className="text-ink-600">Se cancelará el pedido {order.number} y el stock volverá a estar disponible. Esta acción no se puede deshacer.</p>
        <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => setConfirm(false)}>Mantener pedido</Button>
          <Button variant="danger" loading={cancelling} onClick={cancel}>Sí, cancelar</Button>
        </div>
      </Modal>
    </div>
  );
}

/* ------------------------------ Seguimiento público ------------------------------ */

export function TrackingPage() {
  usePageMeta('Seguimiento de pedido');
  const [number, setNumber] = useState('');
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<{ number?: string; email?: string }>({});
  const [result, setResult] = useState<ReturnType<typeof ordersApi.findByNumber> | 'none'>();
  const [searching, setSearching] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!/^NV-\d{6}-\d{4}$/.test(number.trim().toUpperCase())) next.number = 'Formato esperado: NV-260612-4821.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) next.email = 'Ingresá el correo usado en la compra.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setSearching(true);
    try {
      const found = await delay(() => ordersApi.findByNumber(number, email));
      setResult(found ?? 'none');
    } catch (err) {
      setResult(undefined);
      setErrors({ number: errorMessage(err) });
    } finally {
      setSearching(false);
    }
  };

  return (
    <section className="mx-auto max-w-2xl px-6 pb-24 pt-16">
      <h1 className="font-display text-4xl font-extrabold tracking-tight">Seguí tu pedido</h1>
      <p className="mt-3 text-ink-500">Ingresá el número de pedido y el correo que usaste en la compra.</p>

      <form onSubmit={onSubmit} noValidate className="mt-10 grid gap-5 rounded-3xl border border-neutral-200 bg-white p-8">
        <TextField label="Número de pedido" value={number} onChange={(e) => setNumber(e.target.value.toUpperCase())} error={errors.number} placeholder="NV-260612-4821" className="font-mono" />
        <TextField label="Correo electrónico" type="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
        <Button type="submit" loading={searching}>Buscar pedido</Button>
      </form>

      <div className="mt-10" aria-live="polite">
        {result === 'none' && (
          <EmptyState title="No encontramos un pedido con esos datos" description="Revisá el número y el correo. Si el problema continúa, escribinos por WhatsApp." />
        )}
        {result && result !== 'none' && (
          <div className="rounded-3xl border border-neutral-200 bg-white p-8">
            <OrderDetails order={result} />
            <div className="mt-8 border-t border-neutral-200 pt-8">
              <OrderTimeline order={result} />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/* ------------------------------ Favoritos ------------------------------ */

export function FavoritesPage() {
  usePageMeta('Favoritos');
  const ids = useFavorites((s) => s.ids);
  const products = useDb((s) => s.products);
  const saved = ids.map((id) => products.find((p) => p.id === id && !p.archived)).filter(Boolean) as typeof products;

  return (
    <section className="mx-auto max-w-7xl px-6 pb-24 pt-10">
      <h1 className="font-display text-4xl font-extrabold tracking-tight">Favoritos</h1>
      <p className="mt-2 text-sm text-ink-500">Guardados en este dispositivo.</p>
      <div className="mt-10">
        {saved.length === 0 ? (
          <EmptyState
            icon={<Heart className="h-8 w-8" aria-hidden />}
            title="Todavía no guardaste productos"
            description="Tocá el corazón en cualquier producto para verlo acá."
            action={<Link to="/catalogo"><Button>Explorar catálogo</Button></Link>}
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {saved.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
