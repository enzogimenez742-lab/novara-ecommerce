# NOVARA · Documentación técnica

Este documento describe cómo está organizado el código, qué reglas de negocio implementa, cómo se controlan los permisos y qué habría que cambiar para pasar de la demo a producción (Supabase/Postgres).

## 1. Stack

| Área | Elección | Motivo |
|---|---|---|
| UI | React 18 + TypeScript (modo estricto) | Componentes tipados, sin dependencias extra para el estado de UI |
| Build | Vite 5 | Arranque rápido y code splitting por ruta |
| Estilos | Tailwind CSS 3 | Tokens propios (`violet`, `ink`) definidos en `tailwind.config.js` |
| Ruteo | React Router 6 | Rutas anidadas, carga diferida y filtros del catálogo en la URL |
| Estado | Zustand 5 + middleware `persist` | Estado global simple con persistencia en `localStorage` |
| Iconos | lucide-react | Iconos SVG livianos y accesibles |

No hay librerías de gráficos: el gráfico de facturación es un SVG propio (`RevenueChart.tsx`) con tooltip accesible.

## 2. Capas

El código sigue una dependencia en una sola dirección. Cada capa solo importa de las que están debajo de ella.

```
pages  →  components (feature + ui + layout)
          ↓
        hooks
          ↓
        services   ← reglas de negocio, permisos, validación, latencia simulada
          ↓
        store      ← "base de datos" persistida (db) y estado de cliente (cart, session, favorites, toasts)
          ↓
        lib        ← funciones puras: dinero, catálogo, analítica, validación, CSV, criptografía
          ↓
        types / data (seed)
```

| Carpeta | Contenido |
|---|---|
| `src/types` | Modelo de dominio (`Product`, `Order`, `Coupon`, `User`, …) |
| `src/data` | Datos de ejemplo: 16 productos, 6 reseñas, 3 cupones y 2 cuentas demo |
| `src/lib` | Lógica pura, sin React ni acceso al store |
| `src/store/db.ts` | Tablas de la demo (productos, reseñas, cupones, pedidos, usuarios, suscriptores) |
| `src/store/client.ts` | Estado del navegador: carrito, sesión, favoritos y notificaciones |
| `src/services` | API asíncrona que usan la UI y el panel. Es el **único punto de escritura** |
| `src/hooks` | `useCartView` (totales del carrito), `usePageMeta`, `useDebounce` |
| `src/components` | `ui/` (primitivas), `layout/`, y uno por feature (`home`, `catalog`, `product`, `cart`, `account`, `admin`) |
| `src/pages` | Una página por ruta |

### Por qué existe la capa de servicios

Los componentes **no escriben en el store directamente**. Siempre llaman a `ordersApi`, `authApi`, `adminApi`, etc. Cada servicio:

1. verifica permisos (`requireSession`, `requireAdmin`, `canCustomerCancel`),
2. valida los datos de entrada,
3. ejecuta la operación en el store,
4. devuelve una promesa con latencia simulada (`delay`, 350 ms por defecto).

La latencia y la forma asíncrona hacen que la migración a una API real sea un cambio de implementación, no de interfaz. Ese es el punto de reemplazo para Supabase (sección 8).

## 3. Modelo de datos

```
User 1───* Address (embebido)
User 1───* Order (userId opcional: los invitados compran sin cuenta)
Order *───* OrderLine (embebido, con nombre y precio del momento de la compra)
Order *───1 Coupon (por código)
Product 1───* Variant (stock por variante)
Product 1───* Review (un usuario, una reseña por producto)
```

Decisiones relevantes:

- **Las líneas de pedido copian nombre y precio.** Un pedido histórico no cambia si el producto se edita o se archiva.
- **Los productos archivados no se borran.** Mantienen el historial de pedidos y reseñas.
- **Las variantes tienen `priceDelta`**, no precio absoluto: el precio base se edita en un solo lugar.

## 4. Reglas de negocio

### 4.1 Precios y totales

- El precio **siempre se recalcula desde la base de datos** (`priceLines` en `lib/money.ts`), nunca desde lo que envió la interfaz.
- `computeTotals(subtotal, discount, method)` calcula subtotal, descuento, envío y total. Lo usan el carrito, el checkout y el servicio de pedidos, así que los números coinciden.
- Envío (`SHIPPING_RATES`): retiro en tienda sin costo; estándar de $6.900, gratis desde $150.000 de subtotal; express de $12.900.

### 4.2 Cupones

- `checkCoupon(coupon, subtotal, now)` es la **única** validación de cupones. La usan la vista previa del carrito y la confirmación del pedido, por lo que nunca difieren.
- Un cupón es inválido si: está inactivo, venció, alcanzó `maxUses`, o el subtotal no llega a `minSubtotal`.
- El uso se incrementa **dentro de `commitOrder`**, junto con el descuento de stock. Si el pedido falla, el cupón no se consume.
- Un cupón con usos registrados no se puede eliminar, solo desactivar. Así el historial de pedidos siempre tiene un cupón válido al que referirse.

### 4.3 Stock

- El carrito limita la cantidad al stock visible (`maxStock`), pero **esa validación no es suficiente**.
- `commitOrder` revalida el stock de cada línea dentro de la misma operación y rechaza el pedido si alguna variante ya no alcanza. Así dos compradores no pueden llevarse la última unidad.
- Cancelar un pedido devuelve el stock y el uso del cupón.

### 4.4 Estados de pedido

```
pendiente ──► confirmado ──► preparado ──► enviado ──► entregado
    │             │              │
    └─────────────┴──────────────┴──► cancelado
```

- `NEXT_STATUS` (en `services/admin.ts`) define los únicos saltos permitidos desde el panel. No se puede pasar de `pendiente` a `entregado`.
- Un cliente solo puede cancelar mientras el pedido esté en `pendiente`, `confirmado` o `preparado` (`canCustomerCancel`).
- `entregado` y `cancelado` son estados finales.
- Cada cambio agrega un evento a `timeline`, con fecha y nota opcional. La línea de tiempo del cliente y la del panel salen del mismo dato.

### 4.5 Reseñas

- Solo se pueden dejar reseñas de productos existentes.
- Un usuario registrado puede dejar **una** reseña por producto (`addReview` lo bloquea).
- La calificación promedio se calcula a partir de las reseñas reales (`ratingOf`), no se guarda como dato fijo.

### 4.6 Newsletter y cuentas

- No se pueden registrar dos cuentas con el mismo correo; la comparación no distingue mayúsculas (`addUser`).
- Las contraseñas deben cumplir `passwordError` (longitud mínima y combinación de letras y números).

## 5. Permisos y seguridad

### 5.1 Capas de control

| Nivel | Mecanismo | Ejemplo |
|---|---|---|
| Ruta | `RequireSession`, `RequireAdmin` (`components/layout/Guards.tsx`) | `/cuenta/*` exige sesión; `/admin` exige rol admin |
| Servicio | `requireSession`, `requireAdmin`, `canCustomerCancel` (`services/permissions.ts`) | Cada función de `adminApi` llama a `requireAdmin` antes de escribir |
| Interfaz | Botones y opciones que no corresponden no aparecen | Un cliente no ve "Cancelar" en pedidos ya enviados |

La protección de rutas por sí sola no alcanza: cualquier código del navegador puede llamar a un servicio. Por eso cada escritura sensible vuelve a verificar el rol.

### 5.2 Autenticación de la demo

- Las contraseñas se guardan como hash **PBKDF2-SHA256 con 100.000 iteraciones** (Web Crypto), con una sal aleatoria por usuario.
- La comparación del hash tiene longitud constante y el error de login es genérico ("correo o contraseña incorrectos"), para no revelar qué cuentas existen.
- La sesión es solo un `userId` en `localStorage`.

**Limitación importante:** en la demo todo corre en el navegador. Quien tenga acceso a `localStorage` puede cambiar su propio rol. Esto es aceptable para una demostración de portfolio, pero **no es seguro para producción**. En producción la autenticación y los permisos deben vivir en el servidor (sección 8).

## 6. Persistencia

| Clave en `localStorage` | Contenido | Store |
|---|---|---|
| `novara-db:v1` | Productos, reseñas, cupones, pedidos, usuarios, suscriptores | `useDb` |
| `novara-cart:v1` | Líneas del carrito y cupón aplicado | `useCart` |
| `novara-session:v1` | `userId` de la sesión activa | `useSession` |
| `novara-favorites:v1` | Ids de productos favoritos | `useFavorites` |

- El "restablecer datos demo" del panel vuelve a cargar el seed y crea las cuentas demo. También cierra la sesión, porque el id del usuario anterior ya no existe.

## 7. Accesibilidad

- Enlace "Saltar al contenido" al inicio de cada página.
- Un único `<h1>` por página; los títulos de sección usan `<h2>` y `<h3>`.
- Búsqueda con patrón *combobox* (`aria-expanded`, `aria-activedescendant`), navegable con flechas y Escape.
- Filtros y selectores de período con `aria-pressed` o `role="radiogroup"`.
- Modales con foco atrapado, cierre con Escape y retorno del foco al disparador.
- Región `aria-live` para notificaciones y mensajes de error de formularios (`role="alert"`).
- Paginación con `aria-current="page"`.
- Gráfico con etiquetas por barra: cada una recibe foco y su descripción.
- `prefers-reduced-motion` desactiva animaciones y transiciones.
- Paleta de texto oscuro sobre fondos blancos y grises claros. El contraste no se midió con una herramienta; antes de producción conviene auditarlo.

## 8. Migración a Supabase (plan)

La capa de servicios es el límite. Para pasar a Supabase:

1. **Esquema SQL**: tablas `profiles` (ligada a `auth.users`), `products`, `variants`, `reviews`, `coupons`, `orders`, `order_lines`, `order_events`, `addresses`, `favorites`, `newsletter_subscribers`.
2. **Reemplazar los servicios** por llamadas a `supabase-js`. Las firmas públicas (`ordersApi.place`, `adminApi.saveProduct`, …) se mantienen, así que la UI no cambia.
3. **Autenticación**: `supabase.auth.signUp/signInWithPassword`. Eliminar `crypto.ts` y el hash local.
4. **Reglas de acceso (RLS)**:
   - `profiles`: el usuario lee y actualiza solo su fila; el rol no es editable por el cliente (columna protegida o rol en `app_metadata`).
   - `orders`: el cliente lee sus pedidos (`user_id = auth.uid()`); el admin lee todos. Las inserciones pasan por una **función RPC** (`place_order`) que hace el mismo trabajo que `commitOrder` en una transacción: revalida precio, stock y cupón.
   - `products`, `variants`, `coupons`: lectura pública, escritura solo con rol admin.
   - `reviews`: insertar con `user_id = auth.uid()`; índice único `(product_id, user_id)`.
5. **Stock y cupones dentro de la transacción** con `SELECT ... FOR UPDATE` o un `UPDATE ... WHERE stock >= qty`, para evitar carreras entre compradores.
6. **Pagos**: integrar un proveedor (Mercado Pago, Stripe). El flujo sería: crear preferencia desde el servidor, redirigir, y confirmar el pedido con un webhook. **La demo nunca recibe ni guarda datos de tarjeta.**

## 9. Limitaciones conocidas

- **Sin backend**: todo se guarda en el navegador de cada persona. Los pedidos no se ven desde otro dispositivo.
- **Autenticación de demostración** (sección 5.2).
- **Pagos simulados**: el checkout confirma el pedido sin cobrar. Se indica claramente en la pantalla de confirmación.
- **Imágenes de marcador**: los productos muestran un degradado con el nombre en lugar de fotografías reales. Reemplazar con las URLs de imagen del producto cuando haya material.
- **Agrupación por día en UTC**: los gráficos agrupan pedidos por día UTC. Un pedido hecho de noche en Argentina puede aparecer en el día siguiente.
- **Sin pruebas automatizadas**: el proyecto no incluye suite de tests. Recomendado para producción: tests unitarios de `lib/money.ts` y `lib/catalog.ts`, y tests de integración de `services/orders.ts`.
- **Paginación del panel**: las tablas del panel muestran todos los registros. Con cientos de pedidos conviene paginar en el servidor.
