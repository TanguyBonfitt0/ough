import { useState } from 'react';
import {
  Layers,
  LogOut,
  Menu,
  PackageOpen,
  UserCheck,
  UserRound,
  X,
} from 'lucide-react';
import { Link, useRouter, type AppRoute } from '../lib/router';
import { useAuth } from '../context/AuthContext';
import { OughLogo } from './BrandElements';

interface NavItem {
  label: string;
  to: AppRoute;
  icon: typeof PackageOpen;
}

const NAV_ITEMS: readonly NavItem[] = [
  { label: 'Ouvrir', to: '/', icon: PackageOpen },
  { label: 'Collection', to: '/collection', icon: Layers },
] as const;

export function Navbar() {
  const { path } = useRouter();
  const { user, loading, openAuthModal, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const userHandle = user?.email
    ? user.email.split('@')[0].slice(0, 14).toUpperCase()
    : 'OPÉRATEUR';

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0A0B0E]/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        {/* Plaque Logo OUGH */}
        <Link to="/" onClick={() => setMobileOpen(false)} className="shrink-0">
          <OughLogo variant="light" size="sm" />
        </Link>

        {/* Navigation minimale Desktop */}
        <nav className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              path === item.to || (item.to === '/' && path === '/open');
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`inline-flex items-center gap-2 border px-4 py-2 font-mono text-xs font-bold tracking-wider uppercase transition-colors ${
                  isActive
                    ? 'border-white/25 bg-[#EAE6DC] text-[#0B0C0E]'
                    : 'border-transparent text-[#9EA4B0] hover:border-white/15 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Accès compte */}
        <div className="hidden items-center gap-2 md:flex">
          {loading ? (
            <div className="h-9 w-28 animate-pulse border border-white/10 bg-white/5" />
          ) : user ? (
            <div className="flex items-center">
              <Link
                to="/collection"
                title={user.email ?? 'Compte'}
                className="alu-brushed inline-flex items-center gap-1.5 border border-black px-3 py-1.5 font-mono text-xs font-bold text-[#0B0C0E] uppercase"
              >
                <UserCheck className="h-3.5 w-3.5" />
                <span className="max-w-28 truncate">{userHandle}</span>
              </Link>
              <button
                type="button"
                onClick={() => void signOut()}
                title="Déconnexion"
                aria-label="Déconnexion"
                className="inline-flex cursor-pointer items-center justify-center border border-l-0 border-white/15 bg-[#14171D] p-1.5 text-[#EAE6DC] transition-colors hover:bg-[#FF4D00] hover:text-white"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal()}
              className="alu-brushed inline-flex cursor-pointer items-center gap-1.5 border border-black px-4 py-2 font-mono text-xs font-bold text-[#0B0C0E] uppercase shadow-brutal-sm transition-transform hover:-translate-y-0.5"
            >
              <UserRound className="h-3.5 w-3.5" />
              Connexion
            </button>
          )}
        </div>

        {/* Contrôles Mobile */}
        <div className="flex items-center gap-2 md:hidden">
          {!loading && !user && (
            <button
              type="button"
              onClick={() => openAuthModal()}
              className="alu-brushed inline-flex cursor-pointer items-center gap-1 border border-black px-3 py-1.5 font-mono text-[11px] font-bold text-[#0B0C0E] uppercase"
            >
              Connexion
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Menu"
            className="inline-flex cursor-pointer items-center justify-center border border-white/15 bg-[#14171D] p-1.5 text-[#EAE6DC]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Menu Mobile */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#0C0D10] px-4 py-4 md:hidden">
          <div className="flex flex-col border border-white/15 bg-[#12141A]">
            {NAV_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              const isActive =
                path === item.to || (item.to === '/' && path === '/open');
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 px-3.5 py-3 font-mono text-xs font-bold uppercase ${
                    idx > 0 ? 'border-t border-white/10' : ''
                  } ${
                    isActive
                      ? 'bg-[#EAE6DC] text-[#0B0C0E]'
                      : 'text-[#EAE6DC]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>

          {user && (
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
              <div className="truncate font-mono text-xs text-concrete">
                {user.email}
              </div>
              <button
                type="button"
                onClick={() => {
                  void signOut();
                  setMobileOpen(false);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 border border-black bg-[#FF4D00] px-3 py-1.5 font-mono text-xs font-bold text-white uppercase"
              >
                <LogOut className="h-3.5 w-3.5" />
                Quitter
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
