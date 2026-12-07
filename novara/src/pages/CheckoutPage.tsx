import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Truck, Store, Zap } from 'lucide-react';
import { useCart, useSession, useToasts } from '@/store/client';
import { useDb } from '@/store/db';
import { useCartView } from '@/hooks/useCartView';
import { usePageMeta } from '@/hooks/usePageMeta';
import { ordersApi } from '@/services/orders';
import { OrderSummary } from '@/components/cart/OrderSummary';
import { Button } from '@/components/ui/Button';
import { Checkbox, SelectField, TextField } from '@/components/ui/Field';
import { EmptyState } from '@/components/ui/Feedback';
import { Modal } from '@/components/ui/Modal';
import { SHIPPING_RATES, currency, shippingCost } from '@/lib/money';
import { AppError, errorMessage } from '@/lib/errors';
import { isValidEmail, isValidPhone, isValidZip } from '@/lib/validation';
import { cn } from '@/lib/cn';
import type { DeliveryMethod, Address } from '@/types';

type Errors = Partial<Record<'name' | 'email' | 'phone' | 'street' | 'city' | 'province' | 'zip' | 'terms', string>>;

const PROVINCES = ['Chaco', 'Buenos Aires', 'Córdoba', 'Corrientes', 'Formosa', 'Misiones', 'Santa Fe', 'Mendoza', 'Tucumán', 'Otra'];

export function CheckoutPage() {
  usePageMeta('Checkout', 'Completá tus datos para confirmar tu pedido de NOVARA.');
  const navigate = useNavigate();
  const userId = useSession((s) => s.userId);
  const user = useDb((s) => s.users.find((u) => u.id === userId));
  const notify = useToasts((s) => s.notify);
  const lines = useCart((s) => s.lines);
  const couponCode = useCart((s) => s.couponCode);

  const [delivery, setDelivery] = useState<DeliveryMethod>('estandar');
  const view = useCartView(delivery);

  const [form, setForm] = useState({
    name: user?.name ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
    street: '',
    city: '',
    province: '',
    zip: '',
  });
  const [savedAddressId, setSavedAddressId] = useState<string>('nueva');
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string>();
  const [showTerms, setShowTerms] = useState(false);

  if (lines.length === 0) {
    return (
      <section className="mx-auto max-w-2xl px-6 py-24">
        <EmptyState title="No hay nada para confirmar" description="Tu carrito está vacío." action={<Link to="/catalogo"><Button>Ir al catálogo</Button></Link>} />
      </section>
    );
  }

  const needsAddress = delivery !== 'retiro';
  const savedAddresses = user?.addresses ?? [];

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const pickSaved = (id: string) => {
    setSavedAddressId(id);
    const a = savedAddresses.find((x) => x.id === id);
    if (a) {
      setForm((prev) => ({ ...prev, street: a.street, city: a.city, province: a.province, zip: a.zip, phone: a.phone || prev.phone }));
      setErrors({});
    }
  };

  const validate = (): Errors => {
    const e: Errors = {};
    if (form.name.trim().length < 3) e.name = 'Ingresá tu nombre completo.';
    if (!isValidEmail(form.email)) e.email = 'El correo no es válido.';
    if (!isValidPhone(form.phone)) e.phone = 'El teléfono no es válido.';
    if (needsAddress) {
      if (form.street.trim().length < 3) e.street = 'Ingresá la calle y el número.';
      if (form.city.trim().length < 2) e.city = 'Ingresá la localidad.';
      if (!form.province) e.province = 'Elegí una provincia.';
      if (!isValidZip(form.zip)) e.zip = 'Código postal no válido.';
    }
    if (!terms) e.terms = 'Debés aceptar los términos para continuar.';
    return e;
  };

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    setSubmitError(undefined);
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      notify('error', 'Revisá los datos', 'Hay campos que necesitan atención.');
      return;
    }
    const address: Omit<Address, 'id' | 'label'> | undefined = needsAddress
      ? { recipient: form.name.trim(), street: form.street.trim(), city: form.city.trim(), province: form.province, zip: form.zip.trim(), phone: form.phone.trim() }
      : undefined;

    setSubmitting(true);
    try {
      const order = await ordersApi.place(
        { email: form.email, customerName: form.name, phone: form.phone, deliveryMethod: delivery, address, couponCode, acceptTerms: terms },
        lines,
        user?.id,
      );
      notify('success', 'Pedido confirmado', `Número ${order.number}`);
      navigate(`/pedido/${order.number}`, { state: { order }, replace: true });
    } catch (err) {
      const message = err instanceof AppError ? err.message : errorMessage(err);
      setSubmitError(message);
      notify('error', 'No se pudo confirmar el pedido', message);
    } finally {
      setSubmitting(false);
    }
  };

  const deliveryOptions: Array<{ id: DeliveryMethod; icon: typeof Truck }> = [
    { id: 'estandar', icon: Truck },
    { id: 'express', icon: Zap },
    { id: 'retiro', icon: Store },
  ];

  return (
    <section className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 md:pt-10">
      <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Finalizar compra</h1>
      <p className="mt-2 text-sm text-ink-500">Demo: el pago se simula y no se realiza ningún cobro.</p>

      <form onSubmit={onSubmit} noValidate className="mt-6 grid grid-cols-1 gap-8 md:mt-10 lg:grid-cols-[1fr_380px] lg:gap-10">
        <div className="flex flex-col gap-6 md:gap-10">
          <fieldset className="rounded-3xl border border-neutral-200 bg-white p-6 md:p-8">
            <legend className="px-2 font-display text-xl font-bold">1. Datos del comprador</legend>
            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <TextField label="Nombre y apellido" autoComplete="name" value={form.name} onChange={set('name')} error={errors.name} />
              </div>
              <TextField label="Correo electrónico" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} />
              <TextField label="Teléfono" type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} error={errors.phone} hint="Para coordinar la entrega." />
            </div>
          </fieldset>

          <fieldset className="rounded-3xl border border-neutral-200 bg-white p-6 md:p-8">
            <legend className="px-2 font-display text-xl font-bold">2. Método de entrega</legend>
            <div role="radiogroup" aria-label="Método de entrega" className="mt-4 grid gap-3 md:grid-cols-3">
              {deliveryOptions.map(({ id, icon: Icon }) => {
                const rate = SHIPPING_RATES[id];
                const cost = shippingCost(id, view.subtotal);
                const active = delivery === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setDelivery(id)}
                    className={cn(
                      'flex flex-col gap-2 rounded-2xl border p-5 text-left transition',
                      active ? 'border-violet-600 bg-violet-50 ring-1 ring-violet-600' : 'border-neutral-200 hover:border-violet-300',
                    )}
                  >
                    <span className="flex items-center justify-between">
                      <Icon className={cn('h-5 w-5', active ? 'text-violet-700' : 'text-ink-500')} aria-hidden />
                      {active && <Check className="h-4 w-4 text-violet-700" aria-hidden />}
                    </span>
                    <span className="font-semibold">{rate.label}</span>
                    <span className="text-xs text-ink-500">{rate.description}</span>
                    <span className="mt-1 text-sm font-semibold">{cost === 0 ? 'Gratis' : currency.format(cost)}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {needsAddress && (
            <fieldset className="rounded-3xl border border-neutral-200 bg-white p-6 md:p-8">
              <legend className="px-2 font-display text-xl font-bold">3. Dirección de envío</legend>
              <div className="mt-4 grid gap-5 sm:grid-cols-2">
                {savedAddresses.length > 0 && (
                  <div className="sm:col-span-2">
                    <SelectField
                      label="Usar una dirección guardada"
                      value={savedAddressId}
                      onChange={(e) => pickSaved(e.target.value)}
                      options={[{ value: 'nueva', label: 'Ingresar una nueva' }, ...savedAddresses.map((a) => ({ value: a.id, label: `${a.label}: ${a.street}, ${a.city}` }))]}
                    />
                  </div>
                )}
                <div className="sm:col-span-2">
                  <TextField label="Calle y número" autoComplete="street-address" value={form.street} onChange={set('street')} error={errors.street} />
                </div>
                <TextField label="Localidad" autoComplete="address-level2" value={form.city} onChange={set('city')} error={errors.city} />
                <SelectField
                  label="Provincia"
                  value={form.province}
                  onChange={set('province')}
                  error={errors.province}
                  options={[{ value: '', label: 'Elegí una provincia', disabled: true }, ...PROVINCES.map((p) => ({ value: p, label: p }))]}
                />
                <TextField label="Código postal" autoComplete="postal-code" value={form.zip} onChange={set('zip')} error={errors.zip} />
              </div>
            </fieldset>
          )}

          <fieldset className="rounded-3xl border border-neutral-200 bg-white p-6 md:p-8">
            <legend className="px-2 font-display text-xl font-bold">{needsAddress ? '4' : '3'}. Pago (simulado)</legend>
            <p className="mt-4 rounded-2xl bg-neutral-50 p-4 text-sm text-ink-600">
              Esta demostración no solicita ni almacena datos de tarjetas. El pedido se confirma directamente, sin cobro real.
            </p>
          </fieldset>

          <div className="flex flex-col gap-4">
            <Checkbox
              label={
                <>
                  Acepto los{' '}
                  <button type="button" onClick={() => setShowTerms(true)} className="font-medium text-violet-700 underline underline-offset-4">
                    términos y condiciones
                  </button>{' '}
                  y entiendo que es una compra de demostración.
                </>
              }
              checked={terms}
              onChange={(v) => {
                setTerms(v);
                setErrors((p) => ({ ...p, terms: undefined }));
              }}
            />
            {errors.terms && <p role="alert" className="text-xs text-red-600">{errors.terms}</p>}
            {submitError && <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{submitError}</div>}
          </div>
        </div>

        <OrderSummary
          totals={view.totals}
          delivery={delivery}
          itemCount={view.itemCount}
          couponCode={view.couponState?.valid ? view.couponCode : undefined}
        >
          <Button type="submit" size="lg" className="mt-6 w-full" loading={submitting} disabled={view.issues.length > 0}>
            Confirmar pedido · {currency.format(view.totals.total)}
          </Button>
          {view.issues.length > 0 && (
            <p role="alert" className="mt-3 text-center text-xs text-red-600">
              Hay productos sin stock suficiente. <Link to="/carrito" className="underline">Revisá tu carrito</Link>.
            </p>
          )}
        </OrderSummary>
      </form>

      <Modal open={showTerms} onClose={() => setShowTerms(false)} title="Términos de la demostración">
        <div className="flex flex-col gap-3 text-sm leading-relaxed text-ink-700">
          <p>NOVARA es una tienda ficticia creada con fines de demostración técnica.</p>
          <p>No se procesan pagos reales ni se almacenan datos bancarios. Los pedidos se registran únicamente en el navegador donde se realizan.</p>
          <p>Los productos, precios y stock son de ejemplo. No se realizan envíos físicos.</p>
        </div>
        <div className="mt-6 flex justify-end">
          <Button onClick={() => setShowTerms(false)}>Entendido</Button>
        </div>
      </Modal>
    </section>
  );
}
