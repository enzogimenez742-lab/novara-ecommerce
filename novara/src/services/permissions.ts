import { AppError } from '@/lib/errors';
import type { Order, User } from '@/types';

/**
 * Control de permisos centralizado. La UI oculta lo que no corresponde,
 * pero estas comprobaciones son las que realmente impiden la acción.
 */
export const isAdmin = (user: User | null | undefined): boolean => user?.role === 'admin';

export function requireSession(user: User | null | undefined): User {
  if (!user) throw new AppError('Iniciá sesión para continuar.', 'permission');
  return user;
}

export function requireAdmin(user: User | null | undefined): User {
  if (!isAdmin(user)) throw new AppError('No tenés permisos para realizar esta acción.', 'permission');
  return user!;
}

/** Un cliente solo puede cancelar sus propios pedidos y mientras no hayan sido enviados. */
export function canCustomerCancel(user: User | null | undefined, order: Order): boolean {
  if (!user || order.userId !== user.id) return false;
  return ['pendiente', 'confirmado', 'preparado'].includes(order.status);
}
