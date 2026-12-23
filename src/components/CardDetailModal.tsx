import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, Factory, Hash, Layers, X } from 'lucide-react';
import {
  FACTORY_STAGE_META,
  RARITIES,
  formatCardSerial,
  getRarityDisplayLabel,
  normalizeRarity,
  type InspectableCard,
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

  const tier = normalizeRarity(card.rarity);
  const stageMeta = FACTORY_STAGE_META[tier];
  const rarityLabel = getRarityDisplayLabel(tier);

  const rarityBadgeClass =
    tier === 'MYTHIQUE'
      ? 'stage5-mythic-rim text-[#111215]'
      : tier === 'LEGENDAIRE'
        ? 'bg-[#C6FF00] text-[#111215]'
        : tier === 'EPIQUE'
          ? 'bg-[#312E81] text-white'
          : tier === 'RARE'
            ? 'bg-[#FF4500] text-white'
            : 'stage1-kraft text-[#1F1B16] border-dashed';

  const chamberAuraClass =
    tier === 'MYTHIQUE'
      ? 'bg-[#FDE047]/25'
      : tier === 'LEGENDAIRE'
        ? 'bg-[#C6FF00]/25'
        : tier === 'EPIQUE'
          ? 'bg-[#818CF8]/20'
          : tier === 'RARE'
            ? 'bg-[#FF4500]/15'
            : 'bg-transparent';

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
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/85 p-4"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 10 }}
          transition={{ duration: 0.18 }}
          onClick={(e) => e.stopPropagation()}
          className="relative my-auto w-full max-w-4xl border-2 border-carbon bg-[#D6D3CB] text-carbon shadow-brutal-lg"
        >
          <div className="flex items-center justify-between border-b-2 border-carbon bg-[#16181B] px-5 py-3 text-[#D6D3CB]">
            <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase">
              <HypeStar className="h-4 w-4 text-[#9EA4AC]" />
              <span>
                CONTRÔLE FINITION // ÉTAPE {stageMeta.stepNumber}/05 —{' '}
                {rarityLabel}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer la fiche"
              className="flex h-8 w-8 cursor-pointer items-center justify-center border border-concrete/40 bg-[#23262B] text-[#D6D3CB] transition-colors hover:bg-signal hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 p-6 md:grid-cols-12 md:p-8">
            {/* Colonne Gauche : Rendu de la carte avec sa finition d'étape */}
            <div className="relative flex flex-col items-center justify-center overflow-hidden border-2 border-carbon bg-carbon-grid p-6 md:col-span-5">
              <div
                className={`pointer-events-none absolute h-56 w-56 rounded-full blur-3xl ${chamberAuraClass}`}
              />

              <HugoCard
                name={card.name}
                category={card.category}
                rarity={tier}
                imageUrl={card.imageUrl}
                atk={card.atk}
                def={card.def}
                tag={card.tag ?? undefined}
                mintNumber={card.mintNumber}
                serialPrefix={card.serialPrefix}
                maxSupply={card.maxSupply}
                serial={card.serial}
                ownedCount={card.ownedCount}
                interactiveTilt
              />

              <p className="mt-4 text-center font-mono text-[10px] text-concrete uppercase">
                {tier === 'COMMUN'
                  ? 'ÉTAPE 01 : PLANCHE KRAFT NON DÉCOUPÉE'
                  : tier === 'RARE'
                    ? 'ÉTAPE 02 : TIRAGE OFFSET CALIBRÉ CMJN'
                    : 'SURVOLE LA CARTE POUR TESTER SA FINITION'}
              </p>
            </div>

            {/* Colonne Droite : Chaîne de production 01→05 & Cotes */}
            <div className="flex flex-col justify-between md:col-span-7">
              <div>
                {/* Stepper visuel de la chaîne de production (01 → 05) */}
                <div className="mb-4 border-2 border-carbon bg-[#E2E0D8] p-3">
                  <div className="mb-2 flex items-center justify-between font-mono text-[10px] font-bold uppercase">
                    <span className="inline-flex items-center gap-1.5">
                      <Factory className="h-3.5 w-3.5" />
                      CHAÎNE DE FABRICATION USINE
                    </span>
                    <span className="text-concrete">
                      ÉTAPE {stageMeta.stepNumber} SUR 05
                    </span>
                  </div>

                  <div className="grid grid-cols-5 gap-1.5 font-mono text-[10px] font-bold">
                    {RARITIES.map((r) => {
                      const meta = FACTORY_STAGE_META[r];
                      const isCurrent = r === tier;
                      const isPassed =
                        Number(meta.stepNumber) < Number(stageMeta.stepNumber);

                      return (
                        <div
                          key={r}
                          className={`border border-carbon px-1.5 py-1 text-center transition-colors ${
                            isCurrent
                              ? r === 'MYTHIQUE'
                                ? 'stage5-mythic-rim text-[#111215]'
                                : r === 'LEGENDAIRE'
                                  ? 'bg-[#C6FF00] text-[#111215]'
                                  : r === 'EPIQUE'
                                    ? 'bg-[#181A1F] text-white'
                                    : r === 'RARE'
                                      ? 'bg-[#FF4500] text-white'
                                      : 'stage1-kraft text-[#1F1B16]'
                              : isPassed
                                ? 'bg-carbon text-[#D6D3CB]'
                                : 'bg-[#D6D3CB] text-concrete opacity-60'
                          }`}
                        >
                          <div>{meta.stepNumber}</div>
                          <div className="truncate text-[8px]">
                            {getRarityDisplayLabel(r)}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-2.5 border-t border-carbon/20 pt-2 font-mono text-[11px]">
                    <div className="font-bold text-carbon uppercase">
                      {stageMeta.stageTitle}
                    </div>
                    <div className="text-[10px] text-concrete">
                      {stageMeta.materialSpec}
                    </div>
                  </div>
                </div>

                {/* Badges */}
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span
                    className={`border border-carbon px-2.5 py-0.5 font-mono text-xs font-bold uppercase ${rarityBadgeClass}`}
                  >
                    {rarityLabel}
                  </span>
                  <span className="woven-label border border-carbon px-2.5 py-0.5 font-mono text-xs font-bold uppercase">
                    {card.category}
                  </span>
                  {card.tag && (
                    <span className="border border-carbon bg-[#111215] px-2.5 py-0.5 font-mono text-xs font-bold text-[#F5F3EC] uppercase">
                      {card.tag}
                    </span>
                  )}
                </div>

                <h2 className="font-display text-3xl font-bold tracking-tight uppercase sm:text-4xl">
                  {card.name}
                </h2>

                <div className="mt-3 grid grid-cols-2 border-2 border-carbon bg-[#E2E0D8]">
                  <div className="border-r-2 border-carbon p-3">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold text-concrete uppercase">
                      <Hash className="h-3.5 w-3.5 text-carbon" />
                      {typeof card.mintNumber === 'number'
                        ? 'MINT NUMBER'
                        : 'RÉFÉRENCE SÉRIE'}
                    </div>
                    <div className="mt-1 font-mono text-lg font-bold text-carbon">
                      {formattedSerial}
                    </div>
                  </div>

                  <div className="p-3">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold text-concrete uppercase">
                      {formattedDate ? (
                        <>
                          <Calendar className="h-3.5 w-3.5 text-carbon" />
                          OBTENUE LE
                        </>
                      ) : (
                        <>
                          <Layers className="h-3.5 w-3.5 text-carbon" />
                          TIRAGE MAX
                        </>
                      )}
                    </div>
                    <div className="mt-1 font-mono text-sm font-bold text-carbon uppercase">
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
                  <div className="mt-3 border-2 border-carbon bg-[#C8C5BC] p-3">
                    <div className="mb-1.5 font-mono text-[10px] font-bold uppercase">
                      EXEMPLAIRES EN STOCK ({card.allMints.length}) :
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {card.allMints.map((mint) => (
                        <span
                          key={mint}
                          className="border border-carbon bg-[#E2E0D8] px-2 py-0.5 font-mono text-xs font-bold"
                        >
                          #{String(mint).padStart(3, '0')}
                          {card.maxSupply ? `/${card.maxSupply}` : ''}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Jauges ATK / DEF sur 120 */}
                <div className="mt-4 space-y-2.5 border-2 border-carbon bg-[#16181B] p-3.5 text-[#D6D3CB]">
                  <div>
                    <div className="mb-1 flex items-center justify-between font-mono text-xs font-bold">
                      <span>ATTAQUE (ATK)</span>
                      <span className="text-[#C6FF00]">
                        {card.atk} / {MAX_STAT_VALUE}
                      </span>
                    </div>
                    <div className="h-2 w-full border border-white/20 bg-white/5">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${atkPercent}%` }}
                        transition={{ duration: 0.45, ease: 'easeOut' }}
                        className="h-full bg-[#C6FF00]"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between font-mono text-xs font-bold">
                      <span>DÉFENSE (DEF)</span>
                      <span className="text-[#FF4500]">
                        {card.def} / {MAX_STAT_VALUE}
                      </span>
                    </div>
                    <div className="h-2 w-full border border-white/20 bg-white/5">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${defPercent}%` }}
                        transition={{ duration: 0.45, ease: 'easeOut', delay: 0.06 }}
                        className="h-full bg-[#FF4500]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-carbon/25 pt-3.5">
                <div className="flex items-center gap-3">
                  <CertifiedStamp className="h-12 w-12 shrink-0" />
                  <div className="font-mono text-[10px] leading-relaxed text-concrete uppercase">
                    <div className="font-bold text-carbon">
                      {stageMeta.qcStatus}
                    </div>
                    <div>THE REAL HUGOS — EDITION 305</div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="alu-brushed cursor-pointer border-2 border-carbon px-4 py-2 font-mono text-xs font-bold text-carbon uppercase shadow-brutal-sm"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
