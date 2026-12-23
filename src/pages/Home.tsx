import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, PackageOpen } from 'lucide-react';
import { getCatalogCards, getLiveDrop } from '../lib/catalogCache';
import { Link, useRouter } from '../lib/router';
import {
  CATEGORIES,
  FACTORY_STAGE_META,
  RARITIES,
  RARITY_RANK,
  RARITY_TOTALS,
  getRarityDisplayLabel,
  type CardRow,
  type Category,
  type InspectableCard,
} from '../types/card';
import { RECENT_MARKET_SALES, TICKER_ITEMS } from '../data/hugos';
import { BoosterPack } from '../components/BoosterPack';
import {
  HypeStar,
  MicroStampsRow,
  WorldwideStamp,
} from '../components/BrandElements';
import { CardDetailModal } from '../components/CardDetailModal';
import { HugoCard } from '../components/HugoCard';

const INITIAL_TIMER_SECONDS = 2 * 3600 + 14 * 60 + 5;

const FALLBACK_FIVE_RARITY: readonly InspectableCard[] = [
  {
    name: 'HUGO',
    category: 'POP CULTURE',
    rarity: 'COMMUN',
    imageUrl: '/cards/hugo-commun.png',
    atk: 62,
    def: 65,
    tag: 'CREW',
    serialPrefix: 'C001',
    maxSupply: null,
  },
  {
    name: 'HUGO DÉCRYPTE',
    category: 'POP CULTURE',
    rarity: 'RARE',
    imageUrl: '/cards/hugo-decrypte.png',
    atk: 82,
    def: 78,
    tag: 'MEDIA',
    serialPrefix: 'R01',
    maxSupply: 999,
  },
  {
    name: 'HUGO LLORIS',
    category: 'SPORT',
    rarity: 'EPIQUE',
    imageUrl: '/cards/hugo-lloris.png',
    atk: 88,
    def: 112,
    tag: 'CAPITAINE 2018',
    serialPrefix: 'E01',
    maxSupply: 250,
  },
  {
    name: 'VICTOR HUGO',
    category: 'HISTORIQUE',
    rarity: 'LEGENDAIRE',
    imageUrl: '/cards/victor-hugo.png',
    atk: 114,
    def: 108,
    tag: 'PATRIMOINE',
    serialPrefix: 'L01',
    maxSupply: 100,
  },
  {
    name: 'HIOUGO',
    category: 'FICTIF',
    rarity: 'MYTHIQUE',
    imageUrl: '/cards/hiougo.png',
    atk: 120,
    def: 120,
    tag: 'ORIGINEL',
    serialPrefix: 'M01',
    maxSupply: 1,
  },
] as const;

function formatTimerParts(totalSeconds: number): {
  hours: string;
  minutes: string;
  seconds: string;
} {
  const safe = Math.max(0, totalSeconds);
  const hours = String(Math.floor(safe / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((safe % 3600) / 60)).padStart(2, '0');
  const seconds = String(safe % 60).padStart(2, '0');
  return { hours, minutes, seconds };
}

export function Home() {
  const { navigate } = useRouter();
  const [cards, setCards] = useState<CardRow[]>([]);
  const [loadingCards, setLoadingCards] = useState<boolean>(true);
  const [dropTitle, setDropTitle] = useState<string>(
    'The Real Hugos — Edition 305'
  );
  const [activeCategory, setActiveCategory] = useState<'TOUTES' | Category>(
    'TOUTES'
  );
  const [selectedCard, setSelectedCard] = useState<InspectableCard | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(INITIAL_TIMER_SECONDS);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) =>
        prev > 0 ? prev - 1 : INITIAL_TIMER_SECONDS
      );
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    let mounted = true;

    async function loadHomeData() {
      const [catalogCards, liveDrop] = await Promise.all([
        getCatalogCards(),
        getLiveDrop('DROP-01'),
      ]);

      if (!mounted) return;

      if (liveDrop?.name) {
        setDropTitle(liveDrop.name);
      }

      setCards(catalogCards);
      setLoadingCards(false);
    }

    void loadHomeData();

    return () => {
      mounted = false;
    };
  }, []);

  /** 1 carte réelle tirée de Supabase pour chacune des 5 raretés (COMMUN → MYTHIQUE) */
  const fiveRarityShowcase = useMemo<InspectableCard[]>(() => {
    if (cards.length === 0) return [...FALLBACK_FIVE_RARITY];

    return RARITIES.map((rarity, idx) => {
      const match = cards.find((c) => c.rarity === rarity);
      if (!match) return FALLBACK_FIVE_RARITY[idx];
      return {
        id: match.id,
        name: match.name,
        category: match.category,
        rarity: match.rarity,
        imageUrl: match.image_url,
        atk: match.atk,
        def: match.def,
        tag: match.tag,
        serialPrefix: match.serial_prefix,
        maxSupply: match.max_supply,
      };
    });
  }, [cards]);

  /** Cartes phares triées par rareté décroissante (Mythiques & Légendaires en tête) */
  const featuredCards = useMemo(() => {
    const pool =
      activeCategory === 'TOUTES'
        ? cards
        : cards.filter((c) => c.category === activeCategory);

    return [...pool]
      .sort((a, b) => {
        const rarityDiff = RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity];
        if (rarityDiff !== 0) return rarityDiff;
        return b.atk + b.def - (a.atk + a.def);
      })
      .slice(0, 8);
  }, [cards, activeCategory]);

  const timer = formatTimerParts(secondsLeft);

  return (
    <div className="bg-paper-grain">
      {/* =========================================================
          1. HERO INDUSTRIEL BRUT — SACHET 3D ALUMINIUM VIERGE D'USINE
         ========================================================= */}
      <section className="relative overflow-hidden border-b-2 border-carbon bg-carbon-grid text-[#D6D3CB]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 md:py-16 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <div className="mb-5 inline-flex items-center gap-2.5 border border-[#6E7278]/60 bg-[#141517] px-3 py-1.5 font-mono text-[11px] font-bold tracking-wider uppercase">
              <span className="h-2 w-2 bg-signal" />
              <span>DROP-01 // {dropTitle}</span>
            </div>

            <h1 className="font-display text-4xl leading-[0.94] font-bold tracking-tight uppercase sm:text-6xl lg:text-7xl">
              ALUMINIUM BRUT.
              <br />
              <span className="text-[#9EA4AC]">500 HUGOS.</span>
              <br />
              5 RARETÉS.
            </h1>

            <p className="mt-5 max-w-xl font-mono text-xs leading-relaxed text-[#9EA4AC] sm:text-sm">
              Sachet Mylar en feuille d’aluminium laminé froid 120µm, non
              personnalisé à la sortie d’usine. Tire la languette supérieure
              pour déchirer l’aluminium et découvrir 5 cartes tirées parmi les
              500 références officielles — dont 2 Mythiques uniques (1/1).
            </p>

            <div className="mt-7 grid max-w-xl grid-cols-2 border border-[#6E7278]/50 bg-[#141517] font-mono sm:grid-cols-4">
              <div className="border-r border-b border-[#6E7278]/40 p-3 sm:border-b-0">
                <div className="text-[9px] text-concrete uppercase">EDITION</div>
                <div className="mt-1 text-xs font-bold text-[#E2E4E8]">
                  500 CARTES
                </div>
              </div>
              <div className="border-b border-[#6E7278]/40 p-3 sm:border-r sm:border-b-0">
                <div className="text-[9px] text-concrete uppercase">MYTHIQUE</div>
                <div className="mt-1 text-xs font-bold text-[#E2E4E8]">
                  2 UNITÉS (1/1)
                </div>
              </div>
              <div className="border-r border-[#6E7278]/40 p-3">
                <div className="text-[9px] text-concrete uppercase">BOOSTER</div>
                <div className="mt-1 text-xs font-bold text-[#E2E4E8]">
                  05 CARTES
                </div>
              </div>
              <div className="p-3">
                <div className="text-[9px] text-concrete uppercase">
                  CYCLE LOT
                </div>
                <div className="mt-1 text-xs font-bold text-signal">
                  {timer.hours}:{timer.minutes}:{timer.seconds}
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/open"
                className="alu-brushed inline-flex items-center gap-3 border-2 border-carbon px-7 py-4 font-mono text-sm font-bold tracking-wider text-carbon uppercase shadow-[5px_5px_0px_0px_#0B0C0E] transition-transform hover:-translate-y-0.5"
              >
                <PackageOpen className="h-4 w-4" />
                Déchirer un sachet 3D
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                to="/catalog"
                className="inline-flex items-center gap-2 border border-[#6E7278]/60 bg-[#1B1D21] px-5 py-4 font-mono text-xs font-bold text-[#D6D3CB] uppercase transition-colors hover:border-[#D6D3CB]"
              >
                Catalogue complet ({cards.length || 500})
              </Link>
            </div>

            <div className="mt-8">
              <MicroStampsRow dark />
            </div>
          </div>

          <div className="relative flex flex-col items-center justify-center lg:col-span-5">
            <BoosterPack onClick={() => navigate('/open')} size="xl" />
            <div className="mt-3 font-mono text-[10px] tracking-widest text-concrete uppercase">
              [ SACHET 3D ALUMINIUM BRUT — CLIQUER POUR OUVRIR ]
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          2. BANDEAU CONVOYEUR TÔLE D'ALUMINIUM BROSSÉ
         ========================================================= */}
      <div className="alu-brushed overflow-hidden border-b-2 border-carbon py-2 text-carbon">
        <div className="animate-marquee flex items-center gap-8 font-mono text-[11px] font-bold tracking-widest uppercase">
          {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => (
            <span key={idx} className="inline-flex items-center gap-4">
              <span>{item}</span>
              <HypeStar className="h-3.5 w-3.5 shrink-0 text-carbon/70" />
            </span>
          ))}
        </div>
      </div>

      {/* =========================================================
          2B. CHAÎNE DE FABRICATION — LES 5 ÉTAPES D'ÉVOLUTION USINE
         ========================================================= */}
      <section className="border-b-2 border-carbon bg-[#16181B] py-14 text-[#D6D3CB]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col justify-between gap-4 border-b border-white/15 pb-5 md:flex-row md:items-end">
            <div>
              <div className="mb-2 inline-block border border-[#6E7278]/60 bg-[#141517] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#B8BCC2] uppercase">
                CHAÎNE DE PRODUCTION // DU CARTON BRUT AU MASTER SCELLÉ 1/1
              </div>
              <h2 className="font-display text-3xl font-bold tracking-tight uppercase sm:text-4xl">
                LES 5 ÉTAPES D’ÉVOLUTION D’UNE CARTE
              </h2>
            </div>

            <div className="flex flex-wrap gap-2 font-mono text-[10px] font-bold uppercase">
              {RARITIES.map((r) => (
                <span
                  key={r}
                  className="border border-white/15 bg-[#111215] px-2 py-1 text-[#C8CCD0]"
                >
                  {FACTORY_STAGE_META[r].stepNumber} {getRarityDisplayLabel(r)}:{' '}
                  {RARITY_TOTALS[r]}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-stretch justify-center gap-5">
            {fiveRarityShowcase.map((item) => {
              const meta = FACTORY_STAGE_META[item.rarity];
              return (
                <div
                  key={item.rarity}
                  className="flex flex-col items-center gap-2.5"
                >
                  <div className="w-[264px] border border-white/15 bg-[#111215] px-2.5 py-1.5 font-mono text-[10px]">
                    <div className="font-bold text-white uppercase">
                      ÉTAPE {meta.stepNumber} //{' '}
                      {getRarityDisplayLabel(item.rarity)}
                    </div>
                    <div className="truncate text-[9px] text-concrete">
                      {meta.stageTitle}
                    </div>
                  </div>

                  <HugoCard
                    name={item.name}
                    category={item.category}
                    rarity={item.rarity}
                    imageUrl={item.imageUrl}
                    atk={item.atk}
                    def={item.def}
                    tag={item.tag ?? undefined}
                    serialPrefix={item.serialPrefix}
                    maxSupply={item.maxSupply}
                    serial={item.serial}
                    onClick={() => setSelectedCard(item)}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =========================================================
          3. APERÇU DES CARTES PHARES (BASE SUPABASE 500 CARTES)
         ========================================================= */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 border-b-2 border-carbon pb-5 md:flex-row md:items-end">
          <div>
            <div className="mb-2 inline-block border border-carbon bg-carbon px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#D6D3CB] uppercase">
              EXTRACTION SUPABASE LIVE // {cards.length || 500} CARTES
            </div>
            <h2 className="font-display text-3xl font-bold tracking-tight uppercase sm:text-5xl">
              CARTES PHARES DE L’EDITION 305
            </h2>
          </div>

          <Link
            to="/catalog"
            className="alu-brushed inline-flex items-center gap-2 self-start border-2 border-carbon px-4 py-2 font-mono text-xs font-bold text-carbon uppercase shadow-brutal-sm md:self-auto"
          >
            Explorer les {cards.length || 500} cartes
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mb-8 inline-flex flex-wrap border-2 border-carbon bg-[#DFDDD6]">
          {(['TOUTES', ...CATEGORIES] as const).map((cat, idx) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`cursor-pointer px-4 py-2 font-mono text-xs font-bold uppercase transition-colors ${
                  idx > 0 ? 'border-l-2 border-carbon' : ''
                } ${
                  active
                    ? 'bg-carbon text-[#D6D3CB]'
                    : 'text-carbon hover:bg-[#C8C5BC]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {loadingCards ? (
          <div className="grid grid-cols-1 place-items-center gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-[368px] w-[262px] animate-pulse rounded-[12px] border-2 border-carbon bg-concrete/20 p-3 shadow-brutal"
              />
            ))}
          </div>
        ) : featuredCards.length === 0 ? (
          <div className="border-2 border-carbon bg-[#E2E0D8] p-10 text-center shadow-brutal">
            <p className="font-display text-2xl font-bold uppercase">
              Aucune carte enregistrée dans cette catégorie
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 place-items-center gap-7 sm:grid-cols-2 lg:grid-cols-4">
            {featuredCards.map((card, index) => (
              <motion.div
                key={card.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: index * 0.035 }}
              >
                <HugoCard
                  name={card.name}
                  category={card.category}
                  rarity={card.rarity}
                  imageUrl={card.image_url}
                  atk={card.atk}
                  def={card.def}
                  tag={card.tag ?? undefined}
                  serialPrefix={card.serial_prefix}
                  maxSupply={card.max_supply}
                  onClick={() =>
                    setSelectedCard({
                      id: card.id,
                      name: card.name,
                      category: card.category,
                      rarity: card.rarity,
                      imageUrl: card.image_url,
                      atk: card.atk,
                      def: card.def,
                      tag: card.tag,
                      serialPrefix: card.serial_prefix,
                      maxSupply: card.max_supply,
                    })
                  }
                />
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* =========================================================
          4. JOURNAL BRUT DE SORTIE D'USINE
         ========================================================= */}
      <section className="border-t-2 border-carbon bg-[#CAC7BE] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <div className="mb-2 inline-block border border-carbon bg-[#16181B] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#B8BCC2] uppercase">
                JOURNAL DE LIGNE // SORTIES RÉCENTES
              </div>
              <h2 className="font-display text-3xl font-bold tracking-tight uppercase sm:text-4xl">
                REGISTRE DES LOTS CONDITIONNÉS
              </h2>
            </div>

            <WorldwideStamp className="self-start md:self-auto" />
          </div>

          <div className="overflow-x-auto border-2 border-carbon bg-[#DFDDD6] shadow-brutal">
            <table className="w-full border-collapse text-left font-mono text-xs">
              <thead>
                <tr className="border-b-2 border-carbon bg-[#16181B] text-[10px] text-[#B8BCC2] uppercase">
                  <th className="px-4 py-3">RÉF. LOT</th>
                  <th className="px-4 py-3">UNITÉ HUGO</th>
                  <th className="px-4 py-3">CATÉGORIE</th>
                  <th className="px-4 py-3">RARETÉ</th>
                  <th className="px-4 py-3">MATRICULE</th>
                  <th className="px-4 py-3">OPÉRATEUR</th>
                  <th className="px-4 py-3 text-right">HORODATAGE</th>
                </tr>
              </thead>
              <tbody>
                {RECENT_MARKET_SALES.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() =>
                      setSelectedCard({
                        name: row.cardName,
                        category: row.category,
                        rarity: row.rarity,
                        imageUrl: row.imageUrl,
                        atk: row.atk,
                        def: row.def,
                        tag: row.tag,
                        serial: row.serial,
                      })
                    }
                    className="cursor-pointer border-b border-carbon/30 transition-colors hover:bg-[#CECBC2]"
                  >
                    <td className="px-4 py-3.5 font-bold text-concrete">
                      {row.batchRef}
                    </td>
                    <td className="px-4 py-3.5 font-display text-base font-bold text-carbon uppercase">
                      {row.cardName}
                    </td>
                    <td className="px-4 py-3.5">{row.category}</td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-block border border-carbon px-2 py-0.5 text-[10px] font-bold uppercase ${
                          row.rarity === 'MYTHIQUE'
                            ? 'stage5-mythic-rim text-[#111215]'
                            : row.rarity === 'LEGENDAIRE'
                              ? 'bg-[#C6FF00] text-[#111215]'
                              : row.rarity === 'EPIQUE'
                                ? 'stage3-anodized-steel text-white'
                                : 'bg-[#FF4500] text-white'
                        }`}
                      >
                        {getRarityDisplayLabel(row.rarity)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-bold">{row.serial}</td>
                    <td className="px-4 py-3.5 text-concrete">
                      {row.operatorId}
                    </td>
                    <td className="px-4 py-3.5 text-right font-bold">
                      {row.timeAgo}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <CardDetailModal
        card={selectedCard}
        onClose={() => setSelectedCard(null)}
      />
    </div>
  );
}
