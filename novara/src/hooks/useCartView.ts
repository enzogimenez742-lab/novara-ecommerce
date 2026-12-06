import { useMemo } from 'react';
import { useCart } from '@/store/client';
import { useDb } from '@/store/db';
import { checkCoupon, computeTotals, priceLines, subtotalOf, type CouponCheck, type Totals } from '@/lib/money';
import type { DeliveryMethod } from '@/types';

/**
 * Vista derivada del carrito: líneas con precio actual, stock, cupón y totales.
 * Usa exactamente las mismas funciones que el servicio de pedidos, así lo que ve el
 * cliente coincide con lo que se cobra (en la demo, lo que se registra).
 */
export function useCartView(delivery: DeliveryMethod = 'estandar') {
  const lines = useCart((s) => s.lines);
  const couponCode = useCart((s) => s.couponCode);
  const products = useDb((s) => s.products);
  const coupons = useDb((s) => s.coupons);

  return useMemo(() => {
    const priced = priceLines(lines, products);
    const subtotal = subtotalOf(priced);
    const coupon = couponCode ? coupons.find((c) => c.code === couponCode) : undefined;
    const couponState: CouponCheck | undefined = couponCode ? checkCoupon(coupon, subtotal) : undefined;
    const discount = couponState?.valid ? couponState.discount : 0;
    const totals: Totals = computeTotals(subtotal, discount, delivery);
    const issues = priced.filter((p) => p.issue);
    const removedLines = lines.length - priced.length;
    const itemCount = lines.reduce((sum, l) => sum + l.qty, 0);
    return { priced, subtotal, couponCode, couponState, discount, totals, issues, removedLines, itemCount };
  }, [lines, products, coupons, couponCode, delivery]);
}
