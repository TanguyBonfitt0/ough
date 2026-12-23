interface HypeStarProps {
  className?: string;
}

/** Mire de calibrage / rivet usiné (architecture industrielle) */
export function HypeStar({ className = 'h-4 w-4' }: HypeStarProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="7" />
      <line x1="12" y1="2" x2="12" y2="22" />
      <line x1="2" y1="12" x2="22" y2="12" />
    </svg>
  );
}

/** Symbole technique de pile d'unités brutes sous presse */
export function CardsFanIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      aria-hidden="true"
      className={className}
    >
      <rect x="5" y="8" width="16" height="20" fill="currentColor" fillOpacity="0.15" />
      <rect x="8" y="6" width="16" height="20" fill="currentColor" fillOpacity="0.3" />
      <rect x="11" y="4" width="16" height="20" />
      <line x1="14" y1="10" x2="24" y2="10" />
      <line x1="14" y1="14" x2="21" y2="14" />
    </svg>
  );
}

interface OughLogoProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
}

/** Plaque signalétique rivée en aluminium brut poinçonné (style hangar / rooftop) */
export function OughLogo({
  variant = 'light',
  size = 'md',
  showSubtitle = false,
}: OughLogoProps) {
  const isLight = variant === 'light';

  const sizeClasses = {
    sm: 'text-xl sm:text-2xl px-2.5 py-1',
    md: 'text-2xl sm:text-3xl px-3.5 py-1.5',
    lg: 'text-4xl sm:text-5xl px-4 py-2',
  }[size];

  return (
    <div className="inline-flex flex-col select-none">
      <div className="inline-flex items-stretch border border-white/25 shadow-[3px_3px_0px_#050608]">
        {/* Plaque aluminium poinçonnée */}
        <div
          className={`alu-brushed relative inline-flex items-center gap-2 font-display font-bold tracking-tight text-[#0B0C0E] uppercase ${sizeClasses}`}
        >
          {/* 4 micro-rivets d'angle */}
          <span className="absolute top-1 left-1 h-1 w-1 rounded-full bg-black/65" />
          <span className="absolute top-1 right-1 h-1 w-1 rounded-full bg-black/65" />
          <span className="absolute bottom-1 left-1 h-1 w-1 rounded-full bg-black/65" />
          <span className="absolute right-1 bottom-1 h-1 w-1 rounded-full bg-black/65" />

          <span>OUGH</span>
        </div>

        {/* Cartouche matricule hangar */}
        <div
          className={`flex flex-col justify-center border-l border-black/80 px-2 font-mono text-[9px] leading-tight font-bold uppercase ${
            isLight
              ? 'bg-[#121419] text-[#EAE6DC]'
              : 'bg-[#0B0C0F] text-[#EAE6DC]'
          }`}
        >
          <span className="text-[#FF4D00]">HGR.04</span>
          <span className="text-concrete">ED.305</span>
        </div>
      </div>

      {showSubtitle && (
        <span
          className={`mt-1.5 font-mono text-[10px] font-bold tracking-widest uppercase ${
            isLight ? 'text-concrete' : 'text-[#8A8F99]'
          }`}
        >
          ROOFTOP LAB // DU CARTON BRUT AU MONOLITHE 1/1
        </span>
      )}
    </div>
  );
}

/** Tampon technique de contrôle qualité d'usine */
export function CertifiedStamp({
  className = 'h-28 w-28',
  spin = false,
  light = true,
}: {
  className?: string;
  spin?: boolean;
  light?: boolean;
}) {
  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
    >
      <svg
        viewBox="0 0 140 140"
        className={`h-full w-full ${
          spin ? 'animate-[spin_36s_linear_infinite]' : ''
        } ${light ? 'text-[#B8BCC2]' : 'text-[#111215]'}`}
      >
        <defs>
          <path
            id="ough-factory-circle"
            d="M 70, 70 m -47, 0 a 47,47 0 1,1 94,0 a 47,47 0 1,1 -94,0"
          />
        </defs>

        <circle
          cx="70"
          cy="70"
          r="63"
          fill={light ? '#111317' : '#D6D3CB'}
          stroke="currentColor"
          strokeWidth="2"
        />
        <circle
          cx="70"
          cy="70"
          r="58"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="3 3"
        />
        <circle
          cx="70"
          cy="70"
          r="35"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        />

        <text
          fill="currentColor"
          fontSize="8.8"
          fontWeight="700"
          fontFamily="Space Mono, monospace"
          letterSpacing="2.0"
        >
          <textPath href="#ough-factory-circle" startOffset="0%">
            HANGAR 04 • CONTROLE QUALITE • LOT 01 •
          </textPath>
        </text>
      </svg>

      <div
        className={`absolute flex h-12 w-12 flex-col items-center justify-center border ${
          light
            ? 'border-white/25 bg-[#191C22] text-[#EAE6DC]'
            : 'border-carbon bg-carbon text-[#EAE6DC]'
        }`}
      >
        <span className="font-mono text-[9px] leading-none font-bold text-[#FF4D00]">
          AL
        </span>
        <span className="mt-0.5 font-mono text-[8px] leading-none text-concrete">
          120µ
        </span>
      </div>
    </div>
  );
}

/** Plaque signalétique métal rivée (caractéristiques physiques hangar) */
export function WorldwideStamp({ className = '' }: { className?: string }) {
  return (
    <div
      className={`alu-brushed inline-flex flex-col justify-between border-2 border-[#08090B] px-3.5 py-2.5 font-mono text-[#0B0C0E] shadow-brutal-sm select-none ${className}`}
    >
      <div className="flex items-center justify-between gap-4 border-b border-black/35 pb-1 text-[9px] font-bold uppercase">
        <span>SPEC // HANGAR 04</span>
        <span>N°305</span>
      </div>
      <div className="my-1.5 text-xs font-bold tracking-wider uppercase">
        ALUMINIUM LAMINÉ 120µm
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-black/35 pt-1 text-[9px] font-bold uppercase">
        <span>ROOFTOP DECK</span>
        <span>5 MATIÈRES 3D</span>
      </div>
    </div>
  );
}

/** Plaquettes de marquage industriel brut */
export function MicroStampsRow({ dark = true }: { dark?: boolean }) {
  const cellStyle = dark
    ? 'border-white/15 bg-[#121419]/90 text-[#EAE6DC]'
    : 'border-white/20 bg-[#1B1E24] text-[#EAE6DC]';

  return (
    <div className="inline-flex flex-wrap items-center gap-0 border border-white/15 font-mono text-[10px] font-bold uppercase select-none">
      <div className={`border-r px-3 py-1.5 ${cellStyle}`}>
        SECTEUR <span className="text-[#FF4D00]">// HANGAR 04</span>
      </div>
      <div className={`border-r px-3 py-1.5 ${cellStyle}`}>
        MAT <span className="text-concrete">// KRAFT → OBSIDIENNE</span>
      </div>
      <div className={`px-3 py-1.5 ${cellStyle}`}>
        RENDU <span className="text-[#C6FF00]">// 3D MANIPULABLE</span>
      </div>
    </div>
  );
}
