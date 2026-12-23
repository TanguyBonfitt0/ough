import { memo, useState, type MouseEvent } from 'react';
import { Check, Lock, Shield, Sparkles, Swords } from 'lucide-react';
import { sanitizeImageUrl } from '../lib/security';
import {
  FACTORY_STAGE_META,
  formatCardSerial,
  normalizeRarity,
  type Category,
  type Rarity,
} from '../types/card';

export type { Category, Rarity };

export interface CardProps {
  name: string;
  category: Category;
  rarity: Rarity;
  imageUrl: string;
  atk: number;
  def: number;
  serial?: string;
  serialPrefix?: string;
  maxSupply?: number | null;
  tag?: string;
  mintNumber?: number;
  ownedCount?: number;
  locked?: boolean;
  interactiveTilt?: boolean;
  className?: string;
  onClick?: () => void;
}

function getMonogram(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'HG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * HugoCard — Système d'évolution Usine / Chaîne de production en 5 étapes.
 * Toutes les cartes partagent EXACTEMENT la même grille structurelle (en-tête nom,
 * fenêtre d'illustration, sous-barre technique, pied ATK/DEF), mais évoluent
 * physiquement de la planche kraft brute non découpée (COMMUN) jusqu'au boîtier
 * scellé Master 1/1 (MYTHIQUE).
 */
export const HugoCard = memo(function HugoCard({
  name,
  category,
  rarity,
  imageUrl,
  atk,
  def,
  serial,
  serialPrefix,
  maxSupply,
  tag,
  mintNumber,
  ownedCount,
  locked = false,
  interactiveTilt = false,
  className = '',
  onClick,
}: CardProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [pointer, setPointer] = useState<{
    rx: number;
    ry: number;
    gx: number;
    gy: number;
    active: boolean;
  }>({
    rx: 0,
    ry: 0,
    gx: 50,
    gy: 50,
    active: false,
  });

  const tier = normalizeRarity(rarity);
  const stageMeta = FACTORY_STAGE_META[tier];

  // Seules les étapes avancées (04 Légendaire, 05 Mythique, ou inspection 3D) inclinent la carte en 3D
  const enable3DTilt =
    !locked &&
    (tier === 'LEGENDAIRE' ||
      tier === 'MYTHIQUE' ||
      (interactiveTilt && tier === 'EPIQUE'));

  const displaySerial = locked
    ? maxSupply === 1
      ? '#?/1'
      : maxSupply
        ? `#???/${maxSupply}`
        : serialPrefix ?? '#???'
    : formatCardSerial({
        mintNumber,
        serialPrefix,
        maxSupply,
        fallbackSerial: serial,
      });

  const safeImageUrl = sanitizeImageUrl(imageUrl);
  const monogram = getMonogram(name);
  const showFallback = !safeImageUrl || failedUrl === safeImageUrl;

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (!enable3DTilt) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const relX = (event.clientX - rect.left) / rect.width;
    const relY = (event.clientY - rect.top) / rect.height;

    const maxDeg = interactiveTilt ? 20 : 12;
    setPointer({
      rx: (0.5 - relY) * maxDeg,
      ry: (relX - 0.5) * maxDeg,
      gx: Math.round(relX * 100),
      gy: Math.round(relY * 100),
      active: true,
    });
  };

  const handleMouseLeave = () => {
    if (!enable3DTilt) return;
    setPointer({
      rx: 0,
      ry: 0,
      gx: 50,
      gy: 50,
      active: false,
    });
  };

  // =========================================================
  // STYLES ÉVOLUTIFS PAR ÉTAPE (SUR LA MÊME STRUCTURE HTML)
  // =========================================================

  // Conteneur extérieur (planche brute -> carte découpée -> acier -> carbone holo -> slab musée 1/1)
  const outerShellClass = (() => {
    if (tier === 'COMMUN') {
      return 'stage1-kraft rounded-none border border-[#5C4F3D]/65 p-3 text-[#1F1B16] shadow-[2px_2px_0px_0px_rgba(31,27,22,0.35)] hover:-translate-y-1';
    }
    if (tier === 'RARE') {
      return 'stage2-offset-paper rounded-[2px] border-2 border-[#111215] p-2.5 text-[#111215] shadow-[4px_4px_0px_0px_#111215] hover:-translate-y-1 hover:shadow-[6px_6px_0px_0px_#111215]';
    }
    if (tier === 'EPIQUE') {
      return 'stage3-anodized-steel rounded-[4px] border-2 border-[#9EA4B0] p-2.5 text-[#ECEFF4] shadow-[4px_4px_0px_0px_#0B0C0F] hover:-translate-y-1.5 hover:border-[#D8DEE9] hover:shadow-[0_14px_28px_rgba(0,0,0,0.55)]';
    }
    if (tier === 'LEGENDAIRE') {
      return 'stage4-carbon-weave rounded-[6px] border-2 border-[#C6FF00] p-2.5 text-[#F5F7FA] shadow-[0_0_20px_rgba(198,255,0,0.22),4px_4px_0px_0px_#08090B] hover:shadow-[0_0_32px_rgba(198,255,0,0.45),6px_6px_0px_0px_#08090B]';
    }
    // MYTHIQUE : Boîtier Slab scellé avec liseré iridescent animé + aura permanente
    return 'stage5-mythic-rim rounded-[10px] p-[3px] text-white shadow-[0_0_34px_rgba(198,255,0,0.35),0_14px_34px_rgba(0,0,0,0.7)]';
  })();

  // Cadre intérieur commun aux 5 étapes
  const innerFrameClass = (() => {
    if (tier === 'COMMUN') {
      // Bordure en pointillés façon planche pas encore passée au massicot
      return 'relative flex h-full flex-col border border-dashed border-[#2B251E]/75 p-2';
    }
    if (tier === 'RARE') {
      return 'relative flex h-full flex-col border border-[#111215]/25 p-2';
    }
    if (tier === 'EPIQUE') {
      return 'relative flex h-full flex-col border border-white/15 bg-[#14161B]/60 p-2';
    }
    if (tier === 'LEGENDAIRE') {
      return 'relative flex h-full flex-col border border-[#C6FF00]/35 bg-[#0B0C0F]/80 p-2';
    }
    return 'stage5-obsidian-slab relative flex h-full flex-col rounded-[8px] border border-white/30 p-2.5';
  })();

  const headerBorderClass =
    tier === 'COMMUN'
      ? 'border-b border-dashed border-[#2B251E]/70 text-[#1A1612]'
      : tier === 'RARE'
        ? 'border-b-2 border-[#111215] text-[#111215]'
        : tier === 'EPIQUE'
          ? 'border-b border-[#88909E]/50 text-[#F1F5F9]'
          : tier === 'LEGENDAIRE'
            ? 'border-b border-[#C6FF00]/55 text-white'
            : 'border-b border-[#FDE047]/60 text-white';

  const artWindowBorderClass =
    tier === 'COMMUN'
      ? 'border border-[#2B251E]/80 bg-[#B8A890]'
      : tier === 'RARE'
        ? 'border-2 border-[#111215] bg-[#18191D]'
        : tier === 'EPIQUE'
          ? 'border border-[#A3AAB8]/70 bg-[#0F1115]'
          : tier === 'LEGENDAIRE'
            ? 'border border-[#C6FF00]/80 bg-[#08090C]'
            : 'border border-white/50 bg-[#06070A] shadow-[inset_0_0_24px_rgba(198,255,0,0.2)]';

  const rarityBadgeClass = (() => {
    if (tier === 'COMMUN') {
      // Tampon encre noire brut un peu imparfait
      return '-rotate-1 border border-[#1A1612] bg-[#D6C7B2]/95 px-1.5 py-0.5 text-[#1A1612]';
    }
    if (tier === 'RARE') {
      return 'border border-[#111215] bg-[#FF4500] px-1.5 py-0.5 text-white shadow-[1px_1px_0px_#111215]';
    }
    if (tier === 'EPIQUE') {
      return 'border border-[#C4B5FD]/80 bg-gradient-to-r from-[#312E81] via-[#5B21B6] to-[#3B3F4C] px-1.5 py-0.5 text-white';
    }
    if (tier === 'LEGENDAIRE') {
      return 'border border-[#111215] bg-[#C6FF00] px-1.5 py-0.5 text-[#111215] shadow-[0_0_10px_rgba(198,255,0,0.6)]';
    }
    return 'border border-white bg-gradient-to-r from-[#FDE047] via-[#C6FF00] to-[#38BDF8] px-2 py-0.5 text-[#0B0C0F] font-extrabold shadow-[0_0_12px_rgba(253,224,71,0.75)]';
  })();

  const rarityBadgeText =
    tier === 'COMMUN'
      ? 'BRUT // LOT C'
      : tier === 'RARE'
        ? 'RARE // OFFSET'
        : tier === 'EPIQUE'
          ? 'ÉPIQUE'
          : tier === 'LEGENDAIRE'
            ? 'LÉGENDAIRE'
            : 'MYTHIQUE 1/1';

  const categoryBadgeClass =
    tier === 'COMMUN'
      ? 'border border-dashed border-[#1F1B16] bg-[#DFD2BE]/90 text-[#1F1B16]'
      : tier === 'RARE'
        ? 'border border-[#111215] bg-[#F5F3EC] text-[#111215]'
        : tier === 'EPIQUE'
          ? 'border border-[#9EA4B0]/60 bg-[#181A1F]/90 text-[#E2E8F0]'
          : tier === 'LEGENDAIRE'
            ? 'border border-[#C6FF00]/60 bg-black/85 text-[#C6FF00]'
            : 'border border-white/50 bg-black/80 text-white backdrop-blur-xs';

  const footerBarClass =
    tier === 'COMMUN'
      ? 'border border-[#2B251E] bg-[#241F19] text-[#DFD2BE]'
      : tier === 'RARE'
        ? 'border-2 border-[#111215] bg-[#111215] text-[#F5F3EC]'
        : tier === 'EPIQUE'
          ? 'border border-[#8E95A3]/60 bg-gradient-to-r from-[#111317] via-[#1E222B] to-[#111317] text-white'
          : tier === 'LEGENDAIRE'
            ? 'border border-[#C6FF00]/70 bg-[#08090B] text-white shadow-[inset_0_0_12px_rgba(198,255,0,0.14)]'
            : 'border border-[#FDE047]/65 bg-gradient-to-r from-[#090A0E] via-[#171A22] to-[#090A0E] text-white shadow-[inset_0_0_14px_rgba(253,224,71,0.18)]';

  const imageFilterClass = locked
    ? 'brightness-50 contrast-125 grayscale'
    : tier === 'COMMUN'
      ? 'contrast-125 brightness-95 saturate-[0.55] sepia-[0.18]'
      : tier === 'RARE'
        ? 'contrast-105 saturate-105 group-hover:scale-[1.03]'
        : tier === 'EPIQUE'
          ? 'contrast-110 saturate-105 group-hover:scale-105'
          : tier === 'LEGENDAIRE'
            ? 'contrast-110 saturate-115 group-hover:scale-105'
            : 'contrast-110 saturate-120 group-hover:scale-110 group-hover:-translate-y-1';

  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={
        enable3DTilt
          ? {
              transform: `perspective(1050px) rotateX(${pointer.rx}deg) rotateY(${pointer.ry}deg) ${
                pointer.active && !interactiveTilt ? 'translateY(-5px)' : ''
              }`,
              transition: pointer.active
                ? 'transform 65ms ease-out'
                : 'transform 340ms ease-out',
            }
          : undefined
      }
      className={`group relative w-[264px] select-none transition-all duration-200 ${outerShellClass} ${
        locked ? 'opacity-75' : ''
      } ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      {/* Badge compteur de doublons éventuel */}
      {typeof ownedCount === 'number' && ownedCount > 1 && (
        <div className="absolute -top-2 -right-2 z-40 border-2 border-[#111215] bg-[#F5F3EC] px-2 py-0.5 font-mono text-[10px] font-bold text-[#111215] shadow-[2px_2px_0px_#111215]">
          ×{ownedCount}
        </div>
      )}

      {/* =========================================================
          DÉTAILS PÉRIPHÉRIQUES PROPRES À L'ÉTAPE 01 (COMMUN : TRAITS DE COUPE)
         ========================================================= */}
      {tier === 'COMMUN' && (
        <>
          {/* Traits de coupe (crop marks) aux 4 coins */}
          <span className="pointer-events-none absolute top-1 left-1 h-2.5 w-2.5 border-t border-l border-[#1F1B16]" />
          <span className="pointer-events-none absolute top-1 right-1 h-2.5 w-2.5 border-t border-r border-[#1F1B16]" />
          <span className="pointer-events-none absolute bottom-1 left-1 h-2.5 w-2.5 border-b border-l border-[#1F1B16]" />
          <span className="pointer-events-none absolute right-1 bottom-1 h-2.5 w-2.5 border-r border-b border-[#1F1B16]" />
          {/* Repères de centrage (+) haut/bas */}
          <span className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 font-mono text-[8px] leading-none font-bold text-[#1F1B16]/70">
            +
          </span>
          <span className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 font-mono text-[8px] leading-none font-bold text-[#1F1B16]/70">
            +
          </span>
        </>
      )}

      {/* =========================================================
          DÉTAIL PÉRIPHÉRIQUE ÉTAPE 02 (RARE : BARRE DE CALIBRATION CMJN)
         ========================================================= */}
      {tier === 'RARE' && (
        <div
          title="Mire de calibration Offset CMJN"
          className="pointer-events-none absolute top-1/2 left-0.5 flex -translate-y-1/2 flex-col border border-[#111215]/40"
        >
          <span className="h-2.5 w-1 bg-[#00AEEF]" />
          <span className="h-2.5 w-1 bg-[#EC008C]" />
          <span className="h-2.5 w-1 bg-[#FFF200]" />
          <span className="h-2.5 w-1 bg-[#111215]" />
        </div>
      )}

      {/* =========================================================
          CADRE INTÉRIEUR UNIFIÉ (MÊME GRILLE POUR LES 5 RARETÉS)
         ========================================================= */}
      <div className={innerFrameClass}>
        {/* ÉTAPE 03 (EPIQUE) : 4 vis/rivets métalliques discrets usinés aux coins */}
        {tier === 'EPIQUE' && (
          <>
            <span className="pointer-events-none absolute top-1 left-1 h-1.5 w-1.5 rounded-full border border-[#0B0C0F] bg-gradient-to-br from-[#E2E8F0] to-[#64748B]" />
            <span className="pointer-events-none absolute top-1 right-1 h-1.5 w-1.5 rounded-full border border-[#0B0C0F] bg-gradient-to-br from-[#E2E8F0] to-[#64748B]" />
            <span className="pointer-events-none absolute bottom-1 left-1 h-1.5 w-1.5 rounded-full border border-[#0B0C0F] bg-gradient-to-br from-[#E2E8F0] to-[#64748B]" />
            <span className="pointer-events-none absolute right-1 bottom-1 h-1.5 w-1.5 rounded-full border border-[#0B0C0F] bg-gradient-to-br from-[#E2E8F0] to-[#64748B]" />
          </>
        )}

        {/* ÉTAPE 05 (MYTHIQUE) : Étiquette supérieure de boîtier Slab scellé (PSA/Museum Grade) */}
        {tier === 'MYTHIQUE' && (
          <div className="mb-2 flex items-center justify-between rounded-[4px] border border-white/35 bg-gradient-to-r from-[#12141C] via-[#1E2230] to-[#12141C] px-2 py-1 shadow-inner">
            <span className="inline-flex items-center gap-1 font-mono text-[8px] font-bold tracking-widest text-[#C6FF00] uppercase">
              <Sparkles className="h-2.5 w-2.5 text-[#FDE047]" />
              MASTER 1/1 // ARCHETYPE
            </span>
            <span className="rounded-[2px] bg-[#FDE047] px-1 py-0.2 font-mono text-[8px] font-extrabold text-[#0B0C0F]">
              GEM 10
            </span>
          </div>
        )}

        {/* -----------------------------------------------------
            ZONE 1 : EN-TÊTE (NOM DE LA CARTE + CODE ÉTAPE)
           ----------------------------------------------------- */}
        <div
          className={`mb-2 flex items-center justify-between gap-2 pb-1 ${headerBorderClass}`}
        >
          <h3 className="truncate font-display text-[17px] leading-tight font-bold tracking-tight uppercase">
            {name}
          </h3>
          <span className="shrink-0 font-mono text-[10px] font-bold opacity-75">
            [{stageMeta.stepNumber}]
          </span>
        </div>

        {/* -----------------------------------------------------
            ZONE 2 : FENÊTRE D'ILLUSTRATION (MÊME RATIO & PLACEMENT)
           ----------------------------------------------------- */}
        <div
          className={`relative mb-2 aspect-[4/4.4] w-full overflow-hidden ${artWindowBorderClass}`}
        >
          {showFallback ? (
            /* Fallback visuel qui évolue lui aussi à travers les 5 étapes de l'usine */
            <div
              className={`relative flex h-full w-full flex-col items-center justify-center p-4 ${
                locked ? 'brightness-60 grayscale' : ''
              } ${
                tier === 'COMMUN'
                  ? 'bg-[#C4B49B] text-[#1F1B16]'
                  : tier === 'RARE'
                    ? 'bg-[#EAE7DF] text-[#111215]'
                    : tier === 'EPIQUE'
                      ? 'bg-gradient-to-br from-[#232730] via-[#15181E] to-[#0D0F13] text-[#E2E8F0]'
                      : tier === 'LEGENDAIRE'
                        ? 'bg-gradient-to-br from-[#131712] via-[#0B0D10] to-[#171A12] text-white'
                        : 'bg-gradient-to-b from-[#171A24] via-[#090A0F] to-[#14170E] text-white'
              }`}
            >
              {/* Repères ou lueurs selon l'étape */}
              {tier === 'COMMUN' && (
                <div className="pointer-events-none absolute inset-3 border border-dashed border-[#1F1B16]/40" />
              )}
              {tier === 'RARE' && (
                <div className="pointer-events-none absolute inset-3 border border-[#111215]/20" />
              )}
              {(tier === 'LEGENDAIRE' || tier === 'MYTHIQUE') && (
                <div
                  className="pointer-events-none absolute h-44 w-44 rounded-full blur-2xl"
                  style={{
                    background:
                      tier === 'MYTHIQUE'
                        ? 'radial-gradient(circle, rgba(253,224,71,0.34), rgba(198,255,0,0.22), transparent 72%)'
                        : 'radial-gradient(circle, rgba(198,255,0,0.28), rgba(56,189,248,0.16), transparent 72%)',
                  }}
                />
              )}

              {/* Monogramme central */}
              <div
                className={`relative z-10 flex h-24 w-24 items-center justify-center transition-transform duration-300 ${
                  tier === 'COMMUN'
                    ? 'border-2 border-dashed border-[#1F1B16] bg-[#CEBFA8]'
                    : tier === 'RARE'
                      ? 'border-2 border-[#111215] bg-[#F5F3EC] shadow-[3px_3px_0px_#111215]'
                      : tier === 'EPIQUE'
                        ? 'rounded-full border-2 border-[#9EA4B0] bg-[#181A1F] shadow-lg'
                        : tier === 'LEGENDAIRE'
                          ? 'rounded-full border-2 border-[#C6FF00] bg-black/80 shadow-[0_0_22px_rgba(198,255,0,0.35)]'
                          : 'rounded-full border-2 border-[#FDE047] bg-black/85 shadow-[0_0_28px_rgba(253,224,71,0.5)] group-hover:scale-110 group-hover:-translate-y-1'
                }`}
              >
                <span className="font-display text-4xl font-bold tracking-tighter">
                  {monogram}
                </span>
              </div>

              <span className="relative z-10 mt-3 max-w-full truncate px-2 py-0.5 font-mono text-[9px] font-bold tracking-widest uppercase opacity-75">
                {name}
              </span>
            </div>
          ) : (
            <img
              src={safeImageUrl}
              alt={name}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setFailedUrl(safeImageUrl)}
              className={`h-full w-full object-cover transition-transform duration-500 ${imageFilterClass}`}
            />
          )}

          {/* ÉTAPE 01 : Grain risographie / trame d'essai d'impression */}
          {tier === 'COMMUN' && !locked && (
            <div className="stage1-riso-grain pointer-events-none absolute inset-0 mix-blend-multiply" />
          )}

          {/* ÉTAPE 03 (EPIQUE) : Effet vernis sélectif diagonal net au survol */}
          {tier === 'EPIQUE' && !locked && (
            <div className="stage3-spot-varnish pointer-events-none absolute inset-0 z-20" />
          )}

          {/* ÉTAPE 04 (LEGENDAIRE) : Reflet holographique arc-en-ciel / chrome qui suit le curseur */}
          {tier === 'LEGENDAIRE' && !locked && (
            <div
              className="pointer-events-none absolute inset-0 z-20 mix-blend-color-dodge transition-opacity duration-200"
              style={{
                opacity: pointer.active ? 0.9 : 0.35,
                background: `radial-gradient(circle at ${pointer.gx}% ${pointer.gy}%, rgba(198,255,0,0.65) 0%, rgba(56,189,248,0.45) 26%, rgba(232,121,249,0.38) 50%, rgba(253,224,71,0.25) 70%, transparent 88%)`,
              }}
            />
          )}

          {/* ÉTAPE 05 (MYTHIQUE) : Reflet liquide + particules lumineuses + parallaxe */}
          {tier === 'MYTHIQUE' && !locked && (
            <>
              <div className="stage5-liquid-sheen pointer-events-none absolute inset-0 z-20 mix-blend-screen" />
              <div
                className="pointer-events-none absolute inset-0 z-20 mix-blend-overlay transition-opacity duration-200"
                style={{
                  opacity: pointer.active ? 0.95 : 0.45,
                  background: `radial-gradient(circle at ${pointer.gx}% ${pointer.gy}%, rgba(255,255,255,0.75) 0%, rgba(253,224,71,0.45) 28%, rgba(198,255,0,0.32) 54%, transparent 82%)`,
                }}
              />
              {/* Micro-particules lumineuses flottantes */}
              <span className="pointer-events-none absolute top-7 left-6 z-20 h-1 w-1 animate-ping rounded-full bg-[#FDE047]" />
              <span className="pointer-events-none absolute right-7 bottom-10 z-20 h-1.5 w-1.5 animate-pulse rounded-full bg-[#C6FF00]" />
            </>
          )}

          {/* BADGE CATÉGORIE (Haut gauche — placement constant) */}
          <span
            className={`absolute top-1.5 left-1.5 z-20 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${categoryBadgeClass}`}
          >
            {category}
          </span>

          {/* BADGE RARETÉ (Haut droite — placement constant) */}
          <span
            className={`absolute top-1.5 right-1.5 z-20 font-mono text-[9px] font-bold uppercase ${rarityBadgeClass}`}
          >
            {rarityBadgeText}
          </span>

          {/* TAG OPTIONNEL (Bas gauche — placement constant) */}
          {tag && !locked && (
            <span
              className={`absolute bottom-1.5 left-1.5 z-20 px-1.5 py-0.5 font-mono text-[8px] font-bold uppercase ${
                tier === 'COMMUN'
                  ? 'border border-[#1F1B16] bg-[#DFD2BE] text-[#1F1B16]'
                  : tier === 'RARE'
                    ? 'border border-[#111215] bg-[#111215] text-[#F5F3EC]'
                    : tier === 'EPIQUE'
                      ? 'border border-[#9EA4B0]/60 bg-[#181A1F]/95 text-white'
                      : tier === 'LEGENDAIRE'
                        ? 'border border-[#C6FF00] bg-black/90 text-[#C6FF00]'
                        : 'border border-[#FDE047] bg-black/90 text-[#FDE047]'
              }`}
            >
              {tag}
            </span>
          )}

          {/* MARQUEUR DE FINITION D'USINE (Bas droite — évolue selon l'étape) */}
          {!locked && tier === 'COMMUN' && (
            <span className="absolute right-1.5 bottom-1.5 z-20 -rotate-2 border border-[#1F1B16]/80 bg-[#CEBFA8]/90 px-1.5 py-0.5 font-mono text-[7px] font-bold text-[#1F1B16] uppercase">
              NON COUPÉ
            </span>
          )}

          {!locked && tier === 'RARE' && (
            <span className="absolute right-1.5 bottom-1.5 z-20 inline-flex items-center gap-0.5 border border-[#111215] bg-[#F5F3EC] px-1.5 py-0.5 font-mono text-[8px] font-bold text-[#111215] uppercase shadow-[1px_1px_0px_#111215]">
              <Check className="h-2.5 w-2.5 text-[#FF4500]" />
              QC PASSED
            </span>
          )}

          {!locked && tier === 'EPIQUE' && (
            <span className="alu-brushed absolute right-1.5 bottom-1.5 z-20 border border-[#111215] px-1.5 py-0.5 font-mono text-[7px] font-bold text-[#111215] uppercase">
              VERNIS OK
            </span>
          )}

          {!locked && tier === 'LEGENDAIRE' && (
            <div
              title="Sticker Holographique CERTIFIED GRAIL"
              className="stage4-holo-sticker absolute right-1.5 bottom-1.5 z-20 flex flex-col items-center border border-[#111215] px-1.5 py-0.5 font-mono text-[6.5px] leading-tight font-extrabold text-[#111215] uppercase shadow-sm"
            >
              <span>CERTIFIED</span>
              <span>GRAIL</span>
            </div>
          )}

          {!locked && tier === 'MYTHIQUE' && (
            <div className="absolute right-1.5 bottom-1.5 z-20 border border-white bg-black/85 px-1.5 py-0.5 font-mono text-[7.5px] font-extrabold text-[#C6FF00] uppercase shadow-[0_0_10px_rgba(198,255,0,0.5)]">
              1/1 ORIGINEL
            </div>
          )}

          {/* VOILE CARTE MANQUANTE (Catalogue) */}
          {locked && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/60 p-2">
              <div className="flex items-center gap-1.5 border border-white/50 bg-[#111215] px-2.5 py-1 font-mono text-[10px] font-bold text-white uppercase">
                <Lock className="h-3 w-3 text-[#FF4500]" />
                NON DÉBLOQUÉE
              </div>
            </div>
          )}
        </div>

        {/* -----------------------------------------------------
            ZONE 3 : SOUS-BARRE TECHNIQUE & NUMÉRO DE SÉRIE
           ----------------------------------------------------- */}
        <div className="mb-1.5 flex items-center justify-between gap-2 font-mono text-[9px] font-bold uppercase">
          <div className="flex items-center gap-1.5 truncate">
            <span className="truncate opacity-80">{stageMeta.shortStep}</span>
            {tier === 'RARE' && (
              <span className="text-[8px] text-[#FF4500]">• CAL.OK</span>
            )}
          </div>

          {/* Numéro de série (brut -> offset -> plaque métal gravée -> gravure laser -> 1/1 or) */}
          <span
            className={`shrink-0 px-1.5 py-0.5 ${
              tier === 'COMMUN'
                ? 'text-[#1F1B16]'
                : tier === 'RARE'
                  ? 'bg-[#111215]/10 text-[#111215]'
                  : tier === 'EPIQUE'
                    ? 'alu-brushed border border-black text-[8.5px] text-[#111215]'
                    : tier === 'LEGENDAIRE'
                      ? 'border border-[#C6FF00]/50 bg-black text-[#C6FF00] tracking-wider'
                      : 'border border-[#FDE047]/70 bg-black text-[#FDE047] tracking-wider'
            }`}
          >
            {displaySerial}
          </span>
        </div>

        {/* -----------------------------------------------------
            ZONE 4 : PIED DE CARTE — STATS ATK / DEF (MÊME PLACEMENT)
           ----------------------------------------------------- */}
        <div
          className={`mt-auto flex items-center justify-between px-2.5 py-1.5 font-mono text-xs font-bold ${footerBarClass}`}
        >
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <Swords
                className={`h-3.5 w-3.5 ${
                  tier === 'COMMUN'
                    ? 'text-[#CEBFA8]'
                    : tier === 'RARE'
                      ? 'text-[#FF4500]'
                      : tier === 'EPIQUE'
                        ? 'text-[#C4B5FD]'
                        : tier === 'LEGENDAIRE'
                          ? 'text-[#C6FF00]'
                          : 'text-[#FDE047]'
                }`}
              />
              <span>ATK {atk}</span>
            </span>

            <span className="opacity-35">/</span>

            <span className="inline-flex items-center gap-1">
              <Shield
                className={`h-3.5 w-3.5 ${
                  tier === 'COMMUN'
                    ? 'text-[#CEBFA8]'
                    : tier === 'RARE'
                      ? 'text-[#F5F3EC]'
                      : tier === 'EPIQUE'
                        ? 'text-[#93C5FD]'
                        : tier === 'LEGENDAIRE'
                          ? 'text-[#38BDF8]'
                          : 'text-[#C6FF00]'
                }`}
              />
              <span>DEF {def}</span>
            </span>
          </div>

          <span className="text-[8px] tracking-widest opacity-60 uppercase">
            ED.305
          </span>
        </div>
      </div>
    </div>
  );
});
