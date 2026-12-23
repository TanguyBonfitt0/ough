import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Eye,
  Layers,
  Lock,
  PackageOpen,
  RotateCcw,
  Scissors,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { getCatalogCards } from '../lib/catalogCache';
import {
  createRateLimiter,
  sanitizePulledCard,
  toSafeUserError,
} from '../lib/security';
import { Link } from '../lib/router';
import { useAuth } from '../context/AuthContext';
import {
  FACTORY_STAGE_META,
  RARITY_RANK,
  normalizeRarity,
  type InspectableCard,
  type PulledCard,
  type Rarity,
} from '../types/card';
import { BoosterPack } from '../components/BoosterPack';
import { CardDetailModal } from '../components/CardDetailModal';
import { HugoCard } from '../components/HugoCard';

type PackStage = 'sealed' | 'ripping' | 'emerging' | 'revealing';

interface StageVisualConfig {
  emergingCardClass: string;
  backBorderClass: string;
  revealFlashGradient: string;
  badgeLabel: string | null;
  badgeClass: string;
}

const STAGE_OPENING_STYLES: Record<Rarity, StageVisualConfig> = {
  COMMUN: {
    emergingCardClass:
      'stage1-kraft border border-dashed border-[#2B251E] text-[#1F1B16]',
    backBorderClass:
      'border-2 border-dashed border-[#CEBFA8]/75 shadow-[4px_4px_0px_0px_#111215]',
    revealFlashGradient:
      'radial-gradient(circle, rgba(214,199,178,0.55) 0%, transparent 72%)',
    badgeLabel: 'ÉTAPE 01 // CARTON BRUT',
    badgeClass:
      'stage1-kraft border border-dashed border-[#1F1B16] text-[#1F1B16]',
  },
  RARE: {
    emergingCardClass:
      'bg-[#1D1F24] border-2 border-[#FF4500] text-[#F5F3EC] shadow-[0_0_18px_rgba(255,69,0,0.65)]',
    backBorderClass:
      'border-2 border-[#FF4500] shadow-[0_0_18px_rgba(255,69,0,0.5),4px_4px_0px_0px_#FF4500]',
    revealFlashGradient:
      'radial-gradient(circle, rgba(255,69,0,0.85) 0%, rgba(245,243,236,0.5) 40%, transparent 75%)',
    badgeLabel: 'ÉTAPE 02 // OFFSET • QC PASSED',
    badgeClass: 'bg-[#FF4500] border border-[#111215] text-white',
  },
  EPIQUE: {
    emergingCardClass:
      'stage3-anodized-steel border-2 border-[#C4B5FD] text-white shadow-[0_0_22px_rgba(196,181,253,0.75)]',
    backBorderClass:
      'border-2 border-[#C4B5FD] shadow-[0_0_22px_rgba(167,139,250,0.6)]',
    revealFlashGradient:
      'radial-gradient(circle, rgba(226,232,240,0.9) 0%, rgba(139,92,246,0.55) 42%, transparent 76%)',
    badgeLabel: 'ÉTAPE 03 // ACIER & VERNIS',
    badgeClass:
      'bg-gradient-to-r from-[#312E81] to-[#5B21B6] border border-[#C4B5FD] text-white',
  },
  LEGENDAIRE: {
    emergingCardClass:
      'stage4-carbon-weave border-2 border-[#C6FF00] text-[#C6FF00] shadow-[0_0_30px_rgba(198,255,0,0.9)]',
    backBorderClass:
      'border-2 border-[#C6FF00] shadow-[0_0_28px_rgba(198,255,0,0.75)]',
    revealFlashGradient:
      'radial-gradient(circle, rgba(198,255,0,0.95) 0%, rgba(56,189,248,0.6) 45%, transparent 78%)',
    badgeLabel: 'ÉTAPE 04 // CERTIFIED GRAIL !',
    badgeClass:
      'bg-[#C6FF00] border border-[#111215] text-[#111215] shadow-[0_0_12px_rgba(198,255,0,0.65)]',
  },
  MYTHIQUE: {
    emergingCardClass:
      'stage5-obsidian-slab border-2 border-[#FDE047] text-[#FDE047] shadow-[0_0_40px_rgba(253,224,71,0.98)]',
    backBorderClass:
      'border-2 border-[#FDE047] shadow-[0_0_36px_rgba(253,224,71,0.9),0_0_18px_rgba(198,255,0,0.8)]',
    revealFlashGradient:
      'radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(253,224,71,0.9) 32%, rgba(198,255,0,0.7) 58%, transparent 82%)',
    badgeLabel: '★ ÉTAPE 05 // MASTER 1/1 ARCHETYPE !',
    badgeClass:
      'stage5-mythic-rim border border-white text-[#111215] font-extrabold shadow-[0_0_18px_rgba(253,224,71,0.9)]',
  },
};

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export function OpenPack() {
  const { user, loading: authLoading, openAuthModal } = useAuth();

  const [stage, setStage] = useState<PackStage>('sealed');
  const [tearProgress, setTearProgress] = useState<number>(0);
  const [pulledCards, setPulledCards] = useState<PulledCard[]>([]);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [flashingCardId, setFlashingCardId] = useState<string | null>(null);
  const [packBurstTier, setPackBurstTier] = useState<Rarity | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [inspectedCard, setInspectedCard] = useState<InspectableCard | null>(
    null
  );
  const [catalogLookup, setCatalogLookup] = useState<
    Record<string, { max_supply: number | null; serial_prefix: string }>
  >({});

  const cascadeTimeoutsRef = useRef<number[]>([]);
  const autoRipRafRef = useRef<number>(0);
  const inFlightPullRef = useRef<boolean>(false);
  const boosterLimiterRef = useRef(createRateLimiter(12, 60_000));

  useEffect(() => {
    let mounted = true;
    getCatalogCards().then((catalogCards) => {
      if (!mounted) return;
      const map: Record<
        string,
        { max_supply: number | null; serial_prefix: string }
      > = {};
      for (const row of catalogCards) {
        map[row.id] = {
          max_supply: row.max_supply,
          serial_prefix: row.serial_prefix,
        };
      }
      setCatalogLookup(map);
    });

    return () => {
      mounted = false;
      window.cancelAnimationFrame(autoRipRafRef.current);
      for (const timerId of cascadeTimeoutsRef.current) {
        window.clearTimeout(timerId);
      }
    };
  }, []);

  const clearTimers = () => {
    window.cancelAnimationFrame(autoRipRafRef.current);
    for (const timerId of cascadeTimeoutsRef.current) {
      window.clearTimeout(timerId);
    }
    cascadeTimeoutsRef.current = [];
  };

  const executeBoosterPull = async () => {
    if (inFlightPullRef.current) return;
    setErrorMessage(null);

    if (!user) {
      setTearProgress(0);
      setStage('sealed');
      openAuthModal(
        'Identifie-toi pour déchirer un sachet et enregistrer les 5 cartes tirées dans ton stock.'
      );
      return;
    }

    const limit = boosterLimiterRef.current.check();
    if (!limit.allowed) {
      setErrorMessage(
        `Cadence maximale atteinte. Patiente ${limit.retryAfterSec}s avant d’ouvrir le prochain sachet.`
      );
      setTearProgress(0);
      setStage('sealed');
      return;
    }

    inFlightPullRef.current = true;
    boosterLimiterRef.current.record();
    setStage('ripping');
    setPulledCards([]);
    setRevealedIds({});

    try {
      const [rpcResponse] = await Promise.all([
        supabase.rpc('open_booster', {
          p_drop_code: 'DROP-01',
          p_count: 5,
        }),
        wait(420),
      ]);

      if (rpcResponse.error) {
        throw new Error(rpcResponse.error.message);
      }

      const rawCards = (rpcResponse.data ?? []) as PulledCard[];
      if (!Array.isArray(rawCards) || rawCards.length === 0) {
        throw new Error('drop_empty');
      }

      const sanitizedCards = rawCards.map(sanitizePulledCard);

      // Flash d'ouverture global calibré sur la meilleure étape présente dans le booster !
      let highestRarity: Rarity = 'COMMUN';
      for (const c of sanitizedCards) {
        if (RARITY_RANK[c.rarity] > RARITY_RANK[highestRarity]) {
          highestRarity = c.rarity;
        }
      }

      setPulledCards(sanitizedCards);
      setPackBurstTier(highestRarity);
      const flashTimer = window.setTimeout(() => setPackBurstTier(null), 420);
      cascadeTimeoutsRef.current.push(flashTimer);

      setStage('emerging');

      await wait(1450);
      setStage('revealing');
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : undefined;
      setErrorMessage(
        toSafeUserError(
          rawMsg,
          'Impossible d’ouvrir le sachet pour le moment. Vérifie ta connexion et réessaie.'
        )
      );
      setTearProgress(0);
      setStage('sealed');
    } finally {
      inFlightPullRef.current = false;
    }
  };

  const triggerQuickRip = () => {
    if (stage !== 'sealed') return;
    if (!user) {
      openAuthModal(
        'Identifie-toi pour déchirer le sachet aluminium et recevoir tes 5 cartes.'
      );
      return;
    }

    const start = performance.now();
    const duration = 420;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 2.2);
      setTearProgress(eased);
      if (t < 1) {
        autoRipRafRef.current = window.requestAnimationFrame(step);
      } else {
        void executeBoosterPull();
      }
    };
    autoRipRafRef.current = window.requestAnimationFrame(step);
  };

  const revealSingleCard = (userCardId: string) => {
    setRevealedIds((prev) => {
      if (prev[userCardId]) return prev;
      return {
        ...prev,
        [userCardId]: true,
      };
    });
    setFlashingCardId(userCardId);
    const tId = window.setTimeout(() => {
      setFlashingCardId((cur) => (cur === userCardId ? null : cur));
    }, 520);
    cascadeTimeoutsRef.current.push(tId);
  };

  const revealAllCards = () => {
    clearTimers();
    const unrevealed = pulledCards.filter((c) => !revealedIds[c.user_card_id]);
    unrevealed.forEach((card, index) => {
      const tId = window.setTimeout(() => {
        revealSingleCard(card.user_card_id);
      }, index * 140);
      cascadeTimeoutsRef.current.push(tId);
    });
  };

  const resetTable = () => {
    clearTimers();
    setPulledCards([]);
    setRevealedIds({});
    setFlashingCardId(null);
    setPackBurstTier(null);
    setErrorMessage(null);
    setTearProgress(0);
    setStage('sealed');
  };

  const revealedCount = useMemo(
    () => pulledCards.filter((c) => revealedIds[c.user_card_id]).length,
    [pulledCards, revealedIds]
  );

  const allRevealed =
    pulledCards.length > 0 && revealedCount === pulledCards.length;

  const pullSummary = useMemo(() => {
    const counts: Record<Rarity, number> = {
      MYTHIQUE: 0,
      LEGENDAIRE: 0,
      EPIQUE: 0,
      RARE: 0,
      COMMUN: 0,
    };
    for (const c of pulledCards) {
      counts[normalizeRarity(c.rarity)] += 1;
    }
    return counts;
  }, [pulledCards]);

  const packFlashBg = packBurstTier
    ? packBurstTier === 'MYTHIQUE'
      ? 'bg-gradient-to-tr from-[#C6FF00] via-white to-[#FDE047]'
      : packBurstTier === 'LEGENDAIRE'
        ? 'bg-gradient-to-tr from-[#C6FF00]/85 via-white/90 to-[#38BDF8]/80'
        : packBurstTier === 'EPIQUE'
          ? 'bg-gradient-to-tr from-[#181A1F]/80 via-[#C4B5FD]/85 to-white/85'
          : packBurstTier === 'RARE'
            ? 'bg-gradient-to-tr from-[#FF4500]/75 via-[#F5F3EC]/90 to-[#FF4500]/65'
            : 'bg-[#D6C7B2]/65'
    : '';

  return (
    <div className="relative min-h-[calc(100vh-68px)] overflow-hidden bg-carbon-grid text-[#D6D3CB]">
      {/* Flash plein écran calibré sur la plus haute étape d'usine contenue dans le sachet */}
      <AnimatePresence>
        {packBurstTier && (
          <motion.div
            key="industrial-stage-flash"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.72 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className={`pointer-events-none fixed inset-0 z-50 ${packFlashBg}`}
          />
        )}
      </AnimatePresence>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col items-start justify-between gap-4 border-b border-white/15 pb-6 md:flex-row md:items-end">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 border border-[#6E7278]/60 bg-[#141517] px-3 py-1 font-mono text-[11px] font-bold uppercase">
              <span className="h-2 w-2 bg-[#FF4500]" />
              <span>DROP-01 // CHAÎNE DE PRODUCTION — EDITION 305</span>
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight uppercase sm:text-5xl">
              TIRE LA LANGUETTE POUR OUVRIR
            </h1>
            <p className="mt-1 font-mono text-xs text-concrete">
              DU CARTON KRAFT BRUT (ÉTAPE 01) AU MASTER SCELLÉ 1/1 (ÉTAPE 05)
            </p>
          </div>

          {/* Légende des 5 étapes de fabrication */}
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] font-bold uppercase">
            <span className="stage1-kraft border border-dashed border-[#1F1B16] px-2 py-1 text-[#1F1B16]">
              01 COMMUN
            </span>
            <span className="border border-[#111215] bg-[#FF4500] px-2 py-1 text-white">
              02 RARE
            </span>
            <span className="stage3-anodized-steel border border-[#9EA4B0] px-2 py-1 text-white">
              03 ÉPIQUE
            </span>
            <span className="border border-[#111215] bg-[#C6FF00] px-2 py-1 text-[#111215]">
              04 LÉGENDAIRE
            </span>
            <span className="stage5-mythic-rim border border-white px-2 py-1 text-[#111215]">
              05 MYTHIQUE 1/1
            </span>
          </div>
        </div>

        {errorMessage && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 flex flex-col items-start justify-between gap-3 border-2 border-carbon bg-signal p-4 text-white sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <div className="font-display text-base font-bold uppercase">
                  Incident lors du déscellage
                </div>
                <p className="font-mono text-xs">{errorMessage}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="cursor-pointer border border-carbon bg-[#D6D3CB] px-3 py-1.5 font-mono text-xs font-bold text-carbon uppercase"
            >
              Fermer
            </button>
          </motion.div>
        )}

        {(stage === 'sealed' || stage === 'ripping' || stage === 'emerging') && (
          <div className="flex flex-col items-center justify-center py-4">
            {!authLoading && !user && stage === 'sealed' && (
              <div className="mb-6 flex max-w-xl flex-col items-center gap-3 border border-[#8E939C]/50 bg-[#1B1D21] p-4 text-center sm:flex-row sm:text-left">
                <div className="alu-brushed flex h-10 w-10 shrink-0 items-center justify-center border border-carbon text-carbon">
                  <Lock className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <div className="font-mono text-xs font-bold text-[#E2E4E8] uppercase">
                    Connexion requise avant ouverture
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-concrete">
                    Identifie-toi pour déchirer le sachet et sceller les 5
                    cartes sur ton compte.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    openAuthModal(
                      'Connecte-toi pour ouvrir un sachet aluminium DROP-01.'
                    )
                  }
                  className="alu-brushed shrink-0 cursor-pointer border border-carbon px-3.5 py-2 font-mono text-xs font-bold text-carbon uppercase"
                >
                  Se connecter
                </button>
              </div>
            )}

            <div className="relative flex min-h-[500px] w-full max-w-2xl flex-col items-center justify-end pb-4">
              <AnimatePresence>
                {(stage === 'ripping' || stage === 'emerging') && (
                  <motion.div
                    key="ripped-alu-strip"
                    initial={{ y: 40, x: 0, rotate: 0, opacity: 1 }}
                    animate={{ y: -190, x: 140, rotate: 24, opacity: 0 }}
                    transition={{ duration: 0.72, ease: 'easeOut' }}
                    className="alu-brushed pointer-events-none absolute top-[62px] z-30 h-10 w-[235px] border-2 border-carbon shadow-xl"
                    style={{
                      clipPath:
                        'polygon(0 0, 100% 0, 100% 80%, 92% 96%, 80% 78%, 68% 95%, 54% 80%, 42% 96%, 28% 79%, 15% 95%, 0 82%)',
                    }}
                  />
                )}
              </AnimatePresence>

              {/* Les 5 cartes sortant du sachet prennent déjà la matière de leur étape d'usine ! */}
              <AnimatePresence>
                {stage === 'emerging' && (
                  <div className="pointer-events-none absolute bottom-[120px] z-10 flex items-center justify-center">
                    {pulledCards.map((card, idx) => {
                      const offsetIdx = idx - 2;
                      const tier = normalizeRarity(card.rarity);
                      const stageStyle = STAGE_OPENING_STYLES[tier];
                      const meta = FACTORY_STAGE_META[tier];

                      return (
                        <motion.div
                          key={card.user_card_id}
                          initial={{
                            y: 135,
                            x: 0,
                            rotate: 0,
                            scale: 0.72,
                            opacity: 0,
                          }}
                          animate={{
                            y: -155 - Math.abs(offsetIdx) * 8,
                            x: offsetIdx * 62,
                            rotate: offsetIdx * 8.5,
                            scale: 0.88,
                            opacity: 1,
                          }}
                          transition={{
                            duration: 0.75,
                            delay: idx * 0.09,
                            type: 'spring',
                            stiffness: 115,
                            damping: 15,
                          }}
                          className={`absolute h-[290px] w-[205px] p-3 ${stageStyle.emergingCardClass}`}
                        >
                          <div className="flex h-full w-full flex-col items-center justify-between border border-current/25 p-3">
                            <span className="font-mono text-[9px] font-bold tracking-widest">
                              ÉTAPE {meta.stepNumber}
                            </span>
                            <div className="flex h-16 w-16 items-center justify-center border border-current/40 font-display text-lg font-bold">
                              #{idx + 1}
                            </div>
                            <span className="font-mono text-[8px] tracking-widest uppercase opacity-75">
                              SORTIE SACHET...
                            </span>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </AnimatePresence>

              <motion.div
                animate={
                  stage === 'emerging'
                    ? { y: 45, scale: 0.96 }
                    : { y: 0, scale: 1 }
                }
                transition={{ duration: 0.55, ease: 'easeOut' }}
                className="relative z-20"
              >
                <BoosterPack
                  size="xl"
                  tearable={stage === 'sealed'}
                  tearProgress={tearProgress}
                  isRipped={stage === 'ripping' || stage === 'emerging'}
                  shaking={stage === 'ripping'}
                  disabled={stage !== 'sealed'}
                  onTearProgressChange={(p) => setTearProgress(p)}
                  onTearComplete={() => void executeBoosterPull()}
                />
              </motion.div>
            </div>

            <div className="mt-4 flex flex-col items-center gap-3">
              {stage === 'sealed' && (
                <>
                  <div className="font-mono text-xs font-bold tracking-wider text-[#E2E4E8] uppercase">
                    GLISSE LA LANGUETTE EN HAUT DU SACHET DE GAUCHE À DROITE (
                    {Math.round(tearProgress * 100)}%)
                  </div>

                  <button
                    type="button"
                    onClick={triggerQuickRip}
                    className="alu-brushed inline-flex cursor-pointer items-center gap-2 border-2 border-carbon px-5 py-2.5 font-mono text-xs font-bold text-carbon uppercase shadow-brutal-sm transition-transform hover:-translate-y-0.5"
                  >
                    <Scissors className="h-4 w-4" />
                    Ou déchirer le sachet d’un coup
                  </button>
                </>
              )}

              {stage === 'ripping' && (
                <div className="font-mono text-xs font-bold tracking-widest text-[#E2E4E8] uppercase">
                  DÉCHIRURE DE LA FEUILLE ALUMINIUM...
                </div>
              )}

              {stage === 'emerging' && (
                <div className="font-mono text-xs font-bold tracking-widest text-white uppercase">
                  EXTRACTION DES 5 CARTES HORS DU SACHET...
                </div>
              )}
            </div>
          </div>
        )}

        {stage === 'revealing' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="py-4"
          >
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border border-[#6E7278]/50 bg-[#1B1D21] p-4">
              <div className="flex items-center gap-3">
                <span className="alu-brushed border border-carbon px-2.5 py-1 font-mono text-xs font-bold text-carbon">
                  {revealedCount} / {pulledCards.length} RÉVÉLÉES
                </span>
                <span className="font-mono text-xs text-[#C8CCD0]">
                  {allRevealed
                    ? 'TIRAGE COMPLET ! CLIQUE SUR UNE CARTE POUR INSPECTER SON ÉTAPE D’USINE.'
                    : 'CLIQUE SUR CHAQUE CARTE POUR LA RETOURNER.'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {!allRevealed && (
                  <button
                    type="button"
                    onClick={revealAllCards}
                    className="alu-brushed inline-flex cursor-pointer items-center gap-2 border border-carbon px-4 py-2 font-mono text-xs font-bold text-carbon uppercase"
                  >
                    <Eye className="h-4 w-4" />
                    Tout révéler
                  </button>
                )}

                {allRevealed && (
                  <>
                    <button
                      type="button"
                      onClick={resetTable}
                      className="alu-brushed inline-flex cursor-pointer items-center gap-2 border border-carbon px-4 py-2 font-mono text-xs font-bold text-carbon uppercase"
                    >
                      <PackageOpen className="h-4 w-4" />
                      Ouvrir un autre sachet
                    </button>

                    <button
                      type="button"
                      onClick={resetTable}
                      className="inline-flex cursor-pointer items-center gap-1.5 border border-[#6E7278]/60 bg-[#141517] px-3.5 py-2 font-mono text-xs font-bold text-[#D6D3CB] uppercase hover:border-white"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Nouveau sachet
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-start justify-center gap-7 py-2">
              {pulledCards.map((pulled, idx) => {
                const isRevealed = Boolean(revealedIds[pulled.user_card_id]);
                const isFlashing = flashingCardId === pulled.user_card_id;
                const catalogInfo = catalogLookup[pulled.card_id];
                const tier = normalizeRarity(pulled.rarity);
                const stageStyle = STAGE_OPENING_STYLES[tier];
                const stageMeta = FACTORY_STAGE_META[tier];

                return (
                  <motion.div
                    key={pulled.user_card_id}
                    initial={{ opacity: 0, y: 24, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.32, delay: idx * 0.06 }}
                    className="relative flex flex-col items-center"
                  >
                    {/* Étiquette d'étape industrielle au-dessus de la carte révélée */}
                    <div className="mb-2 h-6">
                      <AnimatePresence>
                        {isRevealed && stageStyle.badgeLabel && (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.75, y: 6 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            className={`px-2.5 py-0.5 font-mono text-[9.5px] font-bold uppercase ${stageStyle.badgeClass}`}
                          >
                            {stageStyle.badgeLabel}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Flash lumineux localisé aux couleurs de l'étape lors du retournement */}
                    <AnimatePresence>
                      {isFlashing && (
                        <motion.div
                          key="card-flip-flash"
                          initial={{ opacity: 0.95, scale: 0.85 }}
                          animate={{ opacity: 0, scale: 1.35 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.5, ease: 'easeOut' }}
                          style={{ background: stageStyle.revealFlashGradient }}
                          className="pointer-events-none absolute inset-0 z-40 rounded-lg blur-md"
                        />
                      )}
                    </AnimatePresence>

                    <div className="perspective-1200 relative">
                      <motion.div
                        animate={{ rotateY: isRevealed ? 0 : 180 }}
                        transition={{
                          duration: 0.52,
                          type: 'spring',
                          stiffness: 180,
                          damping: 20,
                        }}
                        className="preserve-3d relative"
                      >
                        {/* FACE AVANT : HugoCard avec son étape de fabrication */}
                        <div className="backface-hidden">
                          <HugoCard
                            name={pulled.name}
                            category={pulled.category}
                            rarity={tier}
                            imageUrl={pulled.image_url}
                            atk={pulled.atk}
                            def={pulled.def}
                            tag={pulled.tag ?? undefined}
                            mintNumber={pulled.mint_number}
                            maxSupply={catalogInfo?.max_supply}
                            serialPrefix={catalogInfo?.serial_prefix}
                            onClick={() => {
                              if (isRevealed) {
                                setInspectedCard({
                                  id: pulled.card_id,
                                  name: pulled.name,
                                  category: pulled.category,
                                  rarity: tier,
                                  imageUrl: pulled.image_url,
                                  atk: pulled.atk,
                                  def: pulled.def,
                                  tag: pulled.tag,
                                  mintNumber: pulled.mint_number,
                                  maxSupply: catalogInfo?.max_supply,
                                  serialPrefix: catalogInfo?.serial_prefix,
                                });
                              }
                            }}
                          />
                        </div>

                        {/* FACE ARRIÈRE : Dos de carte avec bordure annonçant l'étape d'usine */}
                        <div
                          onClick={() => revealSingleCard(pulled.user_card_id)}
                          role="button"
                          tabIndex={isRevealed ? -1 : 0}
                          onKeyDown={(e) => {
                            if (
                              !isRevealed &&
                              (e.key === 'Enter' || e.key === ' ')
                            ) {
                              e.preventDefault();
                              revealSingleCard(pulled.user_card_id);
                            }
                          }}
                          className={`backface-hidden rotate-y-180 group absolute inset-0 flex cursor-pointer flex-col justify-between bg-[#14161b] p-3 select-none transition-transform hover:-translate-y-1 ${stageStyle.backBorderClass}`}
                        >
                          <div className="flex h-full flex-col items-center justify-between border border-white/15 bg-gradient-to-b from-[#1f222a] via-[#12141a] to-[#0c0d10] p-4">
                            <div className="flex w-full items-center justify-between font-mono text-[9px] font-bold text-white/55">
                              <span>ÉTAPE {stageMeta.stepNumber}</span>
                              <span>UNITÉ #{idx + 1}</span>
                            </div>

                            <div className="flex flex-col items-center gap-3">
                              <div className="flex h-24 w-24 items-center justify-center border-2 border-white/25 bg-black/50 transition-transform duration-300 group-hover:scale-110">
                                <span className="font-display text-2xl font-bold tracking-tight text-white">
                                  OUGH
                                </span>
                              </div>
                              <span className="font-mono text-[9px] tracking-[0.2em] text-white/45 uppercase">
                                CHAÎNE 01 // ED. 305
                              </span>
                            </div>

                            <div className="w-full border border-white/25 bg-white/10 py-1.5 text-center font-mono text-[10px] font-bold text-white uppercase transition-colors group-hover:bg-white group-hover:text-carbon">
                              Cliquer pour retourner
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            <AnimatePresence>
              {allRevealed && (
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mx-auto mt-10 flex max-w-3xl flex-col items-center justify-between gap-4 border-2 border-carbon bg-[#D6D3CB] p-5 text-carbon shadow-brutal sm:flex-row"
                >
                  <div>
                    <div className="font-mono text-[10px] font-bold text-concrete uppercase">
                      BILAN DE PRODUCTION DU SACHET
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 font-mono text-xs font-bold">
                      {pullSummary.MYTHIQUE > 0 && (
                        <span className="stage5-mythic-rim border border-carbon px-2.5 py-0.5 text-[#111215]">
                          {pullSummary.MYTHIQUE} MYTHIQUE (05)
                        </span>
                      )}
                      {pullSummary.LEGENDAIRE > 0 && (
                        <span className="border border-carbon bg-[#C6FF00] px-2.5 py-0.5 text-[#111215]">
                          {pullSummary.LEGENDAIRE} LÉGENDAIRE (04)
                        </span>
                      )}
                      {pullSummary.EPIQUE > 0 && (
                        <span className="stage3-anodized-steel border border-carbon px-2.5 py-0.5 text-white">
                          {pullSummary.EPIQUE} ÉPIQUE (03)
                        </span>
                      )}
                      {pullSummary.RARE > 0 && (
                        <span className="border border-carbon bg-[#FF4500] px-2.5 py-0.5 text-white">
                          {pullSummary.RARE} RARE (02)
                        </span>
                      )}
                      {pullSummary.COMMUN > 0 && (
                        <span className="stage1-kraft border border-dashed border-carbon px-2.5 py-0.5 text-[#1F1B16]">
                          {pullSummary.COMMUN} COMMUN (01)
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      to="/collection"
                      className="inline-flex items-center gap-2 border-2 border-carbon bg-carbon px-4 py-2.5 font-mono text-xs font-bold text-[#D6D3CB] uppercase"
                    >
                      <Layers className="h-4 w-4" />
                      Voir ma collection
                    </Link>
                    <button
                      type="button"
                      onClick={resetTable}
                      className="alu-brushed inline-flex cursor-pointer items-center gap-2 border-2 border-carbon px-4 py-2.5 font-mono text-xs font-bold text-carbon uppercase"
                    >
                      <PackageOpen className="h-4 w-4" />
                      Déchirer un autre sachet
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      <CardDetailModal
        card={inspectedCard}
        onClose={() => setInspectedCard(null)}
      />
    </div>
  );
}
