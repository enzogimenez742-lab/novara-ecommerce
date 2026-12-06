import { useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Field';
import { useDb } from '@/store/db';
import { useToasts } from '@/store/client';
import { AppError, errorMessage } from '@/lib/errors';
import { isValidEmail } from '@/lib/validation';
import { delay } from '@/services/net';

export function Newsletter({ compact = false }: { compact?: boolean }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const notify = useToasts((s) => s.notify);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(email)) return setError('Ingresá un correo válido.');
    setError(undefined);
    setLoading(true);
    try {
      await delay(() => useDb.getState().addSubscriber(email));
      setDone(true);
      notify('success', '¡Listo! Ya estás suscripto', 'Te avisaremos de ofertas exclusivas.');
    } catch (err) {
      const message = errorMessage(err);
      setError(err instanceof AppError ? message : undefined);
      notify('error', 'No pudimos suscribirte', message);
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <p role="status" className="flex items-center gap-2 text-sm text-emerald-700">
        <Check className="h-4 w-4" aria-hidden /> Gracias por suscribirte.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className={compact ? 'flex flex-col gap-3' : 'mx-auto flex max-w-xl flex-col gap-3 sm:flex-row sm:items-start'}>
      <div className="flex-1">
        <TextField label="Correo electrónico" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={error} placeholder="tu@correo.com" />
      </div>
      <Button type="submit" loading={loading} className={compact ? 'w-full' : 'sm:mt-6'}>
        Suscribirme
      </Button>
    </form>
  );
}
