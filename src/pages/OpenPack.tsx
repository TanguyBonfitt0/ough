import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useTransform,
  type PanInfo,
} from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  ChevronRight,
  Eye,
  Layers,
  Lock,
  Move3d,
  PackageOpen,
  RotateCcw,
  Scissors,
  SkipForward,
  Sparkles,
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
  RARITY_RANK,
  getRarityDisplayLabel,
  normalizeRarity,
  type InspectableCard,
  type PulledCard,
  type Rarity,
} from '../types/card';
import { BoosterPack } from '../components/BoosterPack';
import { CardDetailModal } from '../components/CardDetailModal';
import { HugoCard } from '../components/HugoCard';

type PackStage = 'sealed' | 'ripping' | 'emerging' | 'stack' | 'summary';

interface StageVisualConfig {
  revealFlashGradient: string;
  auraBackground: string;
  badgeClass: string;
  dotClass: string;
}

const STAGE_OPENING_STYLES: Record<Rarity, StageVisualConfig> = {
  COMMUN: {
    revealFlashGradient:
      'radial-gradient(circle, rgba(191,168,134,0.38) 0%, transparent 72%)',
    auraBackground:
      'radial-gradient(circle, rgba(191,168,134,0.16) 0%, transparent 68%)',
    badgeClass:
      'stage1-kraft border border-dashed border-[#241C14] text-[#241C14]',
    dotClass: 'bg-[#BFA886] border-[#241C14]',
  },
  RARE: {
    revealFlashGradient:
      'radial-gradient(circle, rgba(255,77,0,0.72) 0%, rgba(245,242,234,0.3) 45%, transparent 75%)',
    auraBackground:
      'radial-gradient(circle, rgba(255,77,0,0.28) 0%, transparent 70%)',
    badgeClass: 'bg-[#FF4D00] border border-black text-white',
    dotClass: 'bg-[#FF4D00] border-white/40',
  },
  EPIQUE: {
    revealFlashGradient:
      'radial-gradient(circle, rgba(226,232,240,0.82) 0%, rgba(139,92,246,0.48) 42%, transparent 76%)',
    auraBackground:
      'radial-gradient(circle, rgba(148,163,184,0.26) 0%, rgba(139,92,246,0.22) 48%, transparent 74%)',
    badgeClass:
      'bg-gradient-to-r from-[#2E1065] via-[#4C1D95] to-[#1E293B] border border-[#C4B5FD] text-white',
    dotClass: 'bg-[#8B5CF6] border-[#C4B5FD]',
  },
  LEGENDAIRE: {
    revealFlashGradient:
      'radial-gradient(circle, rgba(253,224,71,0.92) 0%, rgba(198,255,0,0.52) 45%, transparent 78%)',
    auraBackground:
      'radial-gradient(circle, rgba(228,184,77,0.36) 0%, rgba(198,255,0,0.16) 50%, transparent 74%)',
    badgeClass:
      'brass-brushed border border-black text-[#0B0C0E] font-extrabold shadow-[0_0_16px_rgba(228,184,77,0.65)]',
    dotClass: 'bg-[#E4B84D] border-[#FDE047]',
  },
  MYTHIQUE: {
    revealFlashGradient:
      'radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(253,224,71,0.92) 32%, rgba(198,255,0,0.68) 58%, transparent 82%)',
    auraBackground:
      'radial-gradient(circle, rgba(253,224,71,0.44) 0%, rgba(198,255,0,0.22) 48%, transparent 74%)',
    badgeClass:
      'stage5-mythic-rim border border-white text-[#090A0D] font-extrabold shadow-[0_0_22px_rgba(253,224,71,0.9)]',
    dotClass: 'bg-[#FDE047] border-white',
  },
};

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

interface SwipeableStackCardProps {
  card: PulledCard;
  catalogInfo?: { max_supply: number | null; serial_prefix: string };
  exitDir: number;
  isLast: boolean;
  onDismiss: (direction: number) => void;
}

function SwipeableStackCard({
  card,
  catalogInfo,
  exitDir,
  isLast,
  onDismiss,
}: SwipeableStackCardProps) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-240, 0, 240], [-18, 0, 18]);
  const dragOpacity = useTransform(
    x,
    [-320, -140, 0, 140, 320],
    [0.45, 0.92, 1, 0.92, 0.45]
  );
  const swipeHintOpacityLeft = useTransform(x, [-130, -30, 0], [1, 0.2, 0]);
  const swipeHintOpacityRight = useTransform(x, [0, 30, 130], [0, 0.2, 1]);

  const didDragRef = useRef<boolean>(false);
  const tier = normalizeRarity(card.rarity);

  const handleDragStart = () => {
    didDragRef.current = false;
  };

  const handleDrag = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (Math.abs(info.offset.x) > 8 || Math.abs(info.offset.y) > 8) {
      didDragRef.current = true;
    }
  };

  const handleDragEnd = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    const swiped =
      Math.abs(info.offset.x) > 85 || Math.abs(info.velocity.x) > 420;
    if (swiped) {
      const dir = info.offset.x >= 0 ? 1 : -1;
      onDismiss(dir);
    }
  };

  return (
    <motion.div
      key={card.user_card_id}
      style={{ x, rotate, opacity: dragOpacity }}
      initial={{ scale: 0.92, y: 26, opacity: 0 }}
      animate={{ scale: 1, y: 0, opacity: 1 }}
      exit={{
        x: exitDir * 440,
        y: -45,
        rotate: exitDir * 24,
        opacity: 0,
        transition: { duration: 0.34, ease: [0.22, 1, 0.36, 1] },
      }}
      transition={{ type: 'spring', stiffness: 260, damping: 24 }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.9}
      onDragStart={handleDragStart}
      onDrag={handleDrag}
      onDragEnd={handleDragEnd}
      whileDrag={{ scale: 1.03, cursor: 'grabbing' }}
      onClick={() => {
        if (didDragRef.current) {
          didDragRef.current = false;
          return;
        }
        onDismiss(1);
      }}
      className="relative z-30 cursor-grab touch-pan-y select-none active:cursor-grabbing"
    >
      <motion.div
        style={{ opacity: swipeHintOpacityRight }}
        className="pointer-events-none absolute top-4 left-4 z-50 border border-white/60 bg-[#FF4D00] px-2.5 py-1 font-mono text-[10px] font-bold text-white uppercase shadow-lg"
      >
        {isLast ? 'BILAN →' : 'SUIVANTE →'}
      </motion.div>
      <motion.div
        style={{ opacity: swipeHintOpacityLeft }}
        className="pointer-events-none absolute top-4 right-4 z-50 border border-white/60 bg-[#FF4D00] px-2.5 py-1 font-mono text-[10px] font-bold text-white uppercase shadow-lg"
      >
        {isLast ? '← BILAN' : '← SUIVANTE'}
      </motion.div>

      <HugoCard
        name={card.name}
        category={card.category}
        rarity={tier}
        imageUrl={card.image_url}
        atk={card.atk}
        def={card.def}
        tag={card.tag ?? undefined}
        mintNumber={card.mint_number}
        maxSupply={catalogInfo?.max_supply}
        serialPrefix={catalogInfo?.serial_prefix}
        interactiveTilt
      />
    </motion.div>
  );
}

export function OpenPack() {
  const { user, loading: authLoading, openAuthModal } = useAuth();

  const [stage, setStage] = useState<PackStage>('sealed');
  const [tearProgress, setTearProgress] = useState<number>(0);
  const [pulledCards, setPulledCards] = useState<PulledCard[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [exitDirection, setExitDirection] = useState<number>(1);
  const [flashTier, setFlashTier] = useState<Rarity | null>(null);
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

  const triggerCardFlash = useCallback((tier: Rarity) => {
    setFlashTier(tier);
    const tId = window.setTimeout(() => {
      setFlashTier(null);
    }, 480);
    cascadeTimeoutsRef.current.push(tId);
  }, []);

  const executeBoosterPull = async () => {
    if (inFlightPullRef.current) return;
    setErrorMessage(null);

    if (!user) {
      setTearProgress(0);
      setStage('sealed');
      openAuthModal('Connecte-toi pour ouvrir le sachet.');
      return;
    }

    const limit = boosterLimiterRef.current.check();
    if (!limit.allowed) {
      setErrorMessage(
        `Cadence maximale atteinte. Patiente ${limit.retryAfterSec}s.`
      );
      setTearProgress(0);
      setStage('sealed');
      return;
    }

    inFlightPullRef.current = true;
    boosterLimiterRef.current.record();
    setStage('ripping');
    setPulledCards([]);
    setCurrentIndex(0);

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

      // Ordre croissant de rareté (Commun → Mythique) pour garder la surprise finale en dernier
      const sortedCards = rawCards.map(sanitizePulledCard).sort((a, b) => {
        const rarityDiff =
          RARITY_RANK[normalizeRarity(a.rarity)] -
          RARITY_RANK[normalizeRarity(b.rarity)];
        if (rarityDiff !== 0) return rarityDiff;
        return a.atk + a.def - (b.atk + b.def);
      });

      const highestRarity = normalizeRarity(
        sortedCards[sortedCards.length - 1].rarity
      );

      setPulledCards(sortedCards);
      setCurrentIndex(0);
      setPackBurstTier(highestRarity);
      const flashTimer = window.setTimeout(() => setPackBurstTier(null), 380);
      cascadeTimeoutsRef.current.push(flashTimer);

      setStage('emerging');

      await wait(1200);
      setStage('stack');
      triggerCardFlash(normalizeRarity(sortedCards[0].rarity));
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : undefined;
      setErrorMessage(
        toSafeUserError(
          rawMsg,
          'Impossible d’ouvrir le sachet pour le moment. Réessaie.'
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
      openAuthModal('Connecte-toi pour ouvrir le sachet.');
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

  const advanceStack = useCallback(
    (direction = 1) => {
      if (stage !== 'stack' || pulledCards.length === 0) return;
      setExitDirection(direction);

      if (currentIndex + 1 < pulledCards.length) {
        const nextIdx = currentIndex + 1;
        setCurrentIndex(nextIdx);
        const nextTier = normalizeRarity(pulledCards[nextIdx].rarity);
        triggerCardFlash(nextTier);
      } else {
        setStage('summary');
      }
    },
    [stage, pulledCards, currentIndex, triggerCardFlash]
  );

  useEffect(() => {
    if (stage !== 'stack' || inspectedCard) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight' || event.key === ' ') {
        event.preventDefault();
        advanceStack(1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        advanceStack(-1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [stage, inspectedCard, advanceStack]);

  const resetTable = () => {
    clearTimers();
    setPulledCards([]);
    setCurrentIndex(0);
    setFlashTier(null);
    setPackBurstTier(null);
    setErrorMessage(null);
    setTearProgress(0);
    setStage('sealed');
  };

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

  const currentCard = pulledCards[currentIndex] ?? null;
  const currentTier: Rarity = currentCard
    ? normalizeRarity(currentCard.rarity)
    : 'COMMUN';
  const currentStageStyle = STAGE_OPENING_STYLES[currentTier];
  const remainingCards = pulledCards.slice(currentIndex + 1);
  const pastCards = pulledCards.slice(0, currentIndex);
  const isFinalCard =
    pulledCards.length > 0 && currentIndex === pulledCards.length - 1;

  const packFlashBg = packBurstTier
    ? packBurstTier === 'MYTHIQUE'
      ? 'bg-gradient-to-tr from-[#C6FF00] via-white to-[#FDE047]'
      : packBurstTier === 'LEGENDAIRE'
        ? 'bg-gradient-to-tr from-[#E4B84D]/85 via-white/90 to-[#C6FF00]/80'
        : packBurstTier === 'EPIQUE'
          ? 'bg-gradient-to-tr from-[#181A1F]/80 via-[#C4B5FD]/85 to-white/85'
          : packBurstTier === 'RARE'
            ? 'bg-gradient-to-tr from-[#FF4D00]/75 via-[#F5F2EA]/90 to-[#FF4D00]/65'
            : 'bg-[#D6C7B2]/45'
    : '';

  const openInspectorFor = (card: PulledCard) => {
    const info = catalogLookup[card.card_id];
    setInspectedCard({
      id: card.card_id,
      name: card.name,
      category: card.category,
      rarity: normalizeRarity(card.rarity),
      imageUrl: card.image_url,
      atk: card.atk,
      def: card.def,
      tag: card.tag,
      mintNumber: card.mint_number,
      maxSupply: info?.max_supply,
      serialPrefix: info?.serial_prefix,
    });
  };

  return (
    <div className="bg-rooftop-hero relative flex min-h-[calc(100vh-116px)] flex-col justify-center overflow-hidden text-[#EAE6DC]">
      {/* Repères architecturaux discrets aux 4 coins */}
      <span className="pointer-events-none absolute top-5 left-5 font-mono text-xs text-white/20">
        +
      </span>
      <span className="pointer-events-none absolute top-5 right-5 font-mono text-xs text-white/20">
        +
      </span>
      <span className="pointer-events-none absolute bottom-5 left-5 font-mono text-xs text-white/20">
        +
      </span>
      <span className="pointer-events-none absolute right-5 bottom-5 font-mono text-xs text-white/20">
        +
      </span>

      {/* Flash plein écran à l'ouverture */}
      <AnimatePresence>
        {packBurstTier && (
          <motion.div
            key="industrial-stage-flash"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.65 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className={`pointer-events-none fixed inset-0 z-50 ${packFlashBg}`}
          />
        )}
      </AnimatePresence>

      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {errorMessage && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-auto mb-6 flex max-w-xl items-center justify-between gap-3 border border-black bg-[#FF4D00] px-4 py-3 text-white"
          >
            <div className="flex items-center gap-2.5 font-mono text-xs font-bold">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="cursor-pointer border border-black bg-[#EAE6DC] px-2.5 py-1 font-mono text-[10px] font-bold text-[#0B0C0E] uppercase"
            >
              OK
            </button>
          </motion.div>
        )}

        {/* =========================================================
            ÉTAPE 1 : LE SACHET MYSTÉRIEUX (SIMPLE, BRUT, EFFICACE)
           ========================================================= */}
        {(stage === 'sealed' || stage === 'ripping' || stage === 'emerging') && (
          <div className="flex flex-col items-center justify-center">
            {/* Simple matricule discret, zéro spoiler */}
            <div className="mb-2 flex items-center gap-2.5 font-mono text-[10px] font-bold tracking-[0.25em] text-[#9EA4B0] uppercase">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#FF4D00]" />
              <span>LOT 01 // SCELLÉ</span>
            </div>

            <div className="relative flex min-h-[480px] w-full max-w-xl flex-col items-center justify-end pb-2 sm:min-h-[520px]">
              {/* Bande aluminium déchirée */}
              <AnimatePresence>
                {(stage === 'ripping' || stage === 'emerging') && (
                  <motion.div
                    key="ripped-alu-strip"
                    initial={{ y: 40, x: 0, rotate: 0, opacity: 1 }}
                    animate={{ y: -190, x: 140, rotate: 24, opacity: 0 }}
                    transition={{ duration: 0.72, ease: 'easeOut' }}
                    className="alu-brushed pointer-events-none absolute top-[62px] z-30 h-10 w-[235px] border-2 border-black shadow-xl"
                    style={{
                      clipPath:
                        'polygon(0 0, 100% 0, 100% 80%, 92% 96%, 80% 78%, 68% 95%, 54% 80%, 42% 96%, 28% 79%, 15% 95%, 0 82%)',
                    }}
                  />
                )}
              </AnimatePresence>

              {/* Pile mystérieuse sortant du sachet */}
              <AnimatePresence>
                {stage === 'emerging' && (
                  <div className="pointer-events-none absolute bottom-[125px] z-10 flex items-center justify-center">
                    {pulledCards.map((card, idx) => {
                      const stackDepth = pulledCards.length - 1 - idx;
                      return (
                        <motion.div
                          key={card.user_card_id}
                          initial={{
                            y: 140,
                            scale: 0.72,
                            rotate: 0,
                            opacity: 0,
                          }}
                          animate={{
                            y: -150 + stackDepth * 6,
                            x: (stackDepth - 2) * 3,
                            rotate: (stackDepth - 2) * 1.4,
                            scale: 0.94 - stackDepth * 0.02,
                            opacity: 1,
                          }}
                          transition={{
                            duration: 0.7,
                            delay: idx * 0.06,
                            type: 'spring',
                            stiffness: 120,
                            damping: 16,
                          }}
                          style={{ zIndex: pulledCards.length - idx }}
                          className="absolute h-[296px] w-[212px] border border-white/25 bg-[#12141A] p-3 shadow-2xl"
                        >
                          <div className="flex h-full w-full flex-col items-center justify-center border border-white/15 bg-gradient-to-b from-[#1A1D25] via-[#101217] to-[#090A0D] p-3">
                            <span className="font-display text-2xl font-bold tracking-tight text-white/85">
                              OUGH
                            </span>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </AnimatePresence>

              {/* Le Gros Booster 3D Aluminium au centre absolu */}
              <motion.div
                animate={
                  stage === 'emerging'
                    ? { y: 48, scale: 0.96 }
                    : { y: 0, scale: 1.06 }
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

            {/* Action unique et directe sous le booster */}
            <div className="mt-5 flex flex-col items-center gap-3">
              {stage === 'sealed' && !authLoading && !user && (
                <button
                  type="button"
                  onClick={() =>
                    openAuthModal('Connecte-toi pour ouvrir ton premier sachet.')
                  }
                  className="alu-brushed inline-flex cursor-pointer items-center gap-2.5 border border-black px-7 py-3.5 font-mono text-xs font-bold tracking-widest text-[#0B0C0E] uppercase shadow-[5px_5px_0px_#FF4D00] transition-transform hover:-translate-y-0.5"
                >
                  <Lock className="h-4 w-4" />
                  Se connecter pour ouvrir
                </button>
              )}

              {stage === 'sealed' && user && (
                <>
                  <button
                    type="button"
                    onClick={triggerQuickRip}
                    className="alu-brushed inline-flex cursor-pointer items-center gap-2.5 border border-black px-8 py-3.5 font-mono text-xs font-bold tracking-widest text-[#0B0C0E] uppercase shadow-[5px_5px_0px_#FF4D00] transition-transform hover:-translate-y-0.5"
                  >
                    <Scissors className="h-4 w-4" />
                    Déchirer le sachet
                  </button>
                  <span className="font-mono text-[10px] tracking-[0.2em] text-concrete uppercase">
                    ou glisse la languette ({Math.round(tearProgress * 100)}%)
                  </span>
                </>
              )}

              {stage === 'ripping' && (
                <div className="font-mono text-xs font-bold tracking-[0.22em] text-[#EAE6DC] uppercase">
                  OUVERTURE...
                </div>
              )}

              {stage === 'emerging' && (
                <div className="font-mono text-xs font-bold tracking-[0.22em] text-white uppercase">
                  5 UNITÉS EXTRAITES...
                </div>
              )}
            </div>
          </div>
        )}

        {/* =========================================================
            ÉTAPE 2 : DÉFILEMENT PHYSIQUE CARTE PAR CARTE (PAR RARETÉ)
           ========================================================= */}
        {stage === 'stack' && currentCard && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center"
          >
            {/* Compteur ultra-minimal en haut */}
            <div className="mb-5 flex w-full max-w-md items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                {pulledCards.map((c, idx) => {
                  const isPassed = idx < currentIndex;
                  const isCurrent = idx === currentIndex;
                  const cardTier = normalizeRarity(c.rarity);
                  const dotStyle = STAGE_OPENING_STYLES[cardTier].dotClass;

                  return (
                    <span
                      key={c.user_card_id}
                      className={`h-2.5 transition-all ${
                        isCurrent
                          ? `w-8 border ${dotStyle}`
                          : isPassed
                            ? `w-3 border opacity-60 ${dotStyle}`
                            : 'w-3 border border-white/20 bg-white/10'
                      }`}
                    />
                  );
                })}
                <span className="ml-2 font-mono text-xs font-bold text-[#EAE6DC]">
                  {currentIndex + 1}/{pulledCards.length}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setStage('summary')}
                className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-concrete uppercase transition-colors hover:text-white"
              >
                <SkipForward className="h-3.5 w-3.5" />
                Tout voir
              </button>
            </div>

            {/* Badge rareté net */}
            <div className="mb-5 flex min-h-7 items-center justify-center gap-2">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentCard.user_card_id}
                  initial={{ opacity: 0, y: 8, scale: 0.92 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                  className="flex items-center gap-2"
                >
                  {isFinalCard && (
                    <span className="inline-flex items-center gap-1 border border-[#FF4D00] bg-[#FF4D00]/20 px-2 py-0.5 font-mono text-[10px] font-bold text-[#FF6A1A] uppercase">
                      <Sparkles className="h-3 w-3" />
                      DERNIÈRE
                    </span>
                  )}
                  <span
                    className={`px-3 py-0.5 font-mono text-[10px] font-bold tracking-widest uppercase ${currentStageStyle.badgeClass}`}
                  >
                    {getRarityDisplayLabel(currentTier)}
                  </span>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Pile centrale défilable */}
            <div className="relative flex min-h-[420px] w-full max-w-xl flex-col items-center justify-center">
              <motion.div
                key={`aura-${currentTier}`}
                initial={{ opacity: 0.25, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.45 }}
                style={{ background: currentStageStyle.auraBackground }}
                className="pointer-events-none absolute h-[420px] w-[420px] rounded-full blur-2xl"
              />

              <AnimatePresence>
                {flashTier && (
                  <motion.div
                    key={`flash-${currentIndex}`}
                    initial={{ opacity: 0.92, scale: 0.78 }}
                    animate={{ opacity: 0, scale: 1.45 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.46, ease: 'easeOut' }}
                    style={{
                      background:
                        STAGE_OPENING_STYLES[flashTier].revealFlashGradient,
                    }}
                    className="pointer-events-none absolute z-40 h-[420px] w-[320px] rounded-2xl blur-xl"
                  />
                )}
              </AnimatePresence>

              <div className="relative flex h-[404px] w-[272px] items-center justify-center">
                {remainingCards
                  .slice(0, 3)
                  .reverse()
                  .map((underCard, revIdx, arr) => {
                    const depth = arr.length - revIdx;
                    const underTier = normalizeRarity(underCard.rarity);
                    const edgeHintBorder =
                      depth === 1 && underTier === 'MYTHIQUE'
                        ? 'border-[#FDE047]/80 shadow-[0_0_24px_rgba(253,224,71,0.45)]'
                        : depth === 1 && underTier === 'LEGENDAIRE'
                          ? 'border-[#E4B84D]/75 shadow-[0_0_18px_rgba(228,184,77,0.35)]'
                          : depth === 1 && underTier === 'EPIQUE'
                            ? 'border-[#A78BFA]/60'
                            : 'border-white/15';

                    return (
                      <motion.div
                        key={underCard.user_card_id}
                        animate={{
                          y: depth * 12,
                          x: depth * 5,
                          scale: 1 - depth * 0.045,
                          rotate: depth * 2.2,
                          opacity: Math.max(0.35, 1 - depth * 0.22),
                        }}
                        transition={{
                          type: 'spring',
                          stiffness: 220,
                          damping: 22,
                        }}
                        style={{ zIndex: 10 - depth }}
                        className={`pointer-events-none absolute inset-0 border bg-[#111319] ${edgeHintBorder}`}
                      >
                        <div className="flex h-full w-full items-center justify-center border border-white/10 bg-gradient-to-b from-[#181B22] to-[#0A0B0E]">
                          <span className="font-display text-2xl font-bold text-white/20">
                            OUGH
                          </span>
                        </div>
                      </motion.div>
                    );
                  })}

                <AnimatePresence mode="popLayout" custom={exitDirection}>
                  <SwipeableStackCard
                    key={currentCard.user_card_id}
                    card={currentCard}
                    catalogInfo={catalogLookup[currentCard.card_id]}
                    exitDir={exitDirection}
                    isLast={isFinalCard}
                    onDismiss={(dir) => advanceStack(dir)}
                  />
                </AnimatePresence>
              </div>
            </div>

            {/* Contrôles épurés sous la pile */}
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => openInspectorFor(currentCard)}
                className="inline-flex cursor-pointer items-center gap-2 border border-white/20 bg-[#12141A]/90 px-4 py-2.5 font-mono text-xs font-bold text-[#EAE6DC] uppercase transition-colors hover:border-[#FF4D00] hover:text-white"
              >
                <Move3d className="h-4 w-4 text-[#FF4D00]" />
                3D 360°
              </button>

              <button
                type="button"
                onClick={() => advanceStack(1)}
                className="alu-brushed inline-flex cursor-pointer items-center gap-2 border border-black px-6 py-2.5 font-mono text-xs font-bold text-[#0B0C0E] uppercase shadow-[4px_4px_0px_#FF4D00] transition-transform hover:-translate-y-0.5"
              >
                {isFinalCard ? (
                  <>
                    <Eye className="h-4 w-4" />
                    Voir les 5 cartes
                    <ArrowRight className="h-4 w-4" />
                  </>
                ) : (
                  <>
                    <span>Suivante</span>
                    <ChevronRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>

            {pastCards.length > 0 && (
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                {pastCards.map((c) => {
                  const tier = normalizeRarity(c.rarity);
                  return (
                    <button
                      key={c.user_card_id}
                      type="button"
                      onClick={() => openInspectorFor(c)}
                      className="inline-flex cursor-pointer items-center gap-1.5 border border-white/15 bg-[#101217]/90 px-2.5 py-1 font-mono text-[10px] font-bold text-[#EAE6DC] uppercase transition-colors hover:border-[#FF4D00]"
                    >
                      <span>{c.name}</span>
                      <span
                        className={`px-1 py-0.2 text-[8px] ${STAGE_OPENING_STYLES[tier].badgeClass}`}
                      >
                        {getRarityDisplayLabel(tier)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}

        {/* =========================================================
            ÉTAPE 3 : BILAN DES 5 CARTES — DÉCOUVERTE DE LA COLLECTION
           ========================================================= */}
        {stage === 'summary' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="py-2"
          >
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-white/15 pb-4">
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-bold">
                <span className="text-white uppercase">5 CARTES AJOUTÉES</span>
                {pullSummary.MYTHIQUE > 0 && (
                  <span className="stage5-mythic-rim border border-white px-2 py-0.5 text-[10px] text-[#0B0C0E]">
                    {pullSummary.MYTHIQUE} MYTHIQUE
                  </span>
                )}
                {pullSummary.LEGENDAIRE > 0 && (
                  <span className="brass-brushed border border-black px-2 py-0.5 text-[10px] text-[#0B0C0E]">
                    {pullSummary.LEGENDAIRE} LÉGENDAIRE
                  </span>
                )}
                {pullSummary.EPIQUE > 0 && (
                  <span className="stage3-anodized-steel border border-[#94A3B8] px-2 py-0.5 text-[10px] text-white">
                    {pullSummary.EPIQUE} ÉPIQUE
                  </span>
                )}
                {pullSummary.RARE > 0 && (
                  <span className="border border-black bg-[#FF4D00] px-2 py-0.5 text-[10px] text-white">
                    {pullSummary.RARE} RARE
                  </span>
                )}
                {pullSummary.COMMUN > 0 && (
                  <span className="stage1-kraft border border-dashed border-[#241C14] px-2 py-0.5 text-[10px] text-[#241C14]">
                    {pullSummary.COMMUN} COMMUN
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setCurrentIndex(0);
                    setStage('stack');
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 border border-white/20 bg-[#12141A] px-3.5 py-2 font-mono text-xs font-bold text-[#EAE6DC] uppercase hover:border-[#FF4D00]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Revoir
                </button>
                <Link
                  to="/collection"
                  className="inline-flex items-center gap-1.5 border border-white/25 bg-[#1B1F27] px-4 py-2 font-mono text-xs font-bold text-white uppercase hover:border-[#FF4D00]"
                >
                  <Layers className="h-3.5 w-3.5" />
                  Ma collection
                </Link>
                <button
                  type="button"
                  onClick={resetTable}
                  className="alu-brushed inline-flex cursor-pointer items-center gap-2 border border-black px-5 py-2 font-mono text-xs font-bold text-[#0B0C0E] uppercase shadow-[3px_3px_0px_#FF4D00]"
                >
                  <PackageOpen className="h-4 w-4" />
                  Nouveau sachet
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-end justify-center gap-7 py-2">
              {pulledCards.map((pulled, idx) => {
                const catalogInfo = catalogLookup[pulled.card_id];
                const tier = normalizeRarity(pulled.rarity);
                const stageStyle = STAGE_OPENING_STYLES[tier];

                return (
                  <motion.div
                    key={pulled.user_card_id}
                    initial={{ opacity: 0, y: 20, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.28, delay: idx * 0.055 }}
                    className="flex flex-col items-center"
                  >
                    <span
                      className={`mb-2.5 px-2.5 py-0.5 font-mono text-[9.5px] font-bold uppercase ${stageStyle.badgeClass}`}
                    >
                      {getRarityDisplayLabel(tier)}
                    </span>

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
                      allowQuickFlip
                      onClick={() => openInspectorFor(pulled)}
                    />
                  </motion.div>
                );
              })}
            </div>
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
