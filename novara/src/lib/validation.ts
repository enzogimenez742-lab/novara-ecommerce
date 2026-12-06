export type FieldErrors<T extends string> = Partial<Record<T, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const isValidEmail = (v: string) => EMAIL_RE.test(v.trim());

export const isValidPhone = (v: string) => {
  const digits = v.replace(/\D/g, '');
  return /^\+?[0-9\s()-]+$/.test(v.trim()) && digits.length >= 7 && digits.length <= 15;
};

export const isValidZip = (v: string) => /^[A-Za-z0-9 -]{4,8}$/.test(v.trim());

/** Mínimo 8 caracteres, con al menos una letra y un número. */
export function passwordError(v: string): string | undefined {
  if (v.length < 8) return 'La contraseña debe tener al menos 8 caracteres.';
  if (!/[A-Za-z]/.test(v) || !/\d/.test(v)) return 'Incluí al menos una letra y un número.';
  return undefined;
}

export function hasErrors<T extends string>(errors: FieldErrors<T>): boolean {
  return Object.values(errors).some(Boolean);
}
