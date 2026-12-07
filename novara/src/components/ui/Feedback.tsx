import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useToasts } from '@/store/client';
import { cn } from '@/lib/cn';
import type { Toast } from '@/types';

const icons = { success: CheckCircle2, error: AlertCircle, info: Info } as const;
const tones = {
  success: 'text-emerald-600',
  error: 'text-red-600',
  info: 'text-violet-600',
} as const;

function ToastItem({ toast }: { toast: Toast }) {
  const dismiss = useToasts((s) => s.dismiss);
  const Icon = icons[toast.variant];
  return (
    <div
      role={toast.variant === 'error' ? 'alert' : 'status'}
      className="pointer-events-auto flex w-full items-start gap-3 rounded-2xl border border-neutral-200 bg-white p-4 shadow-lift animate-slide-in sm:max-w-sm"
    >
      <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', tones[toast.variant])} aria-hidden />
      <div className="flex-1">
        <p className="text-sm font-medium text-ink-900">{toast.title}</p>
        {toast.message && <p className="mt-0.5 text-xs text-ink-500">{toast.message}</p>}
      </div>
      <button type="button" onClick={() => dismiss(toast.id)} aria-label="Cerrar notificación" className="rounded-full p-1 text-ink-400 hover:text-ink-900">
        <X className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}

/** Contenedor global de notificaciones. */
export function ToastViewport() {
  const toasts = useToasts((s) => s.toasts);
  return (
    // En móvil ocupan el ancho disponible y quedan por encima de la barra de compra fija.
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-24 z-[80] flex flex-col items-stretch gap-3 sm:inset-x-auto sm:bottom-8 sm:right-8 sm:items-end">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </div>
  );
}

export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-neutral-300 bg-white px-6 py-14 text-center">
      {icon && <div className="text-violet-500">{icon}</div>}
      <p className="font-display text-xl font-bold">{title}</p>
      {description && <p className="max-w-md text-sm text-ink-500">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-3xl border border-red-200 bg-red-50 px-6 py-10 text-center">
      <AlertCircle className="h-7 w-7 text-red-600" aria-hidden />
      <p className="text-sm text-red-800">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="text-sm font-medium text-red-800 underline underline-offset-4">
          Reintentar
        </button>
      )}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn('rounded-2xl bg-[linear-gradient(90deg,#f5f5f5,#ededed,#f5f5f5)] bg-[length:400px_100%] animate-shimmer', className)}
    />
  );
}
