import {
  memo,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
} from 'react';
import {
  Check,
  Crown,
  Lock,
  RotateCw,
  Shield,
  Swords,
} from 'lucide-react';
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
  /** Active l'inclinaison 3D prononcée au survol */
  interactiveTilt?: boolean;
  /** Active la manipulation 3D complète par glisser-déposer 360° + tranche 3D + verso */
  manipulable3D?: boolean;
  /** Rotation automatique lente (mode vitrine / inspection) */
  autoOrbit?: boolean;
  /** Force l'affichage du verso (ajout de 180° en Y) */
  flipped?: boolean;
  /** Compteur de réinitialisation d'angle piloté par le parent */
  resetSignal?: number;
  /** Permet de retourner la carte en un clic rapide sur le badge 3D */
  allowQuickFlip?: boolean;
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

/** Tête de vis / rivet hexagonal usiné pour le châssis Acier (Étape 03) */
function SteelHexRivet({ className }: { className: string }) {
  return (
    <span
      className={`pointer-events-none absolute z-30 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-black/90 bg-gradient-to-br from-[#E2E8F0] via-[#64748B] to-[#0F172A] shadow-[inset_0_1px_1px_rgba(255,255,255,0.7),0_1px_3px_rgba(0,0,0,0.9)] ${className}`}
    >
      <span className="h-[1px] w-2 rotate-45 bg-black/80" />
    </span>
  );
}

/** Ornement architectural Art-Déco / Or 24K pour coins Légendaire & Mythique */
function GoldFiligreeCorner({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none absolute z-30 h-5 w-5 ${className}`}
    >
      <path
        d="M2 14V2H14M2 7H7V2M11 6L6 11"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="square"
      />
      <rect x="3.5" y="3.5" width="2" height="2" fill="currentColor" />
    </svg>
  );
}

/** Emblème sculptural dédié par rareté lorsque le portrait photo n'est pas chargé */
function TierSculpturalEmblem({
  tier,
  monogram,
  name,
  locked,
}: {
  tier: Rarity;
  monogram: string;
  name: string;
  locked: boolean;
}) {
  if (tier === 'COMMUN') {
    // Stage 01 : Tampon pochoir brut sur carton ondulé
    return (
      <div
        className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#B59E7D]/85 p-4 text-[#231B13] ${
          locked ? 'brightness-60 grayscale' : ''
        }`}
      >
        <div className="pointer-events-none absolute inset-3 border border-dashed border-[#241C14]/50" />
        <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(-45deg,transparent_0px,transparent_10px,rgba(36,28,20,0.065)_10px,rgba(36,28,20,0.065)_11px)]" />
        <div className="relative z-10 flex h-24 w-28 -rotate-3 flex-col items-center justify-center border-2 border-dashed border-[#231B13] bg-[#CEBA9B]/85 px-2 shadow-[2px_2px_0px_rgba(35,27,19,0.3)]">
          <span className="font-mono text-[7px] font-bold tracking-widest opacity-70 uppercase">
            LOT REBUT
          </span>
          <span className="font-display text-4xl leading-none font-bold tracking-tighter">
            {monogram}
          </span>
          <span className="mt-0.5 font-mono text-[6.5px] font-bold opacity-65">
            NON TRIÉ
          </span>
        </div>
        <span className="relative z-10 mt-3 max-w-full truncate font-mono text-[9px] font-bold tracking-widest uppercase opacity-75">
          {name}
        </span>
      </div>
    );
  }

  if (tier === 'RARE') {
    // Stage 02 : Mire technique suisse d'imprimerie Offset
    return (
      <div
        className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#EBE6DC] p-4 text-[#111215] ${
          locked ? 'brightness-60 grayscale' : ''
        }`}
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(#111215_0.65px,transparent_0.65px)] [background-size:11px_11px] opacity-22" />
        <svg
          viewBox="0 0 180 180"
          className="pointer-events-none absolute h-44 w-44 text-[#111215]/18"
          aria-hidden="true"
        >
          <circle cx="90" cy="90" r="76" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" />
          <circle cx="90" cy="90" r="56" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <line x1="90" y1="6" x2="90" y2="174" stroke="currentColor" strokeWidth="1" />
          <line x1="6" y1="90" x2="174" y2="90" stroke="currentColor" strokeWidth="1" />
        </svg>
        <div className="relative z-10 flex h-24 w-24 items-center justify-center border-2 border-[#111215] bg-[#F7F4EC] shadow-[4px_4px_0px_#FF4D00]">
          <span className="font-display text-4xl font-bold tracking-tighter">
            {monogram}
          </span>
        </div>
        <span className="relative z-10 mt-3 max-w-full truncate border border-[#111215]/25 bg-white/80 px-2 py-0.5 font-mono text-[9px] font-bold tracking-widest uppercase">
          {name}
        </span>
      </div>
    );
  }

  if (tier === 'EPIQUE') {
    // Stage 03 : Turbine / Bouclier Hexagonal Acier Usiné
    return (
      <div
        className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#232936] via-[#12161F] to-[#090B10] p-4 text-[#F1F5F9] ${
          locked ? 'brightness-60 grayscale' : ''
        }`}
      >
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(148,163,184,0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.08)_1px,transparent_1px)] [background-size:16px_16px]" />
        <svg
          viewBox="0 0 200 200"
          className="pointer-events-none absolute h-48 w-48 text-[#94A3B8]/30"
          aria-hidden="true"
        >
          <polygon
            points="100,14 176,57 176,143 100,186 24,143 24,57"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <polygon
            points="100,28 164,64 164,136 100,172 36,136 36,64"
            fill="none"
            stroke="#818CF8"
            strokeOpacity="0.45"
            strokeWidth="1"
            strokeDasharray="6 3"
          />
        </svg>
        <div className="clip-chamfer-sm relative z-10 flex h-24 w-24 items-center justify-center border border-[#CBD5E1]/70 bg-gradient-to-b from-[#2A303E] to-[#11141C] shadow-[0_0_26px_rgba(129,140,248,0.28)]">
          <span className="bg-gradient-to-b from-white via-[#CBD5E1] to-[#94A3B8] bg-clip-text font-display text-4xl font-bold tracking-tighter text-transparent">
            {monogram}
          </span>
        </div>
        <span className="relative z-10 mt-3 max-w-full truncate px-2 py-0.5 font-mono text-[9px] font-bold tracking-[0.2em] text-[#CBD5E1] uppercase">
          {name}
        </span>
      </div>
    );
  }

  if (tier === 'LEGENDAIRE') {
    // Stage 04 : Cadran Haute Horlogerie Carbone & Or 24K
    return (
      <div
        className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#19150C] via-[#0A0B0F] to-[#14170E] p-4 text-[#FFF7E0] ${
          locked ? 'brightness-60 grayscale' : ''
        }`}
      >
        <div
          className="pointer-events-none absolute h-48 w-48 rounded-full blur-2xl"
          style={{
            background:
              'radial-gradient(circle, rgba(228,184,77,0.34), rgba(198,255,0,0.14), transparent 72%)',
          }}
        />
        <svg
          viewBox="0 0 200 200"
          className="pointer-events-none absolute h-48 w-48 text-[#E4B84D]/50"
          aria-hidden="true"
        >
          <circle cx="100" cy="100" r="82" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="2 5" />
          <circle cx="100" cy="100" r="68" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <polygon points="100,12 105,28 95,28" fill="#FDE047" />
          <polygon points="100,188 105,172 95,172" fill="#FDE047" />
          <polygon points="12,100 28,105 28,95" fill="#C6FF00" />
          <polygon points="188,100 172,105 172,95" fill="#C6FF00" />
        </svg>
        <div className="relative z-10 flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#E4B84D] bg-gradient-to-b from-[#1E1A11] to-[#08090B] shadow-[0_0_30px_rgba(228,184,77,0.42),inset_0_0_16px_rgba(253,224,71,0.22)]">
          <span className="bg-gradient-to-b from-[#FFF9DB] via-[#F5D87E] to-[#C69320] bg-clip-text font-display text-4xl font-bold tracking-tighter text-transparent">
            {monogram}
          </span>
        </div>
        <span className="relative z-10 mt-3 max-w-full truncate px-2 py-0.5 font-mono text-[9px] font-bold tracking-[0.2em] text-[#F5D87E] uppercase">
          {name}
        </span>
      </div>
    );
  }

  // Stage 05 (MYTHIQUE 1/1) : Astrolabe Sacré Obsidienne & Couronne Or Pur
  return (
    <div
      className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#1A150B] via-[#06070B] to-[#11150D] p-4 text-white ${
        locked ? 'brightness-60 grayscale' : ''
      }`}
    >
      <div
        className="pointer-events-none absolute h-52 w-52 rounded-full blur-2xl"
        style={{
          background:
            'radial-gradient(circle, rgba(253,224,71,0.42), rgba(198,255,0,0.2), rgba(56,189,248,0.16), transparent 72%)',
        }}
      />
      <svg
        viewBox="0 0 220 220"
        className="pointer-events-none absolute h-52 w-52 text-[#FDE047]/55"
        aria-hidden="true"
      >
        <circle cx="110" cy="110" r="94" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="3 4" />
        <circle cx="110" cy="110" r="78" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <polygon
          points="110,16 130,90 204,110 130,130 110,204 90,130 16,110 90,90"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity="0.65"
        />
        <rect
          x="52"
          y="52"
          width="116"
          height="116"
          transform="rotate(45 110 110)"
          fill="none"
          stroke="#C6FF00"
          strokeOpacity="0.45"
          strokeWidth="1"
        />
      </svg>
      <div className="relative z-10 flex h-24 w-24 flex-col items-center justify-center rounded-full border-2 border-[#FDE047] bg-gradient-to-b from-[#231C0E] via-[#08090D] to-[#050608] shadow-[0_0_38px_rgba(253,224,71,0.6),inset_0_0_20px_rgba(253,224,71,0.28)]">
        <Crown className="mb-0.5 h-4 w-4 text-[#FDE047]" />
        <span className="bg-gradient-to-b from-white via-[#FDE047] to-[#D4AF37] bg-clip-text font-display text-3xl leading-none font-bold tracking-tighter text-transparent">
          {monogram}
        </span>
      </div>
      <span className="relative z-10 mt-3 max-w-full truncate px-2 py-0.5 font-mono text-[9px] font-bold tracking-[0.22em] text-[#FFF4B8] uppercase">
        {name}
      </span>
    </div>
  );
}

/**
 * HugoCard — Carte 3D Manipulable & Moteur Holographique Optique Multi-Couches.
 * Évolue physiquement de la chute de carton kraft précaire (01 COMMUN) jusqu'au
 * Monolithe Obsidienne & Or 24K Starlight Vault (05 MYTHIQUE 1/1),
 * avec véritable épaisseur 3D extrudée, diffraction spectrale sur textures gravées et verso dédié.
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
  manipulable3D = false,
  autoOrbit = false,
  flipped = false,
  resetSignal = 0,
  allowQuickFlip = false,
  className = '',
  onClick,
}: CardProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [localFlipped, setLocalFlipped] = useState<boolean>(false);

  // État d'inclinaison au survol (mode grille)
  const [hoverState, setHoverState] = useState<{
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

  // État de rotation libre 360° (mode manipulable3D) lié à resetSignal sans effet synchrone
  const [dragState, setDragState] = useState<{
    rx: number;
    ry: number;
    signal: number;
  }>({
    rx: -6,
    ry: 14,
    signal: resetSignal,
  });
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const dragAngles =
    dragState.signal === resetSignal
      ? { rx: dragState.rx, ry: dragState.ry }
      : { rx: -4, ry: 0 };

  const dragOriginRef = useRef<{
    x: number;
    y: number;
    startRx: number;
    startRy: number;
    moved: boolean;
  } | null>(null);

  const tier = normalizeRarity(rarity);
  const stageMeta = FACTORY_STAGE_META[tier];
  const depthPx = stageMeta.thicknessPx;
  const halfDepth = depthPx / 2;

  const isFlipped = flipped || (dragState.signal === resetSignal && localFlipped);

  // Animation douce d'auto-orbite 3D (mode inspection / vitrine)
  useEffect(() => {
    if (!manipulable3D || !autoOrbit || isDragging) return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      setDragState((prev) => {
        const baseRy = prev.signal === resetSignal ? prev.ry : 0;
        return {
          rx: Math.sin(now * 0.0009) * 11,
          ry: baseRy + dt * 34,
          signal: resetSignal,
        };
      });
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [manipulable3D, autoOrbit, isDragging, resetSignal]);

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

  // Calcul des angles 3D courants & des coordonnées optiques holographiques
  const activeRx = manipulable3D ? dragAngles.rx : hoverState.rx;
  const activeRy =
    (manipulable3D ? dragAngles.ry : hoverState.ry) + (isFlipped ? 180 : 0);

  // Position du spot spéculaire (mx/my) et décalage spectral du réseau de diffraction (bg-x/bg-y)
  const normX = manipulable3D
    ? 50 + Math.sin((activeRy * Math.PI) / 180) * 48
    : hoverState.gx;
  const normY = manipulable3D
    ? 50 - Math.sin((activeRx * Math.PI) / 180) * 48
    : hoverState.gy;

  // Déplacement ample de la bande arc-en-ciel (0%..100%) pour un vrai balayage prismatique
  const bgX = manipulable3D
    ? ((activeRy * 1.45) % 100 + 100) % 100
    : 20 + normX * 0.65;
  const bgY = manipulable3D
    ? Math.max(0, Math.min(100, 50 - activeRx * 1.2))
    : 20 + normY * 0.65;

  // Intensité optique du foil : toujours subtilement vivant sur 04/05, explosif à l'inclinaison
  const holoOpacity = locked
    ? 0
    : manipulable3D
      ? 1
      : hoverState.active
        ? 1
        : tier === 'MYTHIQUE'
          ? 0.78
          : tier === 'LEGENDAIRE'
            ? 0.66
            : tier === 'EPIQUE'
              ? 0.42
              : 0;

  const holoCssVars = {
    '--mx': `${normX.toFixed(1)}%`,
    '--my': `${normY.toFixed(1)}%`,
    '--bg-x': `${bgX.toFixed(1)}%`,
    '--bg-y': `${bgY.toFixed(1)}%`,
    '--holo-o': holoOpacity,
  } as CSSProperties;

  // --- Gestion survol 3D (grille) ---
  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (manipulable3D || locked) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const relX = (event.clientX - rect.left) / rect.width;
    const relY = (event.clientY - rect.top) / rect.height;

    const maxDeg = interactiveTilt
      ? 22
      : tier === 'MYTHIQUE'
        ? 19
        : tier === 'LEGENDAIRE'
          ? 17
          : tier === 'EPIQUE'
            ? 14
            : 11;

    setHoverState({
      rx: (0.5 - relY) * maxDeg,
      ry: (relX - 0.5) * maxDeg,
      gx: Math.round(relX * 100),
      gy: Math.round(relY * 100),
      active: true,
    });
  };

  const handleMouseLeave = () => {
    if (manipulable3D) return;
    setHoverState({
      rx: 0,
      ry: 0,
      gx: 50,
      gy: 50,
      active: false,
    });
  };

  // --- Gestion glisser-déposer 360° (mode manipulable3D) ---
  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!manipulable3D) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
    dragOriginRef.current = {
      x: event.clientX,
      y: event.clientY,
      startRx: dragAngles.rx,
      startRy: dragAngles.ry,
      moved: false,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!manipulable3D || !dragOriginRef.current) return;
    const dx = event.clientX - dragOriginRef.current.x;
    const dy = event.clientY - dragOriginRef.current.y;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      dragOriginRef.current.moved = true;
    }
    const nextRx = Math.max(
      -62,
      Math.min(62, dragOriginRef.current.startRx - dy * 0.45)
    );
    const nextRy = dragOriginRef.current.startRy + dx * 0.58;
    setDragState({ rx: nextRx, ry: nextRy, signal: resetSignal });
  };

  const handlePointerUp = () => {
    if (!manipulable3D) return;
    setIsDragging(false);
    dragOriginRef.current = null;
  };

  // =========================================================
  // COULEURS DE TRANCHE 3D EXTRUDÉE SELON L'ÉVOLUTION
  // =========================================================
  const edgeSurfaceStyle = (() => {
    if (tier === 'COMMUN') {
      return {
        background:
          'repeating-linear-gradient(180deg, #8B7152 0px, #8B7152 2px, #5C4932 2px, #5C4932 4px)',
      };
    }
    if (tier === 'RARE') {
      return {
        background:
          'linear-gradient(90deg, #16181C 0%, #ECE8DF 35%, #ECE8DF 65%, #16181C 100%)',
      };
    }
    if (tier === 'EPIQUE') {
      return {
        background:
          'linear-gradient(180deg, #CBD5E1 0%, #334155 48%, #94A3B8 100%)',
      };
    }
    if (tier === 'LEGENDAIRE') {
      return {
        background:
          'linear-gradient(90deg, #111318 0%, #E4B84D 32%, #C6FF00 50%, #E4B84D 68%, #111318 100%)',
      };
    }
    return {
      background:
        'linear-gradient(90deg, rgba(255,255,255,0.75) 0%, #FDE047 22%, #111319 50%, #C6FF00 78%, rgba(255,255,255,0.8) 100%)',
    };
  })();

  // =========================================================
  // STYLES ÉVOLUTIFS DU CHÂSSIS (01 PRÉCAIRE → 05 HAUTE JOAILLERIE)
  // =========================================================
  const outerRadius =
    tier === 'COMMUN'
      ? 'rounded-none'
      : tier === 'RARE'
        ? 'rounded-[2px]'
        : tier === 'EPIQUE'
          ? 'rounded-[5px]'
          : tier === 'LEGENDAIRE'
            ? 'rounded-[8px]'
            : 'rounded-[12px]';

  const outerShellClass = (() => {
    if (tier === 'COMMUN') {
      return `stage1-kraft ${outerRadius} border border-[#5B4934]/85 p-3 text-[#211B15] shadow-[4px_6px_0px_0px_rgba(0,0,0,0.55)]`;
    }
    if (tier === 'RARE') {
      return `stage2-offset-paper ${outerRadius} border-2 border-[#111215] p-2.5 text-[#111215] shadow-[5px_7px_0px_0px_rgba(0,0,0,0.65)]`;
    }
    if (tier === 'EPIQUE') {
      return `stage3-anodized-steel ${outerRadius} border-2 border-[#94A3B8] p-2.5 text-[#ECEFF4] shadow-[0_18px_36px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,255,255,0.3)]`;
    }
    if (tier === 'LEGENDAIRE') {
      return `stage4-carbon-weave ${outerRadius} border-2 border-[#E4B84D] p-2.5 text-[#F6F4EE] shadow-[0_0_32px_rgba(228,184,77,0.32),0_22px_44px_rgba(0,0,0,0.82)]`;
    }
    return `stage5-mythic-rim ${outerRadius} p-[3px] text-white shadow-[0_0_48px_rgba(253,224,71,0.38),0_26px_54px_rgba(0,0,0,0.88)]`;
  })();

  const innerFrameClass = (() => {
    if (tier === 'COMMUN') {
      return 'relative flex h-full flex-col border border-dashed border-[#2C241B]/75 bg-[#C5B090]/20 p-2';
    }
    if (tier === 'RARE') {
      return 'relative flex h-full flex-col border border-[#111215]/30 bg-white/20 p-2';
    }
    if (tier === 'EPIQUE') {
      return 'relative flex h-full flex-col border border-[#A3AAB8]/35 bg-[#0D0F15]/60 p-2';
    }
    if (tier === 'LEGENDAIRE') {
      return 'relative flex h-full flex-col rounded-[5px] border border-[#E4B84D]/55 bg-[#090A0E]/64 p-2';
    }
    return 'stage5-obsidian-slab relative flex h-full flex-col rounded-[9px] border border-white/40 p-2.5';
  })();

  const headerBorderClass =
    tier === 'COMMUN'
      ? 'border-b border-dashed border-[#2C241B]/75 text-[#1F1913]'
      : tier === 'RARE'
        ? 'border-b-2 border-[#111215] text-[#111215]'
        : tier === 'EPIQUE'
          ? 'border-b border-[#94A3B8]/55 text-[#F8FAFC]'
          : tier === 'LEGENDAIRE'
            ? 'border-b border-[#E4B84D]/65 text-[#FFF8E6]'
            : 'border-b border-[#FDE047]/75 text-white';

  const artWindowBorderClass =
    tier === 'COMMUN'
      ? 'border border-[#2C241B]/85 bg-[#B29D7F]'
      : tier === 'RARE'
        ? 'border-2 border-[#111215] bg-[#16181D]'
        : tier === 'EPIQUE'
          ? 'clip-chamfer-art border border-[#A3AAB8]/75 bg-[#0D0F14]'
          : tier === 'LEGENDAIRE'
            ? 'clip-chamfer-art border border-[#E4B84D]/90 bg-[#07080B]'
            : 'clip-chamfer-art border border-[#FDE047]/85 bg-[#050608]';

  const rarityBadgeClass = (() => {
    if (tier === 'COMMUN') {
      return '-rotate-3 border border-[#241C14] bg-[#D6C3A5]/92 px-1.5 py-0.5 text-[#241C14] opacity-90';
    }
    if (tier === 'RARE') {
      return 'border border-[#111215] bg-[#FF4D00] px-1.5 py-0.5 text-white shadow-[1px_1px_0px_#111215]';
    }
    if (tier === 'EPIQUE') {
      return 'border border-[#C4B5FD]/85 bg-gradient-to-r from-[#2E1065] via-[#4C1D95] to-[#1E293B] px-1.5 py-0.5 text-[#F5F3FF]';
    }
    if (tier === 'LEGENDAIRE') {
      return 'brass-brushed border border-[#0B0C0E] px-1.5 py-0.5 text-[#0B0C0E] font-extrabold shadow-[0_0_12px_rgba(228,184,77,0.6)]';
    }
    return 'stage5-mythic-rim border border-white px-2 py-0.5 text-[#090A0D] font-extrabold shadow-[0_0_14px_rgba(253,224,71,0.85)]';
  })();

  const rarityBadgeText =
    tier === 'COMMUN'
      ? 'REBUT // C'
      : tier === 'RARE'
        ? 'OFFSET // R'
        : tier === 'EPIQUE'
          ? 'CHROME // E'
          : tier === 'LEGENDAIRE'
            ? 'PRIZM 24K'
            : 'STARLIGHT 1/1';

  const categoryBadgeClass =
    tier === 'COMMUN'
      ? 'border border-dashed border-[#241C14] bg-[#D8C7AC]/90 text-[#241C14]'
      : tier === 'RARE'
        ? 'border border-[#111215] bg-[#F5F2EA] text-[#111215]'
        : tier === 'EPIQUE'
          ? 'border border-[#9EA4B0]/65 bg-[#12141A]/92 text-[#E2E8F0]'
          : tier === 'LEGENDAIRE'
            ? 'border border-[#E4B84D]/75 bg-black/88 text-[#F5D87E]'
            : 'border border-white/60 bg-black/84 text-white backdrop-blur-xs';

  const footerBarClass =
    tier === 'COMMUN'
      ? 'border border-[#2C241B] bg-[#261F18] text-[#DFCFAF]'
      : tier === 'RARE'
        ? 'border-2 border-[#111215] bg-[#111215] text-[#F5F2EA]'
        : tier === 'EPIQUE'
          ? 'border border-[#94A3B8]/65 bg-gradient-to-r from-[#0E1117] via-[#1E2430] to-[#0E1117] text-white'
          : tier === 'LEGENDAIRE'
            ? 'border border-[#E4B84D]/80 bg-[#08090C] text-white shadow-[inset_0_0_14px_rgba(228,184,77,0.18)]'
            : 'border border-[#FDE047]/80 bg-gradient-to-r from-[#07080B] via-[#1C180E] to-[#07080B] text-white shadow-[inset_0_0_20px_rgba(253,224,71,0.24)]';

  const imageFilterClass = locked
    ? 'brightness-50 contrast-125 grayscale'
    : tier === 'COMMUN'
      ? 'contrast-125 brightness-90 saturate-[0.42] sepia-[0.28]'
      : tier === 'RARE'
        ? 'contrast-105 saturate-105 group-hover:scale-[1.03]'
        : tier === 'EPIQUE'
          ? 'contrast-110 saturate-105 group-hover:scale-105'
          : tier === 'LEGENDAIRE'
            ? 'contrast-112 saturate-118 group-hover:scale-106'
            : 'contrast-115 saturate-125 group-hover:scale-108';

  const useParallaxZ = !locked && (tier === 'LEGENDAIRE' || tier === 'MYTHIQUE');
  const cardHeightPx = tier === 'MYTHIQUE' ? 404 : 380;

  const atkRatio = Math.min(100, Math.max(8, Math.round((atk / 120) * 100)));
  const defRatio = Math.min(100, Math.max(8, Math.round((def / 120) * 100)));

  return (
    <div
      className={`perspective-1400 relative w-[272px] select-none ${
        locked ? 'opacity-75' : ''
      } ${
        manipulable3D
          ? isDragging
            ? 'cursor-grabbing touch-none'
            : 'cursor-grab touch-none'
          : onClick
            ? 'cursor-pointer'
            : ''
      } ${className}`}
      style={{ height: `${cardHeightPx}px`, ...holoCssVars }}
      role={onClick && !manipulable3D ? 'button' : undefined}
      tabIndex={onClick && !manipulable3D ? 0 : undefined}
      onClick={() => {
        if (manipulable3D) return;
        onClick?.();
      }}
      onKeyDown={(e) => {
        if (!manipulable3D && onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {/* Badge compteur de doublons */}
      {!manipulable3D && typeof ownedCount === 'number' && ownedCount > 1 && (
        <div className="pointer-events-none absolute -top-2.5 -right-2.5 z-40 border-2 border-[#0B0C0F] bg-[#EAE6DC] px-2 py-0.5 font-mono text-[10px] font-bold text-[#0B0C0F] shadow-[2px_2px_0px_#050608]">
          ×{ownedCount}
        </div>
      )}

      {/* Bouton micro-flip 3D rapide */}
      {allowQuickFlip && !locked && (
        <button
          type="button"
          title="Retourner la carte en 3D"
          onClick={(e) => {
            e.stopPropagation();
            setLocalFlipped((v) => !v);
          }}
          className="absolute -right-2 -bottom-2 z-50 flex h-8 w-8 cursor-pointer items-center justify-center border border-white/25 bg-[#12141A]/95 text-[#EAE6DC] shadow-lg transition-colors hover:border-[#FF4D00] hover:bg-[#FF4D00] hover:text-white"
        >
          <RotateCw className="h-3.5 w-3.5" />
        </button>
      )}

      {/* =========================================================
          SOLIDE 3D PRINCIPAL (RECTO + VERSO + 4 TRANCHES EXTRUDÉES)
         ========================================================= */}
      <div
        className="group preserve-3d relative h-full w-full"
        style={{
          transform: `rotateX(${activeRx}deg) rotateY(${activeRy}deg) ${
            !manipulable3D && hoverState.active ? 'translateY(-6px)' : ''
          }`,
          transition: isDragging
            ? 'none'
            : !manipulable3D && hoverState.active
              ? 'transform 65ms ease-out'
              : 'transform 480ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* TRANCHES 3D EXTRUDÉES */}
        {(manipulable3D || allowQuickFlip) && (
          <>
            <div
              aria-hidden="true"
              style={{
                width: `${depthPx}px`,
                height: 'calc(100% - 8px)',
                top: '4px',
                right: `-${halfDepth}px`,
                transform: 'rotateY(90deg)',
                ...edgeSurfaceStyle,
              }}
              className="pointer-events-none absolute opacity-95"
            />
            <div
              aria-hidden="true"
              style={{
                width: `${depthPx}px`,
                height: 'calc(100% - 8px)',
                top: '4px',
                left: `-${halfDepth}px`,
                transform: 'rotateY(-90deg)',
                ...edgeSurfaceStyle,
              }}
              className="pointer-events-none absolute opacity-95"
            />
            <div
              aria-hidden="true"
              style={{
                height: `${depthPx}px`,
                width: 'calc(100% - 8px)',
                left: '4px',
                top: `-${halfDepth}px`,
                transform: 'rotateX(90deg)',
                ...edgeSurfaceStyle,
              }}
              className="pointer-events-none absolute opacity-95"
            />
            <div
              aria-hidden="true"
              style={{
                height: `${depthPx}px`,
                width: 'calc(100% - 8px)',
                left: '4px',
                bottom: `-${halfDepth}px`,
                transform: 'rotateX(-90deg)',
                ...edgeSurfaceStyle,
              }}
              className="pointer-events-none absolute opacity-95"
            />
          </>
        )}

        {/* =====================================================
            FACE AVANT (RECTO) — DESIGN SCULPTURAL + VRAI HOLO OPTIQUE
           ===================================================== */}
        <div
          style={{
            transform: `translateZ(${halfDepth}px)`,
          }}
          className={`backface-hidden preserve-3d absolute inset-0 ${outerShellClass}`}
        >
          {/* ÉTAPE 01 (PRÉCAIRE) : Trou de suspension + 2 bouts de scotch + 2 agrafes + traits de coupe */}
          {tier === 'COMMUN' && (
            <>
              {/* Trou poinçonné d'étiquette entrepôt en haut au centre */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1.5 left-1/2 z-30 h-2.5 w-2.5 -translate-x-1/2 rounded-full border border-[#3B2E20] bg-[#141210] shadow-inner"
              />
              {/* 2 morceaux de scotch masking-tape froissés */}
              <div
                aria-hidden="true"
                className="stage1-masking-tape pointer-events-none absolute -top-1 -left-2 z-30 h-4 w-14 -rotate-[28deg]"
              />
              <div
                aria-hidden="true"
                className="stage1-masking-tape pointer-events-none absolute -right-2 bottom-9 z-30 h-3.5 w-11 rotate-[26deg] opacity-85"
              />
              {/* 2 agrafes industrielles métalliques */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-2 right-5 z-30 h-[2.5px] w-4 rotate-12 bg-gradient-to-r from-[#52525B] via-[#E4E4E7] to-[#52525B]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-3.5 right-6 z-30 h-[2px] w-3.5 -rotate-6 bg-gradient-to-r from-[#52525B] via-[#D4D4D8] to-[#52525B]"
              />
              {/* Traits de coupe non massicotés */}
              <span className="pointer-events-none absolute top-1 left-1 h-2.5 w-2.5 border-t border-l border-[#241C14]" />
              <span className="pointer-events-none absolute top-1 right-1 h-2.5 w-2.5 border-t border-r border-[#241C14]" />
              <span className="pointer-events-none absolute bottom-1 left-1 h-2.5 w-2.5 border-b border-l border-[#241C14]" />
              <span className="pointer-events-none absolute right-1 bottom-1 h-2.5 w-2.5 border-r border-b border-[#241C14]" />
            </>
          )}

          {/* ÉTAPE 02 (OFFSET) : Mire CMJN + règle millimétrée + repère de coupe */}
          {tier === 'RARE' && (
            <>
              <div
                title="Mire de calibration Offset CMJN"
                className="pointer-events-none absolute top-1/2 left-0.5 z-20 flex -translate-y-1/2 flex-col border border-[#111215]/45"
              >
                <span className="h-3 w-1 bg-[#00AEEF]" />
                <span className="h-3 w-1 bg-[#EC008C]" />
                <span className="h-3 w-1 bg-[#FFF200]" />
                <span className="h-3 w-1 bg-[#111215]" />
              </div>
              <div className="pointer-events-none absolute top-12 right-0.5 bottom-12 z-20 flex flex-col justify-between opacity-35">
                {Array.from({ length: 10 }).map((_, idx) => (
                  <span key={idx} className="h-[1px] w-1.5 bg-[#111215]" />
                ))}
              </div>
            </>
          )}

          {/* ÉTAPE 04 (LÉGENDAIRE) : Coins filigrane Or 24K */}
          {tier === 'LEGENDAIRE' && (
            <>
              <GoldFiligreeCorner className="top-1 left-1 text-[#F5D87E]" />
              <GoldFiligreeCorner className="top-1 right-1 rotate-90 text-[#F5D87E]" />
              <GoldFiligreeCorner className="bottom-1 left-1 -rotate-90 text-[#C6FF00]" />
              <GoldFiligreeCorner className="right-1 bottom-1 rotate-180 text-[#C6FF00]" />
            </>
          )}

          {/* ÉTAPE 05 (MYTHIQUE) : Filigranes Or Pur aux 4 angles du coffre */}
          {tier === 'MYTHIQUE' && (
            <>
              <GoldFiligreeCorner className="top-2 left-2 text-[#FDE047]" />
              <GoldFiligreeCorner className="top-2 right-2 rotate-90 text-[#FDE047]" />
              <GoldFiligreeCorner className="bottom-2 left-2 -rotate-90 text-[#FDE047]" />
              <GoldFiligreeCorner className="right-2 bottom-2 rotate-180 text-[#FDE047]" />
            </>
          )}

          {/* =====================================================
              COUCHES HOLOGRAPHIQUES OPTIQUES PLEINE CARTE (CHÂSSIS)
             ===================================================== */}
          {!locked &&
            (tier === 'EPIQUE' || tier === 'LEGENDAIRE' || tier === 'MYTHIQUE') && (
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 z-10 overflow-hidden ${outerRadius}`}
              >
                {tier === 'EPIQUE' && <div className="holo-epic-foil" />}
                {tier === 'LEGENDAIRE' && (
                  <>
                    <div className="holo-legendary-foil" />
                    <div className="holo-legendary-sparkle" />
                  </>
                )}
                {tier === 'MYTHIQUE' && (
                  <>
                    <div className="holo-mythic-foil" />
                    <div className="holo-mythic-cosmos" />
                  </>
                )}
              </div>
            )}

          {/* CADRE INTÉRIEUR UNIFIÉ */}
          <div className={`${innerFrameClass} preserve-3d z-20`}>
            {/* ÉTAPE 03 (ÉPIQUE) : 4 rivets hexagonaux usinés */}
            {tier === 'EPIQUE' && (
              <>
                <SteelHexRivet className="top-1 left-1" />
                <SteelHexRivet className="top-1 right-1" />
                <SteelHexRivet className="bottom-1 left-1" />
                <SteelHexRivet className="right-1 bottom-1" />
              </>
            )}

            {/* ÉTAPE 04 (LÉGENDAIRE) : Micro cartouche haute manufacture */}
            {tier === 'LEGENDAIRE' && (
              <div
                style={useParallaxZ ? { transform: 'translateZ(10px)' } : undefined}
                className="mb-1.5 flex items-center justify-between border-b border-[#E4B84D]/35 pb-1 font-mono text-[7.5px] font-bold tracking-[0.2em] text-[#F5D87E] uppercase"
              >
                <span>MANUFACTURE OUGH // PRIZM</span>
                <span className="text-[#C6FF00]">24K FOIL</span>
              </div>
            )}

            {/* ÉTAPE 05 (MYTHIQUE) : Cartouche Certification Musée Slab GEM 10 */}
            {tier === 'MYTHIQUE' && (
              <div
                style={useParallaxZ ? { transform: 'translateZ(14px)' } : undefined}
                className="mb-2 flex items-center justify-between rounded-[4px] border border-[#FDE047]/65 bg-gradient-to-r from-[#090B10] via-[#241E0F] to-[#090B10] px-2 py-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]"
              >
                <span className="inline-flex items-center gap-1 font-mono text-[8px] font-bold tracking-widest text-[#FDE047] uppercase">
                  <Crown className="h-2.5 w-2.5 text-[#FDE047]" />
                  VAULT 1/1 // STARLIGHT
                </span>
                <span className="brass-brushed rounded-[2px] px-1.5 py-0.2 font-mono text-[8px] font-extrabold text-[#0B0C0F]">
                  GEM 10
                </span>
              </div>
            )}

            {/* ZONE 1 : EN-TÊTE NOM + CODE ÉTAPE */}
            <div
              style={useParallaxZ ? { transform: 'translateZ(12px)' } : undefined}
              className={`mb-2 flex items-center justify-between gap-2 pb-1 ${headerBorderClass}`}
            >
              <h3 className="truncate font-display text-[17px] leading-tight font-bold tracking-tight uppercase">
                {name}
              </h3>
              <span className="shrink-0 font-mono text-[10px] font-bold opacity-85">
                [{stageMeta.stepNumber}]
              </span>
            </div>

            {/* ZONE 2 : FENÊTRE D'ILLUSTRATION SCULPTÉE + COUCHES OPTIQUES */}
            <div
              style={
                useParallaxZ
                  ? { transform: 'translateZ(16px)' }
                  : tier === 'EPIQUE'
                    ? { transform: 'translateZ(7px)' }
                    : undefined
              }
              className={`relative mb-2 flex-1 overflow-hidden ${artWindowBorderClass}`}
            >
              {showFallback ? (
                <TierSculpturalEmblem
                  tier={tier}
                  monogram={monogram}
                  name={name}
                  locked={locked}
                />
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

              {/* ÉTAPE 01 : Grain risographie grossier (mat) */}
              {tier === 'COMMUN' && !locked && (
                <div className="stage1-riso-grain pointer-events-none absolute inset-0 mix-blend-multiply" />
              )}

              {/* ÉTAPE 02 : Lustre satiné UV léger papier offset */}
              {tier === 'RARE' && !locked && (
                <div
                  className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-200"
                  style={{
                    opacity: hoverState.active || manipulable3D ? 0.34 : 0,
                    background: `radial-gradient(circle at ${normX}% ${normY}%, rgba(255,255,255,0.85) 0%, transparent 58%)`,
                  }}
                />
              )}

              {/* ÉTAPE 03 (ÉPIQUE) : Réfracteur Titane Brossé sur l'illustration */}
              {tier === 'EPIQUE' && !locked && (
                <>
                  <div aria-hidden="true" className="holo-epic-foil z-10" />
                  <div className="stage3-spot-varnish pointer-events-none absolute inset-0 z-10" />
                </>
              )}

              {/* ÉTAPE 04 (LÉGENDAIRE) : Double couche Guilloché Prizm + Paillettes Or sur l'illustration */}
              {tier === 'LEGENDAIRE' && !locked && (
                <>
                  <div aria-hidden="true" className="holo-legendary-foil z-10" />
                  <div aria-hidden="true" className="holo-legendary-sparkle z-10" />
                </>
              )}

              {/* ÉTAPE 05 (MYTHIQUE) : Triple couche Starlight Cosmos + Guilloché + Reflet liquide */}
              {tier === 'MYTHIQUE' && !locked && (
                <>
                  <div aria-hidden="true" className="holo-mythic-foil z-10" />
                  <div aria-hidden="true" className="holo-mythic-cosmos z-10" />
                  <div className="stage5-liquid-sheen pointer-events-none absolute inset-0 z-10 mix-blend-screen" />
                </>
              )}

              {/* BADGES CONSTANTS (AU-DESSUS DU FOIL POUR LISIBILITÉ CHIRURGICALE) */}
              <span
                className={`absolute top-1.5 left-1.5 z-20 px-1.5 py-0.5 font-mono text-[8px] font-bold uppercase ${categoryBadgeClass}`}
              >
                {category}
              </span>

              <span
                className={`absolute top-1.5 right-1.5 z-20 font-mono text-[8px] font-bold uppercase ${rarityBadgeClass}`}
              >
                {rarityBadgeText}
              </span>

              {tag && !locked && (
                <span
                  className={`absolute bottom-1.5 left-1.5 z-20 px-1.5 py-0.5 font-mono text-[7.5px] font-bold uppercase ${
                    tier === 'COMMUN'
                      ? 'border border-[#241C14] bg-[#D6C3A5]/95 text-[#241C14]'
                      : tier === 'RARE'
                        ? 'border border-[#111215] bg-[#111215] text-[#F5F2EA]'
                        : tier === 'EPIQUE'
                          ? 'border border-[#9EA4B0]/70 bg-[#12141A]/95 text-white'
                          : tier === 'LEGENDAIRE'
                            ? 'border border-[#E4B84D] bg-black/92 text-[#F5D87E]'
                            : 'border border-[#FDE047] bg-black/94 text-[#FDE047]'
                  }`}
                >
                  {tag}
                </span>
              )}

              {/* MARQUEUR DE FINITION D'USINE */}
              {!locked && tier === 'COMMUN' && (
                <span className="absolute right-1.5 bottom-1.5 z-20 -rotate-3 border border-[#241C14]/85 bg-[#C5B090]/92 px-1.5 py-0.5 font-mono text-[7px] font-bold text-[#241C14] uppercase">
                  NON COUPÉ
                </span>
              )}

              {!locked && tier === 'RARE' && (
                <span className="absolute right-1.5 bottom-1.5 z-20 inline-flex items-center gap-0.5 border border-[#111215] bg-[#F5F2EA] px-1.5 py-0.5 font-mono text-[7.5px] font-bold text-[#111215] uppercase shadow-[1px_1px_0px_#111215]">
                  <Check className="h-2.5 w-2.5 text-[#FF4D00]" />
                  QC OK
                </span>
              )}

              {!locked && tier === 'EPIQUE' && (
                <span className="alu-brushed absolute right-1.5 bottom-1.5 z-20 border border-[#0B0C0E] px-1.5 py-0.5 font-mono text-[7px] font-bold text-[#0B0C0E] uppercase">
                  REFRACTOR
                </span>
              )}

              {!locked && tier === 'LEGENDAIRE' && (
                <div
                  title="Sticker Holographique CERTIFIED GRAIL"
                  className="stage4-holo-sticker absolute right-1.5 bottom-1.5 z-20 flex flex-col items-center border border-[#0B0C0E] px-1.5 py-0.5 font-mono text-[6px] leading-tight font-extrabold text-[#0B0C0E] uppercase shadow-sm"
                >
                  <span>CERTIFIED</span>
                  <span>24K PRIZM</span>
                </div>
              )}

              {!locked && tier === 'MYTHIQUE' && (
                <div className="brass-brushed absolute right-1.5 bottom-1.5 z-20 border border-white px-1.5 py-0.5 font-mono text-[7px] font-extrabold text-[#090A0D] uppercase shadow-[0_0_12px_rgba(253,224,71,0.75)]">
                  1/1 ORIGINEL
                </div>
              )}

              {/* VOILE CARTE VERROUILLÉE */}
              {locked && (
                <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/68 p-2 backdrop-blur-[1px]">
                  <div className="flex items-center gap-1.5 border border-white/40 bg-[#0D0E11] px-2.5 py-1 font-mono text-[10px] font-bold text-white uppercase">
                    <Lock className="h-3 w-3 text-[#FF4D00]" />
                    NON DÉBLOQUÉE
                  </div>
                </div>
              )}
            </div>

            {/* ZONE 3 : SOUS-BARRE TECHNIQUE & MATRICULE */}
            <div
              style={useParallaxZ ? { transform: 'translateZ(10px)' } : undefined}
              className="mb-1.5 flex items-center justify-between gap-2 px-0.5 font-mono text-[8.5px] font-bold uppercase"
            >
              <div className="flex items-center gap-1.5 truncate">
                <span className="truncate opacity-85">{stageMeta.shortStep}</span>
              </div>

              <span
                className={`shrink-0 px-1.5 py-0.5 ${
                  tier === 'COMMUN'
                    ? 'text-[#241C14]'
                    : tier === 'RARE'
                      ? 'bg-[#111215]/10 text-[#111215]'
                      : tier === 'EPIQUE'
                        ? 'alu-brushed border border-black text-[8px] text-[#0B0C0E]'
                        : tier === 'LEGENDAIRE'
                          ? 'border border-[#E4B84D]/75 bg-black text-[#F5D87E] tracking-wider'
                          : 'border border-[#FDE047]/85 bg-black text-[#FDE047] tracking-wider'
                }`}
              >
                {displaySerial}
              </span>
            </div>

            {/* ZONE 4 : PIED DE CARTE SCULPTÉ — STATS ATK / DEF + MICRO-JAUGES */}
            <div
              style={useParallaxZ ? { transform: 'translateZ(13px)' } : undefined}
              className={`mt-auto px-2.5 py-1.5 font-mono text-[11px] font-bold ${footerBarClass}`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <Swords
                      className={`h-3 w-3 ${
                        tier === 'COMMUN'
                          ? 'text-[#CEBFA8]'
                          : tier === 'RARE'
                            ? 'text-[#FF4D00]'
                            : tier === 'EPIQUE'
                              ? 'text-[#C4B5FD]'
                              : tier === 'LEGENDAIRE'
                                ? 'text-[#F5D87E]'
                                : 'text-[#FDE047]'
                      }`}
                    />
                    <span>ATK {atk}</span>
                  </span>

                  <span className="opacity-35">/</span>

                  <span className="inline-flex items-center gap-1">
                    <Shield
                      className={`h-3 w-3 ${
                        tier === 'COMMUN'
                          ? 'text-[#CEBFA8]'
                          : tier === 'RARE'
                            ? 'text-[#F5F2EA]'
                            : tier === 'EPIQUE'
                              ? 'text-[#93C5FD]'
                              : tier === 'LEGENDAIRE'
                                ? 'text-[#C6FF00]'
                                : 'text-[#C6FF00]'
                      }`}
                    />
                    <span>DEF {def}</span>
                  </span>
                </div>

                <span className="text-[7.5px] tracking-widest opacity-70 uppercase">
                  {stageMeta.weightGrams}
                </span>
              </div>

              {/* Micro-jauges énergétiques intégrées à partir de l'Étape 02 (renforce l'évolution visuelle !) */}
              {tier !== 'COMMUN' && (
                <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                  <div className="h-[3px] w-full overflow-hidden bg-white/15">
                    <div
                      style={{ width: `${atkRatio}%` }}
                      className={`h-full ${
                        tier === 'RARE'
                          ? 'bg-[#FF4D00]'
                          : tier === 'EPIQUE'
                            ? 'bg-gradient-to-r from-[#818CF8] to-[#C4B5FD]'
                            : tier === 'LEGENDAIRE'
                              ? 'bg-gradient-to-r from-[#D4AF37] to-[#FDE047]'
                              : 'bg-gradient-to-r from-[#FDE047] via-white to-[#C6FF00]'
                      }`}
                    />
                  </div>
                  <div className="h-[3px] w-full overflow-hidden bg-white/15">
                    <div
                      style={{ width: `${defRatio}%` }}
                      className={`h-full ${
                        tier === 'RARE'
                          ? 'bg-[#EAE6DC]'
                          : tier === 'EPIQUE'
                            ? 'bg-gradient-to-r from-[#38BDF8] to-[#93C5FD]'
                            : 'bg-gradient-to-r from-[#84CC16] to-[#C6FF00]'
                      }`}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Couche finale Glare / Clearcoat Spéculaire (03, 04, 05) */}
          {!locked &&
            (tier === 'EPIQUE' || tier === 'LEGENDAIRE' || tier === 'MYTHIQUE') && (
              <div
                aria-hidden="true"
                style={
                  tier === 'MYTHIQUE'
                    ? { transform: 'translateZ(20px)' }
                    : undefined
                }
                className={`pointer-events-none absolute inset-0 z-30 overflow-hidden ${outerRadius}`}
              >
                <div className="holo-glare-sharp" />
              </div>
            )}
        </div>

        {/* =====================================================
            FACE ARRIÈRE (VERSO) — UNIQUE + HOLO SUR 04 & 05
           ===================================================== */}
        <div
          style={{
            transform: `rotateY(180deg) translateZ(${halfDepth}px)`,
          }}
          className={`backface-hidden absolute inset-0 overflow-hidden ${outerShellClass}`}
        >
          {/* Reflet holo subtil sur le verso des cartes Luxe 04 & 05 */}
          {!locked && tier === 'LEGENDAIRE' && (
            <div aria-hidden="true" className="holo-legendary-foil z-10 opacity-45" />
          )}
          {!locked && tier === 'MYTHIQUE' && (
            <>
              <div aria-hidden="true" className="holo-mythic-foil z-10 opacity-55" />
              <div aria-hidden="true" className="holo-mythic-cosmos z-10 opacity-60" />
            </>
          )}

          <div
            className={`relative z-20 flex h-full flex-col justify-between p-4 ${
              tier === 'COMMUN'
                ? 'border border-dashed border-[#2C241B]/75 bg-[#BFA886]/35 text-[#221B14]'
                : tier === 'RARE'
                  ? 'border border-[#111215]/35 bg-[#F2EEE5]/78 text-[#111215]'
                  : tier === 'EPIQUE'
                    ? 'border border-[#94A3B8]/35 bg-[#0D0F14]/72 text-[#E2E8F0]'
                    : tier === 'LEGENDAIRE'
                      ? 'rounded-[5px] border border-[#E4B84D]/55 bg-[#090A0E]/72 text-[#FFF7E0]'
                      : 'stage5-obsidian-slab rounded-[9px] border border-[#FDE047]/65 text-white'
            }`}
          >
            <div className="flex items-center justify-between border-b border-current/25 pb-2 font-mono text-[9px] font-bold uppercase">
              <span>OUGH // HANGAR 04</span>
              <span>ÉTAPE {stageMeta.stepNumber}/05</span>
            </div>

            <div className="my-auto flex flex-col items-center text-center">
              <div
                className={`flex h-28 w-28 flex-col items-center justify-center ${
                  tier === 'COMMUN'
                    ? '-rotate-2 border-2 border-dashed border-[#241C14] bg-[#C9B493]/75'
                    : tier === 'RARE'
                      ? 'border-2 border-[#111215] bg-white shadow-[4px_4px_0px_#111215]'
                      : tier === 'EPIQUE'
                        ? 'alu-brushed clip-chamfer-sm border border-[#0B0C0E] text-[#0B0C0E] shadow-xl'
                        : tier === 'LEGENDAIRE'
                          ? 'rounded-full border-2 border-[#E4B84D] bg-black/90 shadow-[0_0_28px_rgba(228,184,77,0.5)]'
                          : 'rounded-full border-2 border-[#FDE047] bg-black/90 shadow-[0_0_38px_rgba(253,224,71,0.7)]'
                }`}
              >
                {tier === 'MYTHIQUE' && (
                  <Crown className="mb-1 h-5 w-5 text-[#FDE047]" />
                )}
                <span className="font-display text-2xl font-bold tracking-tight uppercase">
                  OUGH
                </span>
                <span className="mt-0.5 font-mono text-[8px] font-bold tracking-widest opacity-75">
                  ED. 305
                </span>
              </div>

              <div className="mt-4 font-mono text-[10px] font-bold tracking-widest uppercase">
                {stageMeta.luxuryIndex}
              </div>
              <p className="mt-1 max-w-[205px] font-mono text-[8.5px] leading-relaxed opacity-75">
                {stageMeta.materialSpec}
              </p>
            </div>

            <div className="border-t border-current/25 pt-2.5">
              <div className="flex items-center justify-between font-mono text-[8.5px] font-bold uppercase">
                <span>MATRICULE</span>
                <span>{displaySerial}</span>
              </div>
              <div className="mt-1 flex items-center justify-between font-mono text-[8px] opacity-75 uppercase">
                <span>POIDS: {stageMeta.weightGrams}</span>
                <span>ÉPAISSEUR: {depthPx}MM-EQ</span>
              </div>
              <div className="mt-2 flex h-3 w-full items-stretch gap-[2px] opacity-65">
                {[3, 1, 2, 1, 4, 1, 2, 3, 1, 2, 1, 3, 2, 1, 4, 1, 2, 2, 1, 3].map(
                  (w, i) => (
                    <span
                      key={i}
                      style={{ flexGrow: w }}
                      className="bg-current"
                    />
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});
