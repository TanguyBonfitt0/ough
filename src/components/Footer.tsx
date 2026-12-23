import { SlidersHorizontal } from 'lucide-react';
import { Link } from '../lib/router';
import { useConsent } from '../context/ConsentContext';

export function Footer() {
  const { openModal } = useConsent();

  return (
    <footer className="border-t border-white/10 bg-[#08090B] text-concrete">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-6 font-mono text-[10px] uppercase sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <span className="font-bold tracking-widest text-[#EAE6DC]">
            OUGH // LOT 01
          </span>
          <span className="text-white/20">|</span>
          <span>HANGAR 04</span>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <Link to="/" className="transition-colors hover:text-white">
            Ouvrir
          </Link>
          <Link to="/collection" className="transition-colors hover:text-white">
            Collection
          </Link>
          <Link to="/privacy" className="transition-colors hover:text-white">
            RGPD &amp; Mentions
          </Link>
          <button
            type="button"
            onClick={openModal}
            className="inline-flex cursor-pointer items-center gap-1.5 border border-white/15 bg-[#121419] px-2.5 py-1 font-bold text-[#EAE6DC] transition-colors hover:border-white/40 hover:text-white"
          >
            <SlidersHorizontal className="h-3 w-3" />
            Cookies
          </button>
        </div>
      </div>
    </footer>
  );
}
