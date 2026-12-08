import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'link';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

const variants: Record<Variant, string> = {
  primary: 'bg-violet-600 text-white shadow-sm hover:bg-violet-700 hover:shadow-lift',
  secondary: 'border border-neutral-300 bg-white text-ink-900 hover:border-violet-400 hover:text-violet-700',
  ghost: 'text-ink-700 hover:bg-neutral-100 hover:text-ink-900',
  danger: 'border border-red-200 bg-white text-red-700 hover:bg-red-50',
  link: 'text-violet-700 underline-offset-4 hover:underline p-0',
};

const sizes: Record<Size, string> = {
  sm: 'min-h-[44px] px-4 py-2 text-sm md:min-h-0 md:px-3 md:py-1.5 md:text-xs',
  md: 'min-h-[44px] px-5 py-2.5 text-sm md:min-h-0',
  lg: 'px-7 py-3.5 text-base',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading = false, disabled, className, children, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-full font-medium transition-all duration-200 active:scale-[0.98]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2',
        'disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100',
        variant === 'link' ? '' : sizes[size],
        variants[variant],
        className,
      )}
      {...rest}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
});
