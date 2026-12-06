import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { DEMO_COUPONS, DEMO_PRODUCTS, DEMO_REVIEWS } from '@/data/seed';
import { AppError } from '@/lib/errors';
import type { Coupon, Order, OrderStatus, Product, Review, User } from '@/types';

/**
 * BASE DE DATOS DE DEMOSTRACIÓN.
 * Simula las tablas del backend (productos, reseñas, cupones, pedidos, usuarios)
 * sobre localStorage. Todas las mutaciones pasan por estas acciones, que garantizan
 * la consistencia (stock, usos de cupón, historial de pedidos). Ver docs/ARQUITECTURA.md.
 */

export const DB_KEY = 'novara-db:v1';

export interface DbState {
  products: Product[];
  reviews: Review[];
  coupons: Coupon[];
  orders: Order[];
  users: User[];
  subscribers: string[];

  saveProduct: (product: Product) => void;
  archiveProduct: (productId: string) => void;
  setVariantStock: (productId: string, variantId: string, stock: number) => void;

  addReview: (review: Review) => void;

  saveCoupon: (coupon: Coupon) => void;
  deleteCoupon: (code: string) => void;

  addUser: (user: User) => void;
  updateUser: (userId: string, patch: Partial<Pick<User, 'name' | 'phone' | 'addresses'>>) => void;

  /** Registra el pedido, descuenta stock y actualiza usos del cupón de forma atómica. */
  commitOrder: (order: Order) => void;
  /** Cambia el estado de un pedido. Cancelar devuelve el stock al inventario. */
  updateOrderStatus: (orderId: string, status: OrderStatus, note?: string) => void;

  addSubscriber: (email: string) => void;
  resetDb: () => void;
}

const SEED = {
  products: DEMO_PRODUCTS,
  reviews: DEMO_REVIEWS,
  coupons: DEMO_COUPONS,
  orders: [] as Order[],
  users: [] as User[],
  subscribers: [] as string[],
};

const CANCELLABLE: OrderStatus[] = ['pendiente', 'confirmado', 'preparado'];

export const useDb = create<DbState>()(
  persist(
    (set, get) => ({
      ...SEED,

      saveProduct: (product) => {
        const exists = get().products.some((p) => p.id === product.id);
        const slugTaken = get().products.some((p) => p.slug === product.slug && p.id !== product.id);
        if (slugTaken) throw new AppError('Ya existe un producto con ese identificador (slug).', 'conflict');
        set((s) => ({
          products: exists ? s.products.map((p) => (p.id === product.id ? product : p)) : [...s.products, product],
        }));
      },

      archiveProduct: (productId) =>
        set((s) => ({ products: s.products.map((p) => (p.id === productId ? { ...p, archived: true, featured: false, offer: false } : p)) })),

      setVariantStock: (productId, variantId, stock) => {
        if (!Number.isInteger(stock) || stock < 0) throw new AppError('El stock debe ser un número entero mayor o igual a cero.', 'validation');
        set((s) => ({
          products: s.products.map((p) =>
            p.id !== productId
              ? p
              : { ...p, variants: p.variants.map((v) => (v.id === variantId ? { ...v, stock } : v)) },
          ),
        }));
      },

      addReview: (review) => {
        const dup = get().reviews.some(
          (r) => r.productId === review.productId && review.userId && r.userId === review.userId,
        );
        if (dup) throw new AppError('Ya dejaste una valoración para este producto.', 'conflict');
        set((s) => ({ reviews: [review, ...s.reviews] }));
      },

      saveCoupon: (coupon) => {
        const code = coupon.code.trim().toUpperCase();
        const exists = get().coupons.some((c) => c.code === code);
        const next = { ...coupon, code };
        set((s) => ({
          coupons: exists ? s.coupons.map((c) => (c.code === code ? next : c)) : [next, ...s.coupons],
        }));
      },

      deleteCoupon: (code) => {
        const coupon = get().coupons.find((c) => c.code === code);
        if (coupon && coupon.uses > 0) {
          throw new AppError('Este cupón ya fue usado. Desactivalo en lugar de eliminarlo para conservar el historial.', 'conflict');
        }
        set((s) => ({ coupons: s.coupons.filter((c) => c.code !== code) }));
      },

      addUser: (user) => {
        const email = user.email.toLowerCase();
        if (get().users.some((u) => u.email.toLowerCase() === email)) {
          throw new AppError('Ya existe una cuenta con ese correo.', 'conflict');
        }
        set((s) => ({ users: [...s.users, user] }));
      },

      updateUser: (userId, patch) =>
        set((s) => ({ users: s.users.map((u) => (u.id === userId ? { ...u, ...patch } : u)) })),

      commitOrder: (order) => {
        const { products, coupons } = get();

        // Revalidación final dentro de la misma operación: nunca se descuenta stock inexistente.
        for (const line of order.lines) {
          const product = products.find((p) => p.id === line.productId);
          const variant = product?.variants.find((v) => v.id === line.variantId);
          if (!product || !variant || variant.stock < line.qty) {
            throw new AppError(`No hay stock suficiente de ${line.name} (${line.variantLabel}).`, 'business');
          }
        }

        set((s) => ({
          products: s.products.map((p) => {
            const linesForProduct = order.lines.filter((l) => l.productId === p.id);
            if (linesForProduct.length === 0) return p;
            return {
              ...p,
              sales: p.sales + linesForProduct.reduce((sum, l) => sum + l.qty, 0),
              variants: p.variants.map((v) => {
                const line = linesForProduct.find((l) => l.variantId === v.id);
                return line ? { ...v, stock: v.stock - line.qty } : v;
              }),
            };
          }),
          coupons: order.couponCode
            ? coupons.map((c) => (c.code === order.couponCode ? { ...c, uses: c.uses + 1 } : c))
            : coupons,
          orders: [order, ...s.orders],
        }));
      },

      updateOrderStatus: (orderId, status, note) => {
        const order = get().orders.find((o) => o.id === orderId);
        if (!order) throw new AppError('No encontramos ese pedido.', 'not_found');
        if (order.status === 'cancelado') throw new AppError('Un pedido cancelado no puede modificarse.', 'business');
        if (status === 'cancelado' && !CANCELLABLE.includes(order.status)) {
          throw new AppError('Este pedido ya fue enviado y no puede cancelarse online.', 'business');
        }

        set((s) => ({
          orders: s.orders.map((o) =>
            o.id !== orderId
              ? o
              : { ...o, status, timeline: [...o.timeline, { status, at: new Date().toISOString(), note }] },
          ),
          // Al cancelar, el stock vuelve a estar disponible.
          products:
            status !== 'cancelado'
              ? s.products
              : s.products.map((p) => {
                  const lines = order.lines.filter((l) => l.productId === p.id);
                  if (lines.length === 0) return p;
                  return {
                    ...p,
                    sales: Math.max(0, p.sales - lines.reduce((sum, l) => sum + l.qty, 0)),
                    variants: p.variants.map((v) => {
                      const line = lines.find((l) => l.variantId === v.id);
                      return line ? { ...v, stock: v.stock + line.qty } : v;
                    }),
                  };
                }),
          coupons:
            status === 'cancelado' && order.couponCode
              ? s.coupons.map((c) => (c.code === order.couponCode ? { ...c, uses: Math.max(0, c.uses - 1) } : c))
              : s.coupons,
        }));
      },

      addSubscriber: (email) => {
        const normalized = email.trim().toLowerCase();
        if (get().subscribers.includes(normalized)) throw new AppError('Este correo ya está suscripto.', 'conflict');
        set((s) => ({ subscribers: [...s.subscribers, normalized] }));
      },

      resetDb: () => set({ ...SEED, users: get().users.filter((u) => u.role === 'admin') }),
    }),
    {
      name: DB_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
