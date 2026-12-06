import { checkCoupon, computeTotals, priceLines, subtotalOf } from '@/lib/money';
import { AppError } from '@/lib/errors';
import { orderNumber, randomId } from '@/lib/format';
import { isValidEmail, isValidPhone, isValidZip } from '@/lib/validation';
import { useDb } from '@/store/db';
import { useCart } from '@/store/client';
import { canCustomerCancel } from './permissions';
import { delay } from './net';
import type { CartLine, CheckoutInput, Order, User } from '@/types';

/** Valida los datos del comprador antes de crear el pedido. */
function validateCheckout(input: CheckoutInput): void {
  if (input.customerName.trim().length < 3) throw new AppError('Ingresá el nombre del comprador.', 'validation');
  if (!isValidEmail(input.email)) throw new AppError('El correo no es válido.', 'validation');
  if (!isValidPhone(input.phone)) throw new AppError('El teléfono no es válido.', 'validation');
  if (input.deliveryMethod !== 'retiro') {
    const a = input.address;
    if (!a || !a.street.trim() || !a.city.trim() || !a.province.trim()) {
      throw new AppError('Completá la dirección de envío.', 'validation');
    }
    if (!isValidZip(a.zip)) throw new AppError('El código postal no es válido.', 'validation');
  }
  if (!input.acceptTerms) throw new AppError('Debés aceptar los términos y condiciones para continuar.', 'validation');
}

export const ordersApi = {
  /**
   * Crea el pedido. Los precios, el stock y el cupón se recalculan contra la base de datos,
   * nunca contra los valores que muestra la interfaz.
   */
  place: (input: CheckoutInput, lines: CartLine[], userId?: string) =>
    delay(() => {
      validateCheckout(input);
      if (lines.length === 0) throw new AppError('Tu carrito está vacío.', 'business');

      const products = useDb.getState().products;
      const priced = priceLines(lines, products);
      if (priced.length !== lines.length) {
        throw new AppError('Algunos productos ya no están disponibles. Revisá tu carrito.', 'business');
      }
      const blocking = priced.find((p) => p.issue);
      if (blocking) throw new AppError(`${blocking.product.name}: ${blocking.issue}.`, 'business');

      const subtotal = subtotalOf(priced);
      let discount = 0;
      if (input.couponCode) {
        const coupon = useDb.getState().coupons.find((c) => c.code === input.couponCode!.toUpperCase());
        const check = checkCoupon(coupon, subtotal);
        if (!check.valid) throw new AppError(`Cupón no aplicable: ${check.reason}`, 'business');
        discount = check.discount;
      }

      const totals = computeTotals(subtotal, discount, input.deliveryMethod);
      const createdAt = new Date().toISOString();
      const address = input.deliveryMethod === 'retiro' || !input.address
        ? undefined
        : `${input.address.street}, ${input.address.city}, ${input.address.province} (CP ${input.address.zip})`;

      const order: Order = {
        id: randomId('ord'),
        number: orderNumber(),
        userId,
        email: input.email.trim().toLowerCase(),
        customerName: input.customerName.trim(),
        lines: priced.map((p) => ({
          productId: p.product.id,
          variantId: p.line.variantId,
          name: p.product.name,
          variantLabel: p.product.variants.find((v) => v.id === p.line.variantId)?.label ?? '',
          unitPrice: p.unitPrice,
          qty: p.line.qty,
        })),
        subtotal: totals.subtotal,
        discount: totals.discount,
        shippingCost: totals.shipping,
        total: totals.total,
        couponCode: discount > 0 ? input.couponCode!.toUpperCase() : undefined,
        deliveryMethod: input.deliveryMethod,
        shippingAddress: address,
        status: 'confirmado',
        timeline: [
          { status: 'pendiente', at: createdAt, note: 'Pedido recibido' },
          { status: 'confirmado', at: createdAt, note: 'Pago simulado aprobado (modo demostración, sin cobro real)' },
        ],
        createdAt,
      };

      useDb.getState().commitOrder(order);
      useCart.getState().clear();
      return order;
    }),

  cancel: (orderId: string, user: User | null) =>
    delay(() => {
      const order = useDb.getState().orders.find((o) => o.id === orderId);
      if (!order) throw new AppError('No encontramos ese pedido.', 'not_found');
      if (!canCustomerCancel(user, order)) {
        throw new AppError('Este pedido no puede cancelarse online. Contactanos por WhatsApp.', 'permission');
      }
      useDb.getState().updateOrderStatus(orderId, 'cancelado', 'Cancelado por el cliente');
    }),

  /** Pedidos de un usuario ordenados del más reciente al más antiguo. */
  forUser: (userId: string): Order[] =>
    useDb.getState().orders.filter((o) => o.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),

  findByNumber: (number: string, email?: string): Order | undefined => {
    const normalized = number.trim().toUpperCase();
    return useDb.getState().orders.find(
      (o) => o.number === normalized && (!email || o.email === email.trim().toLowerCase()),
    );
  },
};
