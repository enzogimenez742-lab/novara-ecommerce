import type { Order, User } from '@/types';

/** Los pedidos cancelados no cuentan como facturación. */
export const billable = (orders: Order[]) => orders.filter((o) => o.status !== 'cancelado');

const dayKey = (iso: string) => iso.slice(0, 10);

export function dayRange(days: number, now: Date = new Date()): string[] {
  const out: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

export interface DayPoint {
  date: string;
  revenue: number;
  orders: number;
}

/** Facturación y cantidad de pedidos por día, incluyendo días sin ventas. */
export function revenueByDay(orders: Order[], days: number, now: Date = new Date()): DayPoint[] {
  const range = dayRange(days, now);
  const map = new Map(range.map((d) => [d, { date: d, revenue: 0, orders: 0 }]));
  for (const o of billable(orders)) {
    const point = map.get(dayKey(o.createdAt));
    if (point) {
      point.revenue += o.total;
      point.orders += 1;
    }
  }
  return range.map((d) => map.get(d)!);
}

export interface Kpis {
  revenue: number;
  orders: number;
  averageTicket: number;
  unitsSold: number;
  cancelled: number;
  customers: number;
}

export function kpis(orders: Order[], users: User[]): Kpis {
  const paid = billable(orders);
  const revenue = paid.reduce((s, o) => s + o.total, 0);
  return {
    revenue,
    orders: paid.length,
    averageTicket: paid.length ? revenue / paid.length : 0,
    unitsSold: paid.reduce((s, o) => s + o.lines.reduce((ls, l) => ls + l.qty, 0), 0),
    cancelled: orders.length - paid.length,
    customers: users.filter((u) => u.role === 'cliente').length,
  };
}

export function topProducts(orders: Order[], limit = 5): Array<{ productId: string; name: string; units: number; revenue: number }> {
  const acc = new Map<string, { productId: string; name: string; units: number; revenue: number }>();
  for (const o of billable(orders)) {
    for (const l of o.lines) {
      const row = acc.get(l.productId) ?? { productId: l.productId, name: l.name, units: 0, revenue: 0 };
      row.units += l.qty;
      row.revenue += l.qty * l.unitPrice;
      acc.set(l.productId, row);
    }
  }
  return [...acc.values()].sort((a, b) => b.revenue - a.revenue).slice(0, limit);
}

export interface CustomerRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  orders: number;
  spent: number;
  lastOrder?: string;
}

export function customerRows(users: User[], orders: Order[]): CustomerRow[] {
  return users
    .filter((u) => u.role === 'cliente')
    .map((u) => {
      const mine = orders.filter((o) => o.userId === u.id);
      const paid = billable(mine);
      const last = [...mine].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        orders: mine.length,
        spent: paid.reduce((s, o) => s + o.total, 0),
        lastOrder: last?.createdAt,
      };
    })
    .sort((a, b) => b.spent - a.spent);
}
