# NOVARA · Tienda online de tecnología premium

Proyecto demo de e-commerce con catálogo, carrito, checkout, cuentas de cliente y panel de administración. Es una tienda ficticia: los productos, precios y datos son de ejemplo.

> **Importante:** los pagos son simulados. La demo no cobra dinero ni solicita ni guarda datos de tarjetas.

## Requisitos

- Node.js 18.18 o superior
- npm 9 o superior

## Instalación y uso

```bash
npm install
npm run dev        # servidor de desarrollo en http://localhost:5174
npm run build      # verificación de tipos + build de producción en dist/
npm run preview    # sirve el build de producción
npm run typecheck  # solo verificación de tipos
```

## Cuentas de demostración

| Rol | Correo | Contraseña | Qué permite |
|---|---|---|---|
| Cliente | `cliente@novara.demo` | `Demo2026` | Comprar, ver pedidos, direcciones y favoritos |
| Administrador | `admin@novara.demo` | `Admin2026` | Todo lo anterior + panel `/admin` |

También se puede comprar sin cuenta (como invitado) y crear una cuenta nueva desde **Crear cuenta**.

## Recorrido sugerido

1. **Catálogo**: filtrá por categoría, precio, marca y calificación; ordená y buscá. Los filtros quedan en la URL.
2. **Producto**: elegí variante, revisá stock, agregá a favoritos y dejá una reseña.
3. **Carrito**: probá los cupones de ejemplo. `BIENVENIDA10` da 10% desde $50.000 y `ENVIOGRATIS` descuenta $15.000 desde $120.000. `VERANO25` existe pero está inactivo, para mostrar cómo se rechaza un cupón. Cada cupón indica sus condiciones en el carrito.
4. **Checkout**: completá tus datos y confirmá. Verás la pantalla de pedido y el seguimiento.
5. **Cuenta**: seguí el estado del pedido, cancelalo si está pendiente o confirmado y editá tu perfil.
6. **Panel** (con la cuenta admin): cambiá el estado de pedidos, ajustá stock, creá productos y cupones, y exportá informes en CSV.

## Funcionalidades

**Tienda**
- Inicio con promoción, destacados, categorías, ofertas, más vendidos, marcas y newsletter.
- Catálogo con filtros combinables, ordenamiento, búsqueda con sugerencias y paginación.
- Ficha de producto con galería, variantes, stock, favoritos, reseñas y productos relacionados.
- Carrito con subtotales automáticos, cupones y persistencia.
- Checkout con validación, métodos de entrega y confirmación de pedido.

**Cuenta**
- Registro, inicio de sesión y cierre de sesión.
- Perfil editable, libreta de direcciones, historial de pedidos y seguimiento.
- Favoritos guardados.

**Panel de administración**
- Resumen con KPIs, gráfico de facturación por día y productos más vendidos.
- Productos: alta, edición, variantes, especificaciones y archivado.
- Inventario: edición de stock por variante, filtros de bajo stock y agotados, exportación CSV.
- Pedidos: filtros, búsqueda y cambio de estado con nota interna.
- Clientes: métricas por cliente y exportación.
- Cupones: alta, edición, activar o desactivar y eliminación protegida.
- Informes: período configurable y exportación de pedidos, detalle de ventas, inventario y clientes.

## Estructura del proyecto

```
src/
├── App.tsx              Rutas (con carga diferida)
├── main.tsx             Arranque, cuentas demo y límite de errores
├── index.css            Estilos base de Tailwind y accesibilidad
├── types/               Modelo de dominio
├── data/                Productos, reseñas, cupones y cuentas de ejemplo
├── lib/                 Lógica pura: dinero, catálogo, analítica, validación, CSV
├── store/               Estado persistido (db) y de cliente (carrito, sesión, favoritos)
├── services/            API de la aplicación: reglas, permisos y validación
├── hooks/               Hooks reutilizables
├── components/          ui/, layout/, home/, catalog/, product/, cart/, account/, admin/
└── pages/               Una página por ruta
docs/
└── ARQUITECTURA.md      Decisiones técnicas, permisos, modelo de datos y plan para Supabase
```

## Cambiar las imágenes

Los productos usan un degradado de marcador con el nombre del producto. Para usar fotos reales:

1. Colocá las imágenes en `public/productos/`.
2. Agregá el campo `images: string[]` al tipo `Product` en `src/types/index.ts`.
3. Reemplazá el componente `ProductImage` en `src/components/ui/Media.tsx` para que muestre la imagen si existe y el degradado si no.

## Tecnologías

React 18 · TypeScript · Vite · Tailwind CSS · React Router · Zustand · lucide-react

## Limitaciones de la demo

- Sin backend: los datos viven en el navegador de cada persona.
- La autenticación es de demostración y no es segura para producción.
- Pagos simulados; no hay integración con pasarelas reales.
- Imágenes de marcador en lugar de fotografías.

Para pasar a producción, el plan de migración a Supabase (base de datos, autenticación, políticas de acceso y transacciones de pedido) está en [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md).


## Imágenes
Las fotos de productos son de demostración (picsum.photos, una por producto y vista). Para usar fotos propias, agregá `images: ['https://…', …]` a cada producto en `src/data/seed.ts`; el degradado de `palette` queda como fondo de carga y de respaldo.
