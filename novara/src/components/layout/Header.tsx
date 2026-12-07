import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Heart, LayoutDashboard, LogOut, Menu, ShoppingBag, User, X } from 'lucide-react';
import { SearchBox } from './SearchBox';
import { useCart, useFavorites, useSession } from '@/store/client';
import { useDb } from '@/store/db';
import { isAdmin } from '@/services/permissions';
import { authApi } from '@/services/auth';
import { cn } from '@/lib/cn';

const NAV = [
  { to: '/catalogo', label: 'Tienda' },
  { to: '/catalogo?orden=novedades', label: 'Novedades' },
  { to: '/catalogo?orden=popularidad', label: 'Más vendidos' },
  { to: '/catalogo?min=0&max=100000', label: 'Hasta $100.000' },
];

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

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setAccountOpen(false);
  }, [location.pathname, location.search]);

  const logout = () => {
    authApi.logout();
    setAccountOpen(false);
    navigate('/');
  };

  return (
    <header className={cn('sticky top-0 z-40 bg-white/90 backdrop-blur-md transition-shadow', scrolled && 'shadow-card')}>
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6">
        <button type="button" onClick={() => setMenuOpen((v) => !v)} aria-expanded={menuOpen} aria-controls="mobile-nav" aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'} className="rounded-full p-2.5 hover:bg-neutral-100 lg:hidden">
          {menuOpen ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
        </button>

        <Link to="/" className="font-display text-2xl font-extrabold tracking-tight text-violet-700" aria-label="NOVARA, inicio">
          NOVARA
        </Link>

        <nav aria-label="Principal" className="hidden items-center gap-6 lg:flex">
          {NAV.map((n) => (
            <NavLink key={n.label} to={n.to} className="text-sm text-ink-700 transition hover:text-violet-700">
              {n.label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex flex-1 items-center justify-end gap-2 md:max-w-md md:flex-none md:flex-1">
          <SearchBox className="hidden flex-1 sm:block" />
        </div>

        <div className="flex items-center gap-1">
          <Link to="/favoritos" aria-label={`Favoritos (${favCount})`} className="relative rounded-full p-2.5 hover:bg-neutral-100">
            <Heart className="h-5 w-5" aria-hidden />
            {favCount > 0 && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-violet-600" aria-hidden />}
          </Link>

          <div className="relative">
            {user ? (
              <button type="button" onClick={() => setAccountOpen((v) => !v)} aria-expanded={accountOpen} aria-haspopup="menu" aria-label="Menú de cuenta" className="flex items-center gap-2 rounded-full p-2 hover:bg-neutral-100">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-violet-600 text-xs font-semibold text-white">{user.name.charAt(0).toUpperCase()}</span>
              </button>
            ) : (
              <Link to="/ingresar" aria-label="Ingresar" className="rounded-full p-2.5 hover:bg-neutral-100">
                <User className="h-5 w-5" aria-hidden />
              </Link>
            )}
            {user && accountOpen && (
              <div role="menu" className="absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl border border-neutral-200 bg-white py-2 shadow-lift animate-fade-in">
                <p className="px-4 pb-2 text-xs text-ink-500">Hola, {user.name.split(' ')[0]}</p>
                <Link role="menuitem" to="/cuenta" className="block px-4 py-2 text-sm hover:bg-neutral-50">Mi cuenta</Link>
                <Link role="menuitem" to="/cuenta/pedidos" className="block px-4 py-2 text-sm hover:bg-neutral-50">Mis pedidos</Link>
                {admin && (
                  <Link role="menuitem" to="/admin" className="flex items-center gap-2 px-4 py-2 text-sm text-violet-700 hover:bg-violet-50">
                    <LayoutDashboard className="h-4 w-4" aria-hidden /> Panel administrativo
                  </Link>
                )}
                <button role="menuitem" type="button" onClick={logout} className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-red-700 hover:bg-red-50">
                  <LogOut className="h-4 w-4" aria-hidden /> Cerrar sesión
                </button>
              </div>
            )}
          </div>

          <Link to="/carrito" aria-label={`Carrito, ${cartCount} productos`} className="relative rounded-full p-2.5 hover:bg-neutral-100">
            <ShoppingBag className="h-5 w-5" aria-hidden />
            {cartCount > 0 && (
              <span key={cartCount} className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-violet-600 px-1 text-[10px] font-bold text-white animate-pop">
                {cartCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      <div className="px-4 pb-3 sm:hidden">
        <SearchBox />
      </div>

      <div
        id="mobile-nav"
        className={cn(
          'overflow-hidden border-t border-neutral-100 bg-white transition-all duration-300 lg:hidden',
          menuOpen ? 'max-h-[80dvh] overflow-y-auto' : 'invisible max-h-0 border-0',
        )}
      >
        <nav aria-label="Móvil" className="flex flex-col px-4 py-3">
          {NAV.map((n) => (
            <Link key={n.label} to={n.to} className="rounded-xl px-2 py-3 font-display text-lg font-semibold hover:bg-neutral-50">
              {n.label}
            </Link>
          ))}
          <div className="mt-2 grid grid-cols-2 gap-2 border-t border-neutral-100 pt-3">
            <Link to="/favoritos" className="rounded-xl bg-neutral-50 px-3 py-3 text-center text-sm font-medium text-ink-700">
              Favoritos ({favCount})
            </Link>
            {user ? (
              <Link to="/cuenta" className="rounded-xl bg-neutral-50 px-3 py-3 text-center text-sm font-medium text-ink-700">
                Mi cuenta
              </Link>
            ) : (
              <Link to="/ingresar" className="rounded-xl bg-violet-600 px-3 py-3 text-center text-sm font-medium text-white">
                Ingresar
              </Link>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
