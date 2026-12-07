import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { authApi } from '@/services/auth';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Field';
import { useToasts } from '@/store/client';
import { AppError, errorMessage } from '@/lib/errors';
import { isValidEmail, isValidPhone, passwordError } from '@/lib/validation';
import { DEMO_ACCOUNTS } from '@/data/accounts';

function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer: ReactNode }) {
  return (
    <section className="mx-auto grid max-w-5xl items-center gap-10 px-4 py-8 sm:px-6 md:min-h-[70vh] md:grid-cols-2 md:gap-12 md:py-16">
      <div className="hidden md:block">
        <p className="font-display text-6xl font-extrabold leading-none text-violet-600">NOVARA</p>
        <p className="mt-6 max-w-sm text-ink-500">Guardá tus direcciones, seguí tus pedidos y encontrá tus favoritos en un solo lugar.</p>
      </div>
      <div className="mx-auto w-full max-w-md rounded-[2rem] border border-neutral-200 bg-white p-6 shadow-card sm:p-8 md:max-w-none md:p-10">
        <h1 className="font-display text-3xl font-extrabold">{title}</h1>
        <p className="mt-2 text-sm text-ink-500">{subtitle}</p>
        <div className="mt-8">{children}</div>
        <div className="mt-8 border-t border-neutral-100 pt-6 text-center text-sm text-ink-500">{footer}</div>
      </div>
    </section>
  );
}

export function LoginPage() {
  usePageMeta('Ingresar');
  const navigate = useNavigate();
  const location = useLocation();
  const notify = useToasts((s) => s.notify);
  const from = (location.state as { from?: string } | null)?.from ?? '/cuenta';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string>();
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!isValidEmail(email)) next.email = 'Ingresá un correo válido.';
    if (!password) next.password = 'Ingresá tu contraseña.';
    setErrors(next);
    setFormError(undefined);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      const user = await authApi.login(email, password);
      notify('success', `Hola, ${user.name.split(' ')[0]}`);
      navigate(from, { replace: true });
    } catch (err) {
      // Mensaje genérico a propósito: no revela si el correo existe.
      setFormError(err instanceof AppError ? err.message : errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Ingresar"
      subtitle="Accedé a tu cuenta para ver tus pedidos y favoritos."
      footer={<>¿Todavía no tenés cuenta? <Link to="/registro" className="font-medium text-violet-700 underline">Registrate</Link></>}
    >
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        <TextField label="Correo electrónico" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
        <TextField label="Contraseña" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
        {formError && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{formError}</p>}
        <Button type="submit" size="lg" loading={loading} className="w-full">Ingresar</Button>
      </form>

      <div className="mt-8 rounded-2xl bg-violet-50 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-violet-800">Cuentas de demostración</p>
        <ul className="mt-3 flex flex-col gap-2">
          {DEMO_ACCOUNTS.map((a) => (
            <li key={a.email} className="flex items-center justify-between gap-3 text-xs">
              <span className="text-ink-700">{a.role === 'admin' ? 'Admin' : 'Cliente'}: <span className="font-mono">{a.email}</span></span>
              <button
                type="button"
                onClick={() => {
                  setEmail(a.email);
                  setPassword(a.password);
                  setErrors({});
                  setFormError(undefined);
                }}
                className="font-medium text-violet-700 underline"
              >
                Completar
              </button>
            </li>
          ))}
        </ul>
      </div>
    </AuthShell>
  );
}

export function RegisterPage() {
  usePageMeta('Crear cuenta');
  const navigate = useNavigate();
  const notify = useToasts((s) => s.notify);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof form, string>>>({});
  const [loading, setLoading] = useState(false);

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => {
    setForm((p) => ({ ...p, [key]: e.target.value }));
    setErrors((p) => ({ ...p, [key]: undefined }));
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (form.name.trim().length < 3) next.name = 'Ingresá tu nombre completo.';
    if (!isValidEmail(form.email)) next.email = 'El correo no es válido.';
    if (!isValidPhone(form.phone)) next.phone = 'El teléfono no es válido.';
    const pw = passwordError(form.password);
    if (pw) next.password = pw;
    if (form.confirm !== form.password) next.confirm = 'Las contraseñas no coinciden.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      await authApi.register({ name: form.name, email: form.email, phone: form.phone, password: form.password });
      notify('success', 'Cuenta creada', 'Ya podés comprar y seguir tus pedidos.');
      navigate('/cuenta', { replace: true });
    } catch (err) {
      const message = errorMessage(err);
      if (err instanceof AppError && err.code === 'conflict') setErrors({ email: message });
      notify('error', 'No se pudo crear la cuenta', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Crear cuenta"
      subtitle="Es gratis y te toma menos de un minuto."
      footer={<>¿Ya tenés cuenta? <Link to="/ingresar" className="font-medium text-violet-700 underline">Ingresá</Link></>}
    >
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        <TextField label="Nombre y apellido" autoComplete="name" value={form.name} onChange={set('name')} error={errors.name} />
        <TextField label="Correo electrónico" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} />
        <TextField label="Teléfono" type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} error={errors.phone} />
        <TextField label="Contraseña" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} error={errors.password} hint="Mínimo 8 caracteres, con letras y números." />
        <TextField label="Repetir contraseña" type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} />
        <Button type="submit" size="lg" loading={loading} className="w-full">Crear cuenta</Button>
      </form>
    </AuthShell>
  );
}
