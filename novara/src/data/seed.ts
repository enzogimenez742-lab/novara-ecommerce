import type { Category, Product, Review, Coupon } from '@/types';

/**
 * DATOS DE DEMOSTRACIÓN.
 * NOVARA es una tienda ficticia. Productos, marcas, precios, reseñas y cupones
 * son ilustrativos y se usan para sembrar el almacenamiento local la primera vez.
 */

export const CATEGORIES: Category[] = [
  { id: 'audio', name: 'Audio', description: 'Auriculares y parlantes de alta fidelidad' },
  { id: 'smartphones', name: 'Smartphones', description: 'Los últimos modelos con cámara de precisión' },
  { id: 'computadoras', name: 'Computadoras', description: 'Notebooks y tablets para crear sin límites' },
  { id: 'accesorios', name: 'Accesorios', description: 'Cargadores, cables y protección premium' },
  { id: 'hogar', name: 'Hogar inteligente', description: 'Iluminación, sensores y control por voz' },
  { id: 'wearables', name: 'Wearables', description: 'Relojes y bandas para tu actividad diaria' },
];

export const BRANDS = ['Novara', 'Aurelia', 'Volta', 'Kestrel', 'Lumen', 'Orbit'];

const now = '2026-11-15T10:00:00.000Z';

export const DEMO_PRODUCTS: Product[] = [
  {
    id: 'p-001', slug: 'auriculares-aurelia-aether', name: 'Auriculares Aether ANC', brand: 'Aurelia', category: 'audio',
    price: 289000, compareAt: 329000,
    description: 'Cancelación de ruido adaptativa, 36 horas de batería y un sonido equilibrado con graves profundos. Diseño liviano para uso prolongado.',
    specs: { Conectividad: 'Bluetooth 5.3', Batería: '36 h', 'Cancelación de ruido': 'Adaptativa', Peso: '250 g' },
    tags: ['inalámbrico', 'cancelación de ruido'],
    variants: [
      { id: 'v-001a', label: 'Negro mate', priceDelta: 0, stock: 14 },
      { id: 'v-001b', label: 'Marfil', priceDelta: 0, stock: 6 },
    ],
    palette: ['#4c1d95', '#1e1b2e'], sales: 184, featured: true, offer: true, archived: false, createdAt: now,
  },
  {
    id: 'p-002', slug: 'parlante-volta-pulse', name: 'Parlante Pulse 360', brand: 'Volta', category: 'audio',
    price: 159000,
    description: 'Parlante portátil con sonido envolvente de 360°, resistencia IP67 y 20 horas de reproducción.',
    specs: { Potencia: '40 W', Batería: '20 h', Resistencia: 'IP67', Conectividad: 'Bluetooth 5.2' },
    tags: ['portátil', 'impermeable'],
    variants: [
      { id: 'v-002a', label: 'Violeta', priceDelta: 0, stock: 20 },
      { id: 'v-002b', label: 'Grafito', priceDelta: 0, stock: 0 },
    ],
    palette: ['#7c3aed', '#2e1065'], sales: 97, featured: false, offer: false, archived: false, createdAt: now,
  },
  {
    id: 'p-003', slug: 'smartphone-novara-x9', name: 'Novara X9', brand: 'Novara', category: 'smartphones',
    price: 1290000, compareAt: 1390000,
    description: 'Pantalla AMOLED de 6,7", triple cámara con zoom óptico 3x y procesador de última generación.',
    specs: { Pantalla: '6,7" AMOLED 120 Hz', Cámara: '50 MP + 12 MP + 8 MP', Batería: '5000 mAh', Almacenamiento: '256 GB' },
    tags: ['5G', 'cámara'],
    variants: [
      { id: 'v-003a', label: '256 GB · Índigo', priceDelta: 0, stock: 9 },
      { id: 'v-003b', label: '512 GB · Índigo', priceDelta: 150000, stock: 4 },
      { id: 'v-003c', label: '512 GB · Arena', priceDelta: 150000, stock: 3 },
    ],
    palette: ['#5b21b6', '#0f0a1f'], sales: 312, featured: true, offer: true, archived: false, createdAt: now,
  },
  {
    id: 'p-004', slug: 'smartphone-kestrel-nova-lite', name: 'Kestrel Nova Lite', brand: 'Kestrel', category: 'smartphones',
    price: 649000,
    description: 'Rendimiento equilibrado para el día a día, batería de larga duración y carga rápida de 45 W.',
    specs: { Pantalla: '6,5" LCD 90 Hz', Cámara: '48 MP', Batería: '5500 mAh', Almacenamiento: '128 GB' },
    tags: ['carga rápida'],
    variants: [
      { id: 'v-004a', label: '128 GB · Azul', priceDelta: 0, stock: 25 },
      { id: 'v-004b', label: '128 GB · Negro', priceDelta: 0, stock: 2 },
    ],
    palette: ['#1e3a8a', '#0b1220'], sales: 146, featured: false, offer: false, archived: false, createdAt: now,
  },
  {
    id: 'p-005', slug: 'notebook-novara-airline-14', name: 'Notebook Airline 14', brand: 'Novara', category: 'computadoras',
    price: 1450000,
    description: 'Chasis de aluminio de 1,1 kg, pantalla 2.5K y 16 GB de memoria. Pensada para trabajar en cualquier lugar.',
    specs: { Pantalla: '14" 2.5K IPS', Procesador: '8 núcleos', Memoria: '16 GB', Almacenamiento: '512 GB SSD', Peso: '1,1 kg' },
    tags: ['ultraliviana'],
    variants: [
      { id: 'v-005a', label: 'Plata', priceDelta: 0, stock: 5 },
      { id: 'v-005b', label: 'Gris espacial', priceDelta: 0, stock: 7 },
    ],
    palette: ['#64748b', '#0f172a'], sales: 58, featured: true, offer: false, archived: false, createdAt: now,
  },
  {
    id: 'p-006', slug: 'tablet-orbit-tab-11', name: 'Orbit Tab 11', brand: 'Orbit', category: 'computadoras',
    price: 620000, compareAt: 690000,
    description: 'Tablet de 11" con lápiz óptico incluido. Ideal para notas, dibujo y lectura.',
    specs: { Pantalla: '11" 120 Hz', Almacenamiento: '128 GB', Lápiz: 'Incluido', Batería: '10 h' },
    tags: ['lápiz incluido'],
    variants: [
      { id: 'v-006a', label: 'Wifi · 128 GB', priceDelta: 0, stock: 11 },
      { id: 'v-006b', label: 'Wifi + 5G · 256 GB', priceDelta: 180000, stock: 3 },
    ],
    palette: ['#0ea5e9', '#082f49'], sales: 75, featured: false, offer: true, archived: false, createdAt: now,
  },
  {
    id: 'p-007', slug: 'cargador-volta-gan-100', name: 'Cargador GaN 100 W', brand: 'Volta', category: 'accesorios',
    price: 74900,
    description: 'Cargador compacto de 3 puertos con tecnología GaN. Carga notebook, tablet y smartphone a la vez.',
    specs: { Potencia: '100 W', Puertos: '2 USB-C + 1 USB-A', Tecnología: 'GaN', Peso: '150 g' },
    tags: ['compacto'],
    variants: [{ id: 'v-007a', label: 'Blanco', priceDelta: 0, stock: 40 }],
    palette: ['#e5e7eb', '#6b7280'], sales: 230, featured: false, offer: false, archived: false, createdAt: now,
  },
  {
    id: 'p-008', slug: 'cable-novara-usbc-2m', name: 'Cable USB-C a USB-C 2 m', brand: 'Novara', category: 'accesorios',
    price: 18900,
    description: 'Trenzado reforzado, soporta 240 W y transferencia de datos de 10 Gbps.',
    specs: { Longitud: '2 m', Potencia: '240 W', Datos: '10 Gbps' },
    tags: ['trenzado'],
    variants: [
      { id: 'v-008a', label: 'Negro', priceDelta: 0, stock: 80 },
      { id: 'v-008b', label: 'Violeta', priceDelta: 0, stock: 35 },
    ],
    palette: ['#8b5cf6', '#2e1065'], sales: 410, featured: false, offer: false, archived: false, createdAt: now,
  },
  {
    id: 'p-009', slug: 'funda-novara-x9', name: 'Funda Silicona para X9', brand: 'Novara', category: 'accesorios',
    price: 32000,
    description: 'Funda de silicona suave con interior de microfibra y bordes reforzados.',
    specs: { Compatibilidad: 'Novara X9', Material: 'Silicona' },
    tags: ['protección'],
    variants: [
      { id: 'v-009a', label: 'Violeta', priceDelta: 0, stock: 0 },
      { id: 'v-009b', label: 'Negra', priceDelta: 0, stock: 12 },
    ],
    palette: ['#a78bfa', '#3b0764'], sales: 88, featured: false, offer: true, archived: false, createdAt: now,
  },
  {
    id: 'p-010', slug: 'lampara-lumen-smart', name: 'Lámpara Lumen Smart', brand: 'Lumen', category: 'hogar',
    price: 98000,
    description: 'Luz regulable de 16 millones de colores, compatible con control por voz y programación de escenas.',
    specs: {
  Potencia: '9 W',
  Colores: '16 millones',
  Conectividad: 'Wifi',
  'Vida útil': '25.000 h'
},
    tags: ['control por voz'],
    variants: [{ id: 'v-010a', label: 'Blanca', priceDelta: 0, stock: 18 }],
    palette: ['#fde68a', '#78350f'], sales: 121, featured: false, offer: false, archived: false, createdAt: now,
  },
  {
    id: 'p-011', slug: 'sensor-lumen-hub', name: 'Hub Lumen Central', brand: 'Lumen', category: 'hogar',
    price: 145000,
    description: 'Central de control para tu hogar: sensores de movimiento, temperatura y apertura de puertas.',
    specs: { Protocolos: 'Wifi, Zigbee', Sensores: 'Movimiento, temperatura', Alimentación: 'USB-C' },
    tags: ['domótica'],
    variants: [{ id: 'v-011a', label: 'Estándar', priceDelta: 0, stock: 7 }],
    palette: ['#22d3ee', '#0c4a6e'], sales: 39, featured: true, offer: false, archived: false, createdAt: now,
  },
  {
    id: 'p-012', slug: 'reloj-novara-pulse-s', name: 'Reloj Novara Pulse S', brand: 'Novara', category: 'wearables',
    price: 389000, compareAt: 429000,
    description: 'Monitor de frecuencia cardíaca, GPS integrado y 7 días de autonomía. Pantalla AMOLED siempre encendida.',
    specs: { Pantalla: '1,9" AMOLED', Autonomía: '7 días', Resistencia: '5 ATM', GPS: 'Sí' },
    tags: ['deporte', 'GPS'],
    variants: [
      { id: 'v-012a', label: '41 mm · Negro', priceDelta: 0, stock: 10 },
      { id: 'v-012b', label: '45 mm · Plata', priceDelta: 25000, stock: 6 },
    ],
    palette: ['#374151', '#030712'], sales: 167, featured: true, offer: true, archived: false, createdAt: now,
  },
  {
    id: 'p-013', slug: 'banda-kestrel-fit', name: 'Banda Kestrel Fit', brand: 'Kestrel', category: 'wearables',
    price: 96000,
    description: 'Pulsera de actividad con seguimiento de sueño y 14 días de batería.',
    specs: { Pantalla: 'AMOLED 1,1"', Autonomía: '14 días', Resistencia: '5 ATM' },
    tags: ['fitness'],
    variants: [
      { id: 'v-013a', label: 'Verde', priceDelta: 0, stock: 15 },
      { id: 'v-013b', label: 'Rosa', priceDelta: 0, stock: 0 },
    ],
    palette: ['#34d399', '#064e3b'], sales: 62, featured: false, offer: false, archived: false, createdAt: now,
  },
  {
    id: 'p-014', slug: 'auriculares-volta-buds', name: 'Auriculares Volta Buds', brand: 'Volta', category: 'audio',
    price: 119000,
    description: 'Auriculares intraurales con estuche de carga y modo transparencia.',
    specs: { Conectividad: 'Bluetooth 5.3', Batería: '28 h con estuche', Resistencia: 'IPX4' },
    tags: ['intraurales'],
    variants: [{ id: 'v-014a', label: 'Blanco', priceDelta: 0, stock: 33 }],
    palette: ['#f5f5f4', '#44403c'], sales: 205, featured: false, offer: false, archived: false, createdAt: now,
  },
  {
    id: 'p-015', slug: 'soporte-novara-escritorio', name: 'Soporte de Escritorio Ajustable', brand: 'Novara', category: 'accesorios',
    price: 56000,
    description: 'Soporte de aluminio con altura regulable para notebooks de 11" a 17".',
    specs: { Material: 'Aluminio', Compatibilidad: '11" a 17"', Peso: '640 g' },
    tags: ['ergonomía'],
    variants: [{ id: 'v-015a', label: 'Plata', priceDelta: 0, stock: 4 }],
    palette: ['#cbd5e1', '#334155'], sales: 49, featured: false, offer: false, archived: false, createdAt: now,
  },
  {
    id: 'p-016', slug: 'teclado-kestrel-mech', name: 'Teclado Mecánico Kestrel K75', brand: 'Kestrel', category: 'accesorios',
    price: 210000, compareAt: 240000,
    description: 'Teclado compacto con switches lineales, retroiluminación RGB y conexión inalámbrica tri-modo.',
    specs: { Formato: '75 %', Switches: 'Lineales', Conectividad: 'Bluetooth, 2,4 GHz, USB-C' },
    tags: ['mecánico', 'inalámbrico'],
    variants: [
      { id: 'v-016a', label: 'Negro · Lineal', priceDelta: 0, stock: 8 },
      { id: 'v-016b', label: 'Blanco · Táctil', priceDelta: 0, stock: 5 },
    ],
    palette: ['#4b5563', '#111827'], sales: 71, featured: false, offer: true, archived: false, createdAt: now,
  },
];

export const DEMO_REVIEWS: Review[] = [
  { id: 'rv-01', productId: 'p-001', author: 'Julián M.', rating: 5, comment: 'La cancelación de ruido es excelente, sobre todo en el colectivo. Muy cómodos.', createdAt: '2026-10-02T12:00:00.000Z' },
  { id: 'rv-02', productId: 'p-001', author: 'Camila R.', rating: 4, comment: 'Gran batería. Le bajaría un poco el peso del estuche, pero el sonido es muy bueno.', createdAt: '2026-10-19T12:00:00.000Z' },
  { id: 'rv-03', productId: 'p-003', author: 'Nicolás P.', rating: 5, comment: 'La cámara del zoom es impresionante. Llegó en tiempo y bien embalado.', createdAt: '2026-09-22T12:00:00.000Z' },
  { id: 'rv-04', productId: 'p-008', author: 'Valeria S.', rating: 5, comment: 'Cable muy resistente. Lo uso a diario con la notebook desde hace meses.', createdAt: '2026-08-11T12:00:00.000Z' },
  { id: 'rv-05', productId: 'p-012', author: 'Federico L.', rating: 4, comment: 'El GPS es preciso y la batería aguanta bien. La app es sencilla de usar.', createdAt: '2026-11-01T12:00:00.000Z' },
  { id: 'rv-06', productId: 'p-010', author: 'Sofía T.', rating: 5, comment: 'Se integra perfecto con el asistente de voz y las escenas son muy fáciles de armar.', createdAt: '2026-07-30T12:00:00.000Z' },
];

export const DEMO_COUPONS: Coupon[] = [
  { code: 'BIENVENIDA10', description: '10% en tu primera compra', type: 'percent', value: 10, minSubtotal: 50000, active: true, uses: 12 },
  { code: 'ENVIOGRATIS', description: '$15.000 de descuento', type: 'fixed', value: 15000, minSubtotal: 120000, active: true, maxUses: 100, uses: 34 },
  { code: 'VERANO25', description: '25% en compras mayores a $500.000', type: 'percent', value: 25, minSubtotal: 500000, active: false, uses: 0 },
];
