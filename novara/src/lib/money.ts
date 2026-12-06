import type { Coupon, CartLine, DeliveryMethod, Product } from '@/types';

export const SHIPPING_RATES: Record<DeliveryMethod, { label: string; description: string; cost: number; freeOver?: number }> = {
  estandar: { label: 'Envío estándar', description: '3 a 5 días hábiles', cost: 6900, freeOver: 150000 },
  express: { label: 'Envío express', description: '24 a 48 horas', cost: 12900 },
  retiro: { label: 'Retiro en tienda', description: 'Listo en 2 horas', cost: 0 },
};

export const currency = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
});

export function unitPrice(product: Product, variantId: string): number {
  const variant = product.variants.find((v) => v.id === variantId);
  return product.price + (variant?.priceDelta ?? 0);
}

export function discountPercent(product: Product): number | null {
  if (!product.compareAt || product.compareAt <= product.price) return null;
  return Math.round((1 - product.price / product.compareAt) * 100);
}

export interface PricedLine {
  line: CartLine;
  product: Product;
  unitPrice: number;
  lineTotal: number;
  available: number;
  issue?: string;
}

/** Cruza las líneas del carrito con el catálogo actual para detectar stock insuficiente o productos archivados. */
export function priceLines(lines: CartLine[], products: Product[]): PricedLine[] {
  const result: PricedLine[] = [];
  for (const line of lines) {
    const product = products.find((p) => p.id === line.productId);
    if (!product || product.archived) continue;
    const variant = product.variants.find((v) => v.id === line.variantId);
    if (!variant) continue;
    const price = product.price + variant.priceDelta;
    let issue: string | undefined;
    if (variant.stock === 0) issue = 'Sin stock';
    else if (line.qty > variant.stock) issue = `Solo quedan ${variant.stock} unidades`;
    result.push({
      line,
      product,
      unitPrice: price,
      lineTotal: price * line.qty,
      available: variant.stock,
      issue,
    });
  }
  return result;
}

export function subtotalOf(priced: PricedLine[]): number {
  return priced.reduce((sum, p) => sum + p.lineTotal, 0);
}

export interface CouponCheck {
  valid: boolean;
  reason?: string;
  discount: number;
}

/**
 * Valida un cupón contra un subtotal y devuelve el descuento.
 * Esta misma función se usa en el carrito (vista previa) y al confirmar el pedido (fuente de verdad).
 */
export function checkCoupon(coupon: Coupon | undefined, subtotal: number, now: Date = new Date()): CouponCheck {
  if (!coupon) return { valid: false, reason: 'El código no existe.', discount: 0 };
  if (!coupon.active) return { valid: false, reason: 'Este cupón no está activo.', discount: 0 };
  if (coupon.expiresAt && new Date(coupon.expiresAt) < now) return { valid: false, reason: 'El cupón venció.', discount: 0 };
  if (coupon.maxUses !== undefined && coupon.uses >= coupon.maxUses) {
    return { valid: false, reason: 'El cupón alcanzó su límite de usos.', discount: 0 };
  }
  if (subtotal < coupon.minSubtotal) {
    return {
      valid: false,
      reason: `Aplica a compras desde ${currency.format(coupon.minSubtotal)}.`,
      discount: 0,
    };
  }
  const raw = coupon.type === 'percent' ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
  return { valid: true, discount: Math.min(raw, subtotal) };
}

export function shippingCost(method: DeliveryMethod, subtotal: number): number {
  const rate = SHIPPING_RATES[method];
  if (rate.freeOver !== undefined && subtotal >= rate.freeOver) return 0;
  return rate.cost;
}

export interface Totals {
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
}

export function computeTotals(subtotal: number, discount: number, method: DeliveryMethod): Totals {
  const shipping = shippingCost(method, subtotal);
  return { subtotal, discount, shipping, total: subtotal - discount + shipping };
}
