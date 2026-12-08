export type CategoryId = 'audio' | 'smartphones' | 'computadoras' | 'accesorios' | 'hogar' | 'wearables';

export interface Category {
  id: CategoryId;
  name: string;
  description: string;
}

export interface Variant {
  id: string;
  label: string;
  /** Diferencia de precio respecto del precio base del producto. */
  priceDelta: number;
  stock: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: CategoryId;
  /** Precio base en ARS. */
  price: number;
  /** Precio de referencia tachado, opcional. */
  compareAt?: number;
  description: string;
  specs: Record<string, string>;
  tags: string[];
  variants: Variant[];
  /** Par de tonos para el fondo mientras carga la foto (o si falla). */
  palette: [string, string];
  /** URLs de fotografías (opcional). Si falta, se usan fotos de demostración generadas por slug. */
  images?: string[];
  /** Cantidad de unidades vendidas: alimenta "más vendidos" y el orden por popularidad. */
  sales: number;
  featured: boolean;
  offer: boolean;
  /** Los productos archivados no aparecen en la tienda pero conservan el historial de pedidos. */
  archived: boolean;
  createdAt: string;
}

export interface Review {
  id: string;
  productId: string;
  userId?: string;
  author: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export type CouponType = 'percent' | 'fixed';

export interface Coupon {
  code: string;
  description: string;
  type: CouponType;
  value: number;
  minSubtotal: number;
  active: boolean;
  expiresAt?: string;
  maxUses?: number;
  uses: number;
}

export type DeliveryMethod = 'estandar' | 'express' | 'retiro';

export type OrderStatus = 'pendiente' | 'confirmado' | 'preparado' | 'enviado' | 'entregado' | 'cancelado';

export interface Address {
  id: string;
  label: string;
  recipient: string;
  street: string;
  city: string;
  province: string;
  zip: string;
  phone: string;
}

export interface OrderLine {
  productId: string;
  variantId: string;
  name: string;
  variantLabel: string;
  unitPrice: number;
  qty: number;
}

export interface OrderEvent {
  status: OrderStatus;
  at: string;
  note?: string;
}

export interface Order {
  id: string;
  number: string;
  userId?: string;
  email: string;
  customerName: string;
  lines: OrderLine[];
  subtotal: number;
  discount: number;
  shippingCost: number;
  total: number;
  couponCode?: string;
  deliveryMethod: DeliveryMethod;
  shippingAddress?: string;
  status: OrderStatus;
  timeline: OrderEvent[];
  createdAt: string;
}

export type Role = 'cliente' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  passwordHash: string;
  salt: string;
  addresses: Address[];
  createdAt: string;
}

export interface CartLine {
  key: string; // `${productId}:${variantId}`
  productId: string;
  variantId: string;
  qty: number;
}

export interface CheckoutInput {
  email: string;
  customerName: string;
  phone: string;
  deliveryMethod: DeliveryMethod;
  address?: Omit<Address, 'id' | 'label'>;
  couponCode?: string;
  acceptTerms: boolean;
}

export type ToastVariant = 'success' | 'error' | 'info';

export interface Toast {
  id: string;
  variant: ToastVariant;
  title: string;
  message?: string;
}
