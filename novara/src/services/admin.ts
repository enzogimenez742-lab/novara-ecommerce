import { AppError } from '@/lib/errors';
import { slugify } from '@/lib/format';
import { useDb } from '@/store/db';
import { useSession } from '@/store/client';
import { requireAdmin } from './permissions';
import { delay } from './net';
import type { Coupon, OrderStatus, Product, User } from '@/types';

/**
 * Operaciones del panel administrativo. Cada función exige rol admin
 * (control de permisos en el servicio, no solo en la interfaz).
 */
const currentAdmin = (): User => requireAdmin(useDb.getState().users.find((u) => u.id === useSession.getState().userId));

export const adminApi = {
  saveProduct: (product: Product) =>
    delay(() => {
      currentAdmin();
      if (product.name.trim().length < 3) throw new AppError('El nombre debe tener al menos 3 caracteres.', 'validation');
      if (product.price <= 0) throw new AppError('El precio debe ser mayor a cero.', 'validation');
      if (product.compareAt !== undefined && product.compareAt <= product.price) {
        throw new AppError('El precio de referencia debe ser mayor al precio de venta.', 'validation');
      }
      if (product.variants.length === 0) throw new AppError('Cargá al menos una variante.', 'validation');
      if (product.variants.some((v) => v.stock < 0 || !Number.isInteger(v.stock))) {
        throw new AppError('El stock de cada variante debe ser un entero mayor o igual a cero.', 'validation');
      }
      const normalized: Product = {
        ...product,
        name: product.name.trim(),
        slug: product.slug || slugify(product.name),
      };
      useDb.getState().saveProduct(normalized);
      return normalized;
    }),

  archiveProduct: (productId: string) =>
    delay(() => {
      currentAdmin();
      useDb.getState().archiveProduct(productId);
    }),

  setStock: (productId: string, variantId: string, stock: number) =>
    delay(() => {
      currentAdmin();
      useDb.getState().setVariantStock(productId, variantId, stock);
    }),

  saveCoupon: (coupon: Coupon) =>
    delay(() => {
      currentAdmin();
      const code = coupon.code.trim().toUpperCase();
      if (!/^[A-Z0-9]{4,20}$/.test(code)) throw new AppError('El código debe tener entre 4 y 20 letras o números.', 'validation');
      if (coupon.value <= 0) throw new AppError('El valor del descuento debe ser mayor a cero.', 'validation');
      if (coupon.type === 'percent' && coupon.value > 100) throw new AppError('El porcentaje no puede superar 100.', 'validation');
      if (coupon.minSubtotal < 0) throw new AppError('El mínimo de compra no puede ser negativo.', 'validation');
      useDb.getState().saveCoupon({ ...coupon, code });
    }),

  deleteCoupon: (code: string) =>
    delay(() => {
      currentAdmin();
      useDb.getState().deleteCoupon(code);
    }),

  setOrderStatus: (orderId: string, status: OrderStatus, note?: string) =>
    delay(() => {
      currentAdmin();
      useDb.getState().updateOrderStatus(orderId, status, note);
    }),
};

/** Próximo estado válido en el flujo de un pedido. Evita saltos incoherentes desde el panel. */
export const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus[]>> = {
  pendiente: ['confirmado', 'cancelado'],
  confirmado: ['preparado', 'cancelado'],
  preparado: ['enviado', 'cancelado'],
  enviado: ['entregado'],
};
