import { useState } from 'react';
import {
  BookOpen,
  Factory,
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
  code: string;
  label: string;
  to: AppRoute;
  icon: typeof Factory;
}

const NAV_ITEMS: readonly NavItem[] = [
  { code: '01', label: 'Usine / Lot 01', to: '/', icon: Factory },
  { code: '02', label: 'Désceller un sachet', to: '/open', icon: PackageOpen },
  { code: '03', label: 'Stock personnel', to: '/collection', icon: Layers },
  { code: '04', label: 'Registre / Index', to: '/catalog', icon: BookOpen },
] as const;

export function Navbar() {
  const { path } = useRouter();
  const { user, loading, openAuthModal, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const userHandle = user?.email
    ? user.email.split('@')[0].slice(0, 14).toUpperCase()
    : 'OPÉRATEUR';

  return (
    <header className="sticky top-0 z-40 border-b-2 border-carbon bg-[#CFCBC2]">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
        {/* Plaque Logo OUGH */}
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="shrink-0"
        >
          <OughLogo variant="dark" size="sm" />
        </Link>

        {/* Rail de navigation industriel Desktop */}
        <nav className="hidden items-stretch border-2 border-carbon bg-[#D6D3CB] md:flex">
          {NAV_ITEMS.map((item, idx) => {
            const Icon = item.icon;
            const isActive = path === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`inline-flex items-center gap-2 px-3.5 py-2 font-mono text-xs font-bold uppercase transition-colors ${
                  idx > 0 ? 'border-l-2 border-carbon' : ''
                } ${
                  isActive
                    ? 'bg-carbon text-[#D6D3CB]'
                    : 'text-carbon hover:bg-[#C2BFB6]'
                }`}
              >
                <span className="text-[10px] text-concrete">{item.code}</span>
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Zone droite : Voyant ligne de production + Opérateur */}
        <div className="hidden items-center gap-2.5 lg:flex">
          <Link
            to="/open"
            className="inline-flex items-center gap-2 border-2 border-carbon bg-[#1A1C20] px-3 py-1.5 font-mono text-[11px] font-bold text-[#D6D3CB] uppercase transition-colors hover:bg-carbon"
          >
            <span className="h-2 w-2 bg-signal" />
            <span>LIGNE 01 : BRUT</span>
          </Link>

          {loading ? (
            <div className="h-9 w-28 animate-pulse border-2 border-carbon bg-concrete/25" />
          ) : user ? (
            <div className="flex items-center">
              <Link
                to="/collection"
                title={user.email ?? 'Opérateur'}
                className="alu-brushed inline-flex items-center gap-1.5 border-2 border-carbon px-3 py-1.5 font-mono text-xs font-bold text-carbon uppercase"
              >
                <UserCheck className="h-3.5 w-3.5" />
                <span className="max-w-28 truncate">{userHandle}</span>
              </Link>
              <button
                type="button"
                onClick={() => void signOut()}
                title="Fermer la session"
                aria-label="Fermer la session"
                className="inline-flex cursor-pointer items-center justify-center border-y-2 border-r-2 border-carbon bg-[#D6D3CB] p-1.5 text-carbon transition-colors hover:bg-signal hover:text-white"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal()}
              className="alu-brushed inline-flex cursor-pointer items-center gap-1.5 border-2 border-carbon px-3.5 py-1.5 font-mono text-xs font-bold text-carbon uppercase shadow-brutal-sm transition-transform hover:-translate-y-0.5"
            >
              <UserRound className="h-3.5 w-3.5" />
              Identification
            </button>
          )}
        </div>

        {/* Contrôles compacts Mobile / Tablette */}
        <div className="flex items-center gap-2 lg:hidden">
          <Link
            to="/open"
            className="inline-flex items-center gap-1.5 border-2 border-carbon bg-carbon px-2 py-1 font-mono text-[10px] font-bold text-[#D6D3CB]"
          >
            <span className="h-2 w-2 bg-signal" />
            <span>LOT 01</span>
          </Link>

          {!loading && !user && (
            <button
              type="button"
              onClick={() => openAuthModal()}
              className="alu-brushed hidden cursor-pointer items-center gap-1 border-2 border-carbon px-2.5 py-1 font-mono text-xs font-bold text-carbon uppercase sm:inline-flex"
            >
              Accès
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Ouvrir le panneau"
            className="inline-flex cursor-pointer items-center justify-center border-2 border-carbon bg-[#D6D3CB] p-1.5 text-carbon md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Menu Mobile industriel */}
      {mobileOpen && (
        <div className="border-t-2 border-carbon bg-[#CFCBC2] px-4 py-4 md:hidden">
          <div className="flex flex-col border-2 border-carbon bg-[#D6D3CB]">
            {NAV_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              const isActive = path === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 font-mono text-xs font-bold uppercase ${
                    idx > 0 ? 'border-t-2 border-carbon' : ''
                  } ${
                    isActive
                      ? 'bg-carbon text-[#D6D3CB]'
                      : 'text-carbon'
                  }`}
                >
                  <span className="text-[10px] text-concrete">{item.code}</span>
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>

          <div className="mt-3 pt-2">
            {user ? (
              <div className="flex items-center justify-between gap-2">
                <div className="truncate font-mono text-xs font-bold text-carbon">
                  ID : {user.email}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void signOut();
                    setMobileOpen(false);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 border-2 border-carbon bg-signal px-3 py-1.5 font-mono text-xs font-bold text-white uppercase"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Déconnexion
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  openAuthModal();
                }}
                className="alu-brushed flex w-full cursor-pointer items-center justify-center gap-2 border-2 border-carbon py-2.5 font-mono text-xs font-bold text-carbon uppercase shadow-brutal-sm"
              >
                <UserRound className="h-4 w-4" />
                Identification Opérateur
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
