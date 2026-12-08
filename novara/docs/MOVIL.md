# Mejoras móviles (navegación y usabilidad táctil)

- `components/layout/Header.tsx`: menú lateral accesible en móvil/tablet (foco atrapado, Escape, clic fuera, scroll del fondo bloqueado, cierre al navegar o al pasar a escritorio) con tienda, favoritos, carrito, seguimiento, cuenta, pedidos, admin e ingreso/registro. Botones de 44 px, estado activo, safe-area de iPhone, menú de cuenta que se cierra al tocar fuera.
- `hooks/useDismiss.ts`: cierre por clic fuera + Escape reutilizable.
- `components/product/MobileBuyBar.tsx`: barra de compra fija que aparece al salir de vista el botón "Agregar al carrito".
- Botones, paginación, checkboxes, chips y filtros con áreas táctiles ≥ 44 px en móvil.
- `index.css`: campos a 16 px en móvil (evita el zoom de iOS), `touch-action: manipulation`.
- Modal con `100dvh` y safe-area; `index.html` con `viewport-fit=cover`; panel admin con acciones que envuelven línea.
