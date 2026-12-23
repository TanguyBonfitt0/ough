import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Calendar,
  Compass,
  Factory,
  Hash,
  Layers,
  Move3d,
  Orbit,
  RotateCcw,
  RotateCw,
  Scale,
  X,
} from 'lucide-react';
import {
  FACTORY_STAGE_META,
  RARITIES,
  formatCardSerial,
  getRarityDisplayLabel,
  normalizeRarity,
  type InspectableCard,
  type Rarity,
} from '../types/card';
import { CertifiedStamp, HypeStar } from './BrandElements';
import { HugoCard } from './HugoCard';

interface CardDetailModalProps {
  card: InspectableCard | null;
  onClose: () => void;
}

const MAX_STAT_VALUE = 120;

export function CardDetailModal({ card, onClose }: CardDetailModalProps) {
  if (!card) return null;

  const cardKey = `${card.id ?? card.name}-${card.mintNumber ?? card.serial ?? 'preview'}`;
  return <CardDetailDialog key={cardKey} card={card} onClose={onClose} />;
}

function CardDetailDialog({
  card,
  onClose,
}: {
  card: InspectableCard;
  onClose: () => void;
}) {
  const [previewTier, setPreviewTier] = useState<Rarity | null>(null);
  const [flipped, setFlipped] = useState<boolean>(false);
  const [autoOrbit, setAutoOrbit] = useState<boolean>(false);
  const [resetSignal, setResetSignal] = useState<number>(0);

  const actualTier = normalizeRarity(card.rarity);
  const activeTier = previewTier ?? actualTier;
  const isSimulating = previewTier !== null && previewTier !== actualTier;

  const formattedSerial = formatCardSerial({
    mintNumber: card.mintNumber,
    serialPrefix: card.serialPrefix,
    maxSupply: card.maxSupply,
    fallbackSerial: card.serial,
  });

  const formattedDate = card.obtainedAt
    ? new Date(card.obtainedAt).toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : null;

  const stageMeta = FACTORY_STAGE_META[activeTier];
  const rarityLabel = getRarityDisplayLabel(activeTier);

  const rarityBadgeClass =
    activeTier === 'MYTHIQUE'
      ? 'stage5-mythic-rim text-[#0B0C0E]'
      : activeTier === 'LEGENDAIRE'
        ? 'brass-brushed text-[#0B0C0E]'
        : activeTier === 'EPIQUE'
          ? 'bg-[#312E81] text-white border-[#818CF8]/60'
          : activeTier === 'RARE'
            ? 'bg-[#FF4D00] text-white'
            : 'stage1-kraft text-[#1F1913] border-dashed';

  const chamberAuraStyle =
    activeTier === 'MYTHIQUE'
      ? 'radial-gradient(circle, rgba(253,224,71,0.34) 0%, rgba(198,255,0,0.16) 45%, transparent 72%)'
      : activeTier === 'LEGENDAIRE'
        ? 'radial-gradient(circle, rgba(228,184,77,0.3) 0%, rgba(198,255,0,0.12) 45%, transparent 72%)'
        : activeTier === 'EPIQUE'
          ? 'radial-gradient(circle, rgba(148,163,184,0.24) 0%, rgba(129,140,248,0.14) 45%, transparent 72%)'
          : activeTier === 'RARE'
            ? 'radial-gradient(circle, rgba(255,77,0,0.22) 0%, transparent 68%)'
            : 'radial-gradient(circle, rgba(191,168,134,0.14) 0%, transparent 65%)';

  const atkPercent = Math.min(
    100,
    Math.max(4, Math.round((card.atk / MAX_STAT_VALUE) * 100))
  );
  const defPercent = Math.min(
    100,
    Math.max(4, Math.round((card.def / MAX_STAT_VALUE) * 100))
  );

  return (
    <AnimatePresence>
      <motion.div
        key="card-detail-backdrop"
        role="dialog"
        aria-modal="true"
        aria-label={`Inspection 3D ${card.name}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/88 p-4 backdrop-blur-xs"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => e.stopPropagation()}
          className="relative my-auto w-full max-w-5xl border border-white/20 bg-[#111317] text-[#EAE6DC] shadow-[0_32px_90px_rgba(0,0,0,0.9)]"
        >
          {/* Micro bande signalétique industrielle */}
          <div className="hazard-stripe-micro h-1.5 w-full" />

          {/* Barre de commande supérieure */}
          <div className="flex items-center justify-between border-b border-white/15 bg-[#0B0C0F] px-5 py-3.5">
            <div className="flex flex-wrap items-center gap-2.5 font-mono text-[11px] font-bold tracking-wider uppercase">
              <HypeStar className="h-4 w-4 text-[#FF4D00]" />
              <span className="text-white">
                CHAMBRE D’INSPECTION 3D // ÉTAPE {stageMeta.stepNumber}/05 —{' '}
                {rarityLabel}
              </span>
              {isSimulating && (
                <span className="border border-[#FF4D00] bg-[#FF4D00]/15 px-2 py-0.5 text-[9.5px] text-[#FF6A1A]">
                  SIMULATION MATIÈRE
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer la chambre 3D"
              className="flex h-8 w-8 cursor-pointer items-center justify-center border border-white/20 bg-[#1A1D24] text-[#EAE6DC] transition-colors hover:border-[#FF4D00] hover:bg-[#FF4D00] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 p-5 md:grid-cols-12 md:p-7">
            {/* =====================================================
                COLONNE GAUCHE : CHAMBRE 3D MANIPULABLE 360°
               ===================================================== */}
            <div className="relative flex flex-col items-center justify-between overflow-hidden border border-white/15 bg-carbon-grid p-6 md:col-span-5">
              {/* Coordonnées HUD de la chambre 3D */}
              <div className="pointer-events-none flex w-full items-center justify-between font-mono text-[9px] text-concrete uppercase">
                <span className="inline-flex items-center gap-1">
                  <Move3d className="h-3 w-3 text-[#FF4D00]" />
                  GLISSER POUR PIVOTER 360°
                </span>
                <span>ÉPAISSEUR: {stageMeta.thicknessPx}MM-EQ</span>
              </div>

              {/* Halo directionnel calibré sur le niveau d'évolution */}
              <div
                style={{ background: chamberAuraStyle }}
                className="pointer-events-none absolute top-1/2 left-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl transition-all duration-500"
              />

              {/* Carte 3D Manipulable avec tranches extrudées & verso */}
              <div className="relative z-10 my-6 flex items-center justify-center">
                <HugoCard
                  name={card.name}
                  category={card.category}
                  rarity={activeTier}
                  imageUrl={card.imageUrl}
                  atk={card.atk}
                  def={card.def}
                  tag={card.tag ?? undefined}
                  mintNumber={card.mintNumber}
                  serialPrefix={card.serialPrefix}
                  maxSupply={card.maxSupply}
                  serial={card.serial}
                  ownedCount={card.ownedCount}
                  manipulable3D
                  flipped={flipped}
                  autoOrbit={autoOrbit}
                  resetSignal={resetSignal}
                />
              </div>

              {/* Console de pilotage 3D */}
              <div className="relative z-20 flex w-full flex-wrap items-center justify-center gap-2 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setAutoOrbit(false);
                    setFlipped((v) => !v);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 border border-white/20 bg-[#171A21] px-3 py-1.5 font-mono text-[10px] font-bold text-[#EAE6DC] uppercase transition-colors hover:border-[#FF4D00] hover:text-white"
                >
                  <RotateCw className="h-3.5 w-3.5 text-[#FF4D00]" />
                  {flipped ? 'Voir Recto' : 'Voir Verso'}
                </button>

                <button
                  type="button"
                  onClick={() => setAutoOrbit((v) => !v)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 border px-3 py-1.5 font-mono text-[10px] font-bold uppercase transition-colors ${
                    autoOrbit
                      ? 'border-[#C6FF00] bg-[#C6FF00]/15 text-[#C6FF00]'
                      : 'border-white/20 bg-[#171A21] text-[#EAE6DC] hover:border-white/50'
                  }`}
                >
                  <Orbit className="h-3.5 w-3.5" />
                  {autoOrbit ? 'Orbite Active' : 'Auto-Orbite'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setFlipped(false);
                    setAutoOrbit(false);
                    setResetSignal((n) => n + 1);
                  }}
                  title="Réinitialiser l'angle 3D"
                  className="inline-flex cursor-pointer items-center gap-1 border border-white/15 bg-[#12141A] px-2.5 py-1.5 font-mono text-[10px] font-bold text-concrete uppercase transition-colors hover:border-white/40 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>
            </div>

            {/* =====================================================
                COLONNE DROITE : SIMULATEUR D'ÉVOLUTION 01→05 & SPECS
               ===================================================== */}
            <div className="flex flex-col justify-between md:col-span-7">
              <div>
                {/* Stepper interactif : cliquer pour comparer du Précaire (01) au Luxe (05) */}
                <div className="mb-5 border border-white/15 bg-[#161920] p-3.5">
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] font-bold uppercase">
                    <span className="inline-flex items-center gap-1.5 text-white">
                      <Factory className="h-3.5 w-3.5 text-[#FF4D00]" />
                      CHAÎNE D’ÉVOLUTION MATÉRIELLE (CLIQUER POUR COMPARER)
                    </span>
                    {isSimulating ? (
                      <button
                        type="button"
                        onClick={() => setPreviewTier(null)}
                        className="cursor-pointer border border-[#FF4D00]/60 bg-[#FF4D00]/15 px-2 py-0.5 text-[9.5px] text-[#FF6A1A] hover:bg-[#FF4D00] hover:text-white"
                      >
                        Revenir à {getRarityDisplayLabel(actualTier)}
                      </button>
                    ) : (
                      <span className="text-concrete">
                        {stageMeta.luxuryIndex}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-5 gap-1.5 font-mono text-[10px] font-bold">
                    {RARITIES.map((r) => {
                      const meta = FACTORY_STAGE_META[r];
                      const isActive = r === activeTier;
                      const isOriginal = r === actualTier;

                      return (
                        <button
                          key={r}
                          type="button"
                          onClick={() =>
                            setPreviewTier(r === actualTier ? null : r)
                          }
                          className={`relative cursor-pointer border px-1.5 py-2 text-center transition-all ${
                            isActive
                              ? r === 'MYTHIQUE'
                                ? 'stage5-mythic-rim border-white text-[#0B0C0E] shadow-[0_0_16px_rgba(253,224,71,0.45)]'
                                : r === 'LEGENDAIRE'
                                  ? 'brass-brushed border-[#FDE047] text-[#0B0C0E]'
                                  : r === 'EPIQUE'
                                    ? 'stage3-anodized-steel border-[#94A3B8] text-white'
                                    : r === 'RARE'
                                      ? 'border-white bg-[#FF4D00] text-white'
                                      : 'stage1-kraft border-dashed border-[#241C14] text-[#241C14]'
                              : 'border-white/12 bg-[#0E1014] text-concrete hover:border-white/35 hover:text-white'
                          }`}
                        >
                          {isOriginal && (
                            <span
                              title="Rareté d'origine de cette carte"
                              className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-[#C6FF00]"
                            />
                          )}
                          <div className="text-[11px]">{meta.stepNumber}</div>
                          <div className="truncate text-[8px]">
                            {getRarityDisplayLabel(r)}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5 font-mono text-[11px]">
                    <div>
                      <div className="font-bold text-white uppercase">
                        {stageMeta.stageTitle}
                      </div>
                      <div className="text-[10px] text-concrete">
                        {stageMeta.materialSpec}
                      </div>
                    </div>
                    <div className="inline-flex items-center gap-1.5 border border-white/15 bg-[#0D0F13] px-2.5 py-1 text-[10px] text-[#EAE6DC]">
                      <Scale className="h-3 w-3 text-[#E4B84D]" />
                      {stageMeta.weightGrams}
                    </div>
                  </div>
                </div>

                {/* Badges & Titre */}
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span
                    className={`border border-white/25 px-2.5 py-0.5 font-mono text-xs font-bold uppercase ${rarityBadgeClass}`}
                  >
                    {rarityLabel}
                  </span>
                  <span className="woven-label border border-white/15 px-2.5 py-0.5 font-mono text-xs font-bold text-[#EAE6DC] uppercase">
                    {card.category}
                  </span>
                  {card.tag && (
                    <span className="border border-white/20 bg-[#0A0B0E] px-2.5 py-0.5 font-mono text-xs font-bold text-[#EAE6DC] uppercase">
                      {card.tag}
                    </span>
                  )}
                </div>

                <h2 className="font-display text-3xl font-bold tracking-tight text-white uppercase sm:text-4xl">
                  {card.name}
                </h2>

                {/* Fiche technique matricule / tirage */}
                <div className="mt-3 grid grid-cols-2 border border-white/15 bg-[#161920]">
                  <div className="border-r border-white/15 p-3">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold text-concrete uppercase">
                      <Hash className="h-3.5 w-3.5 text-[#FF4D00]" />
                      {typeof card.mintNumber === 'number'
                        ? 'MINT NUMBER'
                        : 'RÉFÉRENCE SÉRIE'}
                    </div>
                    <div className="mt-1 font-mono text-lg font-bold text-white">
                      {formattedSerial}
                    </div>
                  </div>

                  <div className="p-3">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold text-concrete uppercase">
                      {formattedDate ? (
                        <>
                          <Calendar className="h-3.5 w-3.5 text-[#FF4D00]" />
                          OBTENUE LE
                        </>
                      ) : (
                        <>
                          <Layers className="h-3.5 w-3.5 text-[#FF4D00]" />
                          TIRAGE MAX
                        </>
                      )}
                    </div>
                    <div className="mt-1 font-mono text-sm font-bold text-white uppercase">
                      {formattedDate
                        ? formattedDate
                        : card.maxSupply === 1
                          ? 'MASTER UNIQUE (1/1)'
                          : card.maxSupply
                            ? `${card.maxSupply} EX.`
                            : 'PLANCHE CONTINUE'}
                    </div>
                  </div>
                </div>

                {card.allMints && card.allMints.length > 1 && (
                  <div className="mt-3 border border-white/15 bg-[#12141A] p-3">
                    <div className="mb-1.5 font-mono text-[10px] font-bold text-concrete uppercase">
                      EXEMPLAIRES EN STOCK ({card.allMints.length}) :
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {card.allMints.map((mint) => (
                        <span
                          key={mint}
                          className="border border-white/20 bg-[#1B1F28] px-2 py-0.5 font-mono text-xs font-bold text-white"
                        >
                          #{String(mint).padStart(3, '0')}
                          {card.maxSupply ? `/${card.maxSupply}` : ''}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Jauges ATK / DEF télémétriques */}
                <div className="mt-4 space-y-2.5 border border-white/15 bg-[#0B0C0F] p-3.5">
                  <div>
                    <div className="mb-1 flex items-center justify-between font-mono text-xs font-bold">
                      <span className="text-[#EAE6DC]">ATTAQUE (ATK)</span>
                      <span className="text-[#C6FF00]">
                        {card.atk} / {MAX_STAT_VALUE}
                      </span>
                    </div>
                    <div className="h-2 w-full border border-white/15 bg-white/5">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${atkPercent}%` }}
                        transition={{ duration: 0.45, ease: 'easeOut' }}
                        className="h-full bg-gradient-to-r from-[#84CC16] to-[#C6FF00]"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between font-mono text-xs font-bold">
                      <span className="text-[#EAE6DC]">DÉFENSE (DEF)</span>
                      <span className="text-[#FF6A1A]">
                        {card.def} / {MAX_STAT_VALUE}
                      </span>
                    </div>
                    <div className="h-2 w-full border border-white/15 bg-white/5">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${defPercent}%` }}
                        transition={{
                          duration: 0.45,
                          ease: 'easeOut',
                          delay: 0.06,
                        }}
                        className="h-full bg-gradient-to-r from-[#FF4D00] to-[#F59E0B]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-3.5">
                <div className="flex items-center gap-3">
                  <CertifiedStamp light className="h-12 w-12 shrink-0" />
                  <div className="font-mono text-[10px] leading-relaxed text-concrete uppercase">
                    <div className="font-bold text-[#EAE6DC]">
                      {stageMeta.qcStatus}
                    </div>
                    <div className="inline-flex items-center gap-1.5">
                      <Compass className="h-3 w-3 text-[#FF4D00]" />
                      HANGAR 04 // EDITION 305
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="alu-brushed cursor-pointer border-2 border-[#08090B] px-5 py-2 font-mono text-xs font-bold text-[#0B0C0E] uppercase shadow-brutal-sm transition-transform hover:-translate-y-0.5"
                >
                  Fermer la chambre
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
