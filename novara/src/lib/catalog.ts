import type { CategoryId, Product, Review } from '@/types';

export const PAGE_SIZE = 12;

export const SORT_OPTIONS = [
  { value: 'relevancia', label: 'Relevancia' },
  { value: 'popularidad', label: 'Más vendidos' },
  { value: 'novedades', label: 'Novedades' },
  { value: 'precio-asc', label: 'Precio: menor a mayor' },
  { value: 'precio-desc', label: 'Precio: mayor a menor' },
] as const;

export type SortValue = (typeof SORT_OPTIONS)[number]['value'];

/** Estado completo del catálogo. Vive en la URL para que los filtros sean compartibles. */
export interface CatalogQuery {
  q: string;
  categories: CategoryId[];
  brands: string[];
  min?: number;
  max?: number;
  minRating: number;
  inStock: boolean;
  sort: SortValue;
  page: number;
}

const toList = (v: string | null) => (v ? v.split(',').filter(Boolean) : []);
const toNum = (v: string | null) => (v && !Number.isNaN(Number(v)) ? Number(v) : undefined);

export function parseQuery(params: URLSearchParams): CatalogQuery {
  const sort = SORT_OPTIONS.some((o) => o.value === params.get('orden')) ? (params.get('orden') as SortValue) : 'relevancia';
  return {
    q: params.get('q') ?? '',
    categories: toList(params.get('categoria')) as CategoryId[],
    brands: toList(params.get('marca')),
    min: toNum(params.get('min')),
    max: toNum(params.get('max')),
    minRating: Math.min(5, toNum(params.get('valoracion')) ?? 0),
    inStock: params.get('stock') === '1',
    sort,
    page: Math.max(1, toNum(params.get('pagina')) ?? 1),
  };
}

/** Serializa solo los valores que difieren de los predeterminados. */
export function toParams(query: CatalogQuery): URLSearchParams {
  const p = new URLSearchParams();
  if (query.q) p.set('q', query.q);
  if (query.categories.length) p.set('categoria', query.categories.join(','));
  if (query.brands.length) p.set('marca', query.brands.join(','));
  if (query.min !== undefined) p.set('min', String(query.min));
  if (query.max !== undefined) p.set('max', String(query.max));
  if (query.minRating > 0) p.set('valoracion', String(query.minRating));
  if (query.inStock) p.set('stock', '1');
  if (query.sort !== 'relevancia') p.set('orden', query.sort);
  if (query.page > 1) p.set('pagina', String(query.page));
  return p;
}

export const totalStock = (p: Product) => p.variants.reduce((sum, v) => sum + v.stock, 0);

export const minPrice = (p: Product) => Math.min(...p.variants.map((v) => p.price + v.priceDelta));

export function ratingOf(productId: string, reviews: Review[]): { average: number; count: number } {
  const own = reviews.filter((r) => r.productId === productId);
  if (own.length === 0) return { average: 0, count: 0 };
  return { average: own.reduce((s, r) => s + r.rating, 0) / own.length, count: own.length };
}

const normalize = (text: string) =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

const matchesText = (product: Product, q: string) => {
  if (!q) return true;
  const haystack = normalize([product.name, product.brand, ...product.tags, product.description].join(' '));
  return normalize(q)
    .split(/\s+/)
    .every((term) => haystack.includes(term));
};

export interface CatalogResult {
  items: Product[];
  total: number;
  totalPages: number;
  page: number;
}

/** Aplica todos los filtros combinados y luego ordena y pagina. */
export function applyCatalog(products: Product[], reviews: Review[], query: CatalogQuery): CatalogResult {
  const filtered = products.filter((p) => {
    if (p.archived) return false;
    if (!matchesText(p, query.q)) return false;
    if (query.categories.length && !query.categories.includes(p.category)) return false;
    if (query.brands.length && !query.brands.includes(p.brand)) return false;
    const price = minPrice(p);
    if (query.min !== undefined && price < query.min) return false;
    if (query.max !== undefined && price > query.max) return false;
    if (query.minRating > 0 && ratingOf(p.id, reviews).average < query.minRating) return false;
    if (query.inStock && totalStock(p) === 0) return false;
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    switch (query.sort) {
      case 'precio-asc':
        return minPrice(a) - minPrice(b);
      case 'precio-desc':
        return minPrice(b) - minPrice(a);
      case 'popularidad':
        return b.sales - a.sales;
      case 'novedades':
        return b.createdAt.localeCompare(a.createdAt);
      default:
        // Relevancia: coincidencias en el nombre primero, luego destacados.
        if (query.q) {
          const aName = normalize(a.name).includes(normalize(query.q)) ? 1 : 0;
          const bName = normalize(b.name).includes(normalize(query.q)) ? 1 : 0;
          if (aName !== bName) return bName - aName;
        }
        return Number(b.featured) - Number(a.featured);
    }
  });

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const page = Math.min(query.page, totalPages);
  const start = (page - 1) * PAGE_SIZE;
  return { items: sorted.slice(start, start + PAGE_SIZE), total: sorted.length, totalPages, page };
}

/** Sugerencias para el buscador: coincidencias por nombre o marca, máximo `limit`. */
export function suggest(products: Product[], q: string, limit = 6): Product[] {
  const term = normalize(q);
  if (term.length < 2) return [];
  return products
    .filter((p) => !p.archived && (normalize(p.name).includes(term) || normalize(p.brand).includes(term)))
    .slice(0, limit);
}
