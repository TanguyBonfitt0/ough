import { ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { Link } from '../lib/router';
import { useConsent } from '../context/ConsentContext';
import { MicroStampsRow, OughLogo } from './BrandElements';

export function Footer() {
  const { openModal } = useConsent();

  return (
    <footer className="border-t-2 border-carbon bg-[#141517] text-[#D6D3CB]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-start">
          <div>
            <OughLogo variant="light" size="md" showSubtitle />
            <p className="mt-3 max-w-md font-mono text-xs leading-relaxed text-concrete">
              EDITION 305 — 500 CARTES HUGO SUR 5 RARETÉS. SACHETS ALUMINIUM
              BRUT 120µm SCELLÉS SOUS VIDE, TIRAGES SÉCURISÉS PAR RPC SUPABASE.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 border border-white/15 bg-[#1B1D21] px-2.5 py-1 font-mono text-[10px] font-bold text-[#C8CCD0] uppercase">
              <ShieldCheck className="h-3.5 w-3.5 text-[#D6D3CB]" />
              CONFORME RGPD (UE 2016/679) • ZÉRO TRACKER PUB
            </div>
          </div>

          <div className="flex flex-col items-start gap-4 md:items-end">
            <MicroStampsRow dark />
            <nav className="flex flex-wrap gap-5 font-mono text-xs font-bold text-[#B8BCC2] uppercase">
              <Link to="/" className="hover:text-white">
                [01] Usine
              </Link>
              <Link to="/open" className="hover:text-white">
                [02] Déscellage
              </Link>
              <Link to="/collection" className="hover:text-white">
                [03] Stock
              </Link>
              <Link to="/catalog" className="hover:text-white">
                [04] Catalogue 500
              </Link>
              <Link to="/privacy" className="hover:text-white">
                [05] RGPD & Données
              </Link>
            </nav>

            {/* Bouton permanent CNIL (Article 7.3) pour modifier ou retirer son consentement en 1 clic */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={openModal}
                className="inline-flex cursor-pointer items-center gap-1.5 border border-[#6E7278]/60 bg-[#1B1D21] px-3 py-1.5 font-mono text-[10px] font-bold text-[#D6D3CB] uppercase transition-colors hover:border-white hover:text-white"
              >
                <SlidersHorizontal className="h-3 w-3" />
                Gérer mes cookies / RGPD
              </button>
              <Link
                to="/privacy"
                className="font-mono text-[10px] text-concrete uppercase underline hover:text-white"
              >
                Export JSON & Mentions légales
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-white/10 pt-5 font-mono text-[10px] text-concrete uppercase sm:flex-row sm:items-center">
          <span>OUGH-IND // EDITION 305 // 500 CARTES // 2026</span>
          <span>SÉCURISÉ PAR RLS + CSP + HSTS // CONFORMITÉ CNIL</span>
        </div>
      </div>
    </footer>
  );
}
