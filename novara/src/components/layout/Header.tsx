import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronRight, Heart, LayoutDashboard, LogOut, Menu, Package, ShoppingBag, Truck, User, UserPlus, X } from 'lucide-react';
import { SearchBox } from './SearchBox';
import { useCart, useFavorites, useSession } from '@/store/client';
import { useDb } from '@/store/db';
import { isAdmin } from '@/services/permissions';
import { authApi } from '@/services/auth';
import { useDismiss } from '@/hooks/useDismiss';
import { cn } from '@/lib/cn';

const NAV = [
  { to: '/catalogo', label: 'Tienda' },
  { to: '/catalogo?orden=novedades', label: 'Novedades' },
  { to: '/catalogo?orden=popularidad', label: 'Más vendidos' },
  { to: '/catalogo?min=0&max=100000', label: 'Hasta $100.000' },
];

const iconBtn = 'relative grid h-11 w-11 place-items-center rounded-full transition hover:bg-neutral-100';

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const cartCount = useCart((s) => s.lines.reduce((sum, l) => sum + l.qty, 0));
  const favCount = useFavorites((s) => s.ids.length);
  const userId = useSession((s) => s.userId);
  const user = useDb((s) => s.users.find((u) => u.id === userId));
  const admin = isAdmin(user);

  const menuBtn = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLDivElement>(null);
  const accountWrap = useRef<HTMLDivElement>(null);
  const closeAccount = useCallback(() => setAccountOpen(false), []);
  useDismiss(accountOpen, closeAccount, accountWrap);

  const current = location.pathname + location.search;
  const isActive = (to: string) => current === to;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Cerrar menús al navegar.
  useEffect(() => {
    setMenuOpen(false);
    setAccountOpen(false);
  }, [location.pathname, location.search]);

  // Menú móvil: bloquea el scroll del fondo, atrapa el foco, Escape cierra y se cierra si la pantalla pasa a escritorio.
  useEffect(() => {
    if (!menuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    drawer.current?.querySelector<HTMLElement>('a[href],button')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        menuBtn.current?.focus();
      }
      if (e.key !== 'Tab') return;
      const items = Array.from(drawer.current?.querySelectorAll<HTMLElement>('a[href],button:not([disabled])') ?? []);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    const mq = window.matchMedia('(min-width: 1024px)');
    const onMq = () => mq.matches && setMenuOpen(false);
    document.addEventListener('keydown', onKey);
    mq.addEventListener('change', onMq);
    return () => {
      document.removeEventListener('keydown', onKey);
      mq.removeEventListener('change', onMq);
      document.body.style.overflow = prevOverflow;
    };
  }, [menuOpen]);

  const logout = () => {
    authApi.logout();
    setAccountOpen(false);
    setMenuOpen(false);
    navigate('/');
  };

  const drawerLink = 'flex min-h-[52px] items-center justify-between gap-3 px-5 text-base font-medium transition active:bg-neutral-100';

  return (
    <>
      <header
        className={cn('sticky top-0 z-40 bg-white/90 pt-[env(safe-area-inset-top)] backdrop-blur-md transition-shadow', scrolled && 'shadow-card')}
      >
        <div className="mx-auto flex max-w-7xl items-center gap-1 px-2 py-2 sm:gap-3 sm:px-6 lg:gap-4 lg:px-6">
          <button
            ref={menuBtn}
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
            className={cn(iconBtn, 'lg:hidden')}
          >
            {menuOpen ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
          </button>

          <Link to="/" className="font-display text-xl font-extrabold tracking-tight text-violet-700 sm:text-2xl" aria-label="NOVARA, inicio">
            NOVARA
          </Link>

          <nav aria-label="Principal" className="ml-4 hidden items-center gap-6 lg:flex">
            {NAV.map((n) => (
              <Link
                key={n.label}
                to={n.to}
                aria-current={isActive(n.to) ? 'page' : undefined}
                className={cn('text-sm transition hover:text-violet-700', isActive(n.to) ? 'font-semibold text-violet-700' : 'text-ink-700')}
              >
                {n.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto hidden flex-1 items-center justify-end sm:flex md:max-w-md">
            <SearchBox className="flex-1" />
          </div>

          <div className="ml-auto flex items-center sm:ml-0">
            <Link to="/favoritos" aria-label={`Favoritos (${favCount})`} className={cn(iconBtn, 'hidden sm:grid')}>
              <Heart className="h-5 w-5" aria-hidden />
              {favCount > 0 && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-violet-600" aria-hidden />}
            </Link>

            <div ref={accountWrap} className="relative">
              {user ? (
                <button
                  type="button"
                  onClick={() => setAccountOpen((v) => !v)}
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  aria-label="Menú de cuenta"
                  className={cn(iconBtn, 'hidden lg:grid')}
                >
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-violet-600 text-xs font-semibold text-white">{user.name.charAt(0).toUpperCase()}</span>
                </button>
              ) : (
                <Link to="/ingresar" aria-label="Ingresar" className={cn(iconBtn, 'hidden sm:grid')}>
                  <User className="h-5 w-5" aria-hidden />
                </Link>
              )}
              {user && accountOpen && (
                <div role="menu" className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-neutral-200 bg-white py-2 shadow-lift animate-fade-in">
                  <p className="px-4 pb-2 text-xs text-ink-500">Hola, {user.name.split(' ')[0]}</p>
                  <Link role="menuitem" to="/cuenta" className="block px-4 py-2.5 text-sm hover:bg-neutral-50">Mi cuenta</Link>
                  <Link role="menuitem" to="/cuenta/pedidos" className="block px-4 py-2.5 text-sm hover:bg-neutral-50">Mis pedidos</Link>
                  {admin && (
                    <Link role="menuitem" to="/admin" className="flex items-center gap-2 px-4 py-2.5 text-sm text-violet-700 hover:bg-violet-50">
                      <LayoutDashboard className="h-4 w-4" aria-hidden /> Panel administrativo
                    </Link>
                  )}
                  <button role="menuitem" type="button" onClick={logout} className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-red-700 hover:bg-red-50">
                    <LogOut className="h-4 w-4" aria-hidden /> Cerrar sesión
                  </button>
                </div>
              )}
            </div>

            <Link to="/carrito" aria-label={`Carrito, ${cartCount} productos`} className={iconBtn}>
              <ShoppingBag className="h-5 w-5" aria-hidden />
              {cartCount > 0 && (
                <span key={cartCount} className="absolute right-0.5 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-violet-600 px-1 text-[10px] font-bold text-white animate-pop">
                  {cartCount}
                </span>
              )}
            </Link>
          </div>
        </div>

        <div className="px-4 pb-3 sm:hidden">
          <SearchBox />
        </div>
      </header>

      {/* Menú lateral móvil */}
      <div
        className={cn('fixed inset-0 z-[60] bg-ink-900/50 transition-opacity duration-300 lg:hidden', menuOpen ? 'opacity-100' : 'pointer-events-none opacity-0')}
        onClick={() => setMenuOpen(false)}
        aria-hidden
      />
      <div
        id="mobile-nav"
        ref={drawer}
        role="dialog"
        aria-modal="true"
        aria-label="Menú de navegación"
        aria-hidden={!menuOpen}
        style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}
        className={cn(
          'fixed inset-y-0 left-0 z-[70] flex w-[88%] max-w-sm flex-col bg-white shadow-lift transition-all duration-300 lg:hidden',
          menuOpen ? 'visible translate-x-0' : 'invisible -translate-x-full',
        )}
      >
        <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-3">
          <span className="font-display text-xl font-extrabold text-violet-700">NOVARA</span>
          <button type="button" aria-label="Cerrar menú" onClick={() => { setMenuOpen(false); menuBtn.current?.focus(); }} className={iconBtn}>
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        {user && (
          <div className="flex items-center gap-3 bg-violet-50 px-5 py-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-violet-600 font-semibold text-white" aria-hidden>{user.name.charAt(0).toUpperCase()}</span>
            <div className="min-w-0">
              <p className="truncate font-medium">{user.name}</p>
              <p className="truncate text-xs text-ink-500">{user.email}</p>
            </div>
          </div>
        )}

        <nav aria-label="Móvil" className="flex-1 overflow-y-auto py-2">
          {NAV.map((n) => (
            <Link key={n.label} to={n.to} aria-current={isActive(n.to) ? 'page' : undefined} className={cn(drawerLink, 'font-display text-lg', isActive(n.to) && 'bg-violet-50 text-violet-700')}>
              {n.label} <ChevronRight className="h-4 w-4 text-ink-400" aria-hidden />
            </Link>
          ))}
          <div className="my-2 border-t border-neutral-100" role="presentation" />
          <Link to="/favoritos" className={drawerLink}>
            <span className="flex items-center gap-3"><Heart className="h-5 w-5 text-ink-500" aria-hidden /> Favoritos</span>
            {favCount > 0 && <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-800">{favCount}</span>}
          </Link>
          <Link to="/carrito" className={drawerLink}>
            <span className="flex items-center gap-3"><ShoppingBag className="h-5 w-5 text-ink-500" aria-hidden /> Carrito</span>
            {cartCount > 0 && <span className="rounded-full bg-violet-600 px-2 py-0.5 text-xs font-semibold text-white">{cartCount}</span>}
          </Link>
          <Link to="/seguimiento" className={drawerLink}>
            <span className="flex items-center gap-3"><Truck className="h-5 w-5 text-ink-500" aria-hidden /> Seguir mi pedido</span>
          </Link>
          {user && (
            <>
              <div className="my-2 border-t border-neutral-100" role="presentation" />
              <Link to="/cuenta" className={drawerLink}><span className="flex items-center gap-3"><User className="h-5 w-5 text-ink-500" aria-hidden /> Mi cuenta</span></Link>
              <Link to="/cuenta/pedidos" className={drawerLink}><span className="flex items-center gap-3"><Package className="h-5 w-5 text-ink-500" aria-hidden /> Mis pedidos</span></Link>
              {admin && (
                <Link to="/admin" className={cn(drawerLink, 'text-violet-700')}><span className="flex items-center gap-3"><LayoutDashboard className="h-5 w-5" aria-hidden /> Panel administrativo</span></Link>
              )}
            </>
          )}
        </nav>

        <div className="border-t border-neutral-100 p-4">
          {user ? (
            <button type="button" onClick={logout} className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-red-200 font-medium text-red-700 active:bg-red-50">
              <LogOut className="h-4 w-4" aria-hidden /> Cerrar sesión
            </button>
          ) : (
            <div className="flex flex-col gap-2">
              <Link to="/ingresar" className="grid min-h-[48px] place-items-center rounded-full bg-violet-600 font-medium text-white active:bg-violet-700">Ingresar</Link>
              <Link to="/registro" className="flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-neutral-300 font-medium">
                <UserPlus className="h-4 w-4" aria-hidden /> Crear cuenta
              </Link>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
