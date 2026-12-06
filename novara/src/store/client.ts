import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { AppError } from '@/lib/errors';
import { randomId } from '@/lib/format';
import type { CartLine, Toast, ToastVariant } from '@/types';

/* ---------------------------- Carrito ---------------------------- */

export interface CartState {
  lines: CartLine[];
  couponCode?: string;
  addLine: (productId: string, variantId: string, qty: number, maxStock: number) => void;
  setQty: (key: string, qty: number, maxStock: number) => void;
  removeLine: (key: string) => void;
  setCoupon: (code?: string) => void;
  clear: () => void;
}

export const cartKey = (productId: string, variantId: string) => `${productId}:${variantId}`;

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      couponCode: undefined,

      addLine: (productId, variantId, qty, maxStock) => {
        if (qty < 1) throw new AppError('La cantidad debe ser al menos 1.', 'validation');
        const key = cartKey(productId, variantId);
        const current = get().lines.find((l) => l.key === key)?.qty ?? 0;
        const total = current + qty;
        if (maxStock === 0) throw new AppError('Este producto no tiene stock disponible.', 'business');
        if (total > maxStock) {
          throw new AppError(`Solo podés llevar ${maxStock} unidades. Ya tenés ${current} en el carrito.`, 'business');
        }
        set((s) => ({
          lines: current
            ? s.lines.map((l) => (l.key === key ? { ...l, qty: total } : l))
            : [...s.lines, { key, productId, variantId, qty }],
        }));
      },

      setQty: (key, qty, maxStock) => {
        if (!Number.isInteger(qty) || qty < 1) throw new AppError('La cantidad debe ser al menos 1.', 'validation');
        if (qty > maxStock) throw new AppError(`Solo quedan ${maxStock} unidades disponibles.`, 'business');
        set((s) => ({ lines: s.lines.map((l) => (l.key === key ? { ...l, qty } : l)) }));
      },

      removeLine: (key) => set((s) => ({ lines: s.lines.filter((l) => l.key !== key) })),

      setCoupon: (code) => set({ couponCode: code }),

      clear: () => set({ lines: [], couponCode: undefined }),
    }),
    { name: 'novara-cart:v1', storage: createJSONStorage(() => localStorage) },
  ),
);

/* ---------------------------- Sesión ---------------------------- */

interface SessionState {
  userId: string | null;
  login: (userId: string) => void;
  logout: () => void;
}

export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      userId: null,
      login: (userId) => set({ userId }),
      logout: () => set({ userId: null }),
    }),
    { name: 'novara-session:v1', storage: createJSONStorage(() => localStorage) },
  ),
);

/* ---------------------------- Favoritos ---------------------------- */

interface FavoritesState {
  ids: string[];
  toggle: (productId: string) => void;
}

/**
 * Favoritos por dispositivo. En producción se guardarían en la cuenta del cliente
 * (tabla favorites con user_id), ver docs/ARQUITECTURA.md.
 */
export const useFavorites = create<FavoritesState>()(
  persist(
    (set, get) => ({
      ids: [],
      toggle: (productId) =>
        set({ ids: get().ids.includes(productId) ? get().ids.filter((i) => i !== productId) : [...get().ids, productId] }),
    }),
    { name: 'novara-favorites:v1', storage: createJSONStorage(() => localStorage) },
  ),
);

/* ---------------------------- Notificaciones ---------------------------- */

interface ToastState {
  toasts: Toast[];
  notify: (variant: ToastVariant, title: string, message?: string) => void;
  dismiss: (id: string) => void;
}

export const useToasts = create<ToastState>()((set, get) => ({
  toasts: [],
  notify: (variant, title, message) => {
    const toast: Toast = { id: randomId('toast'), variant, title, message };
    set((s) => ({ toasts: [...s.toasts.slice(-3), toast] }));
    window.setTimeout(() => get().dismiss(toast.id), 4500);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
