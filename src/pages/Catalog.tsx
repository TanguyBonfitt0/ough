import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Lock,
  PackageOpen,
  Search,
  UserRound,
  X,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { getCatalogCards } from '../lib/catalogCache';
import { sanitizeSearchQuery } from '../lib/security';
import { Link, useRouter } from '../lib/router';
import { useAuth } from '../context/AuthContext';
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
  type Rarity,
} from '../types/card';
import { CardDetailModal } from '../components/CardDetailModal';
import { HugoCard } from '../components/HugoCard';

type OwnershipFilter = 'TOUTES' | 'POSSÉDÉES' | 'MANQUANTES';
type CatalogSort = 'serial' | 'rarity' | 'name' | 'atk' | 'def';

interface OwnedMeta {
  count: number;
  bestMint: number;
  allMints: number[];
}

const PAGE_SIZE = 24;

export function Catalog() {
  const { navigate } = useRouter();
  const { user, openAuthModal } = useAuth();

  const [cards, setCards] = useState<CardRow[]>([]);
  const [ownedByCardId, setOwnedByCardId] = useState<Record<string, OwnedMeta>>(
    {}
  );
  const [loading, setLoading] = useState<boolean>(true);

  const [selectedCategory, setSelectedCategory] = useState<'TOUTES' | Category>(
    'TOUTES'
  );
  const [selectedRarity, setSelectedRarity] = useState<'TOUTES' | Rarity>(
    'TOUTES'
  );
  const [ownershipFilter, setOwnershipFilter] =
    useState<OwnershipFilter>('TOUTES');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const deferredSearch = useDeferredValue(searchQuery);
  const [sortBy, setSortBy] = useState<CatalogSort>('rarity');
  const [page, setPage] = useState<number>(1);
  const [inspectedCard, setInspectedCard] = useState<InspectableCard | null>(
    null
  );

  // Requête exacte du guide Supabase : 500 cartes triées par serial_prefix
  useEffect(() => {
    let mounted = true;

    async function loadCatalog() {
      const cardsPromise = getCatalogCards();

      const userCardsPromise = user
        ? supabase.from('user_cards').select('card_id, mint_number')
        : Promise.resolve({ data: null, error: null });

      const [catalogCards, userCardsRes] = await Promise.all([
        cardsPromise,
        userCardsPromise,
      ]);

      if (!mounted) return;

      setCards(catalogCards);

      const map: Record<string, OwnedMeta> = {};
      if (userCardsRes.data) {
        for (const row of userCardsRes.data as {
          card_id: string;
          mint_number: number;
        }[]) {
          const prev = map[row.card_id];
          if (!prev) {
            map[row.card_id] = {
              count: 1,
              bestMint: row.mint_number,
              allMints: [row.mint_number],
            };
          } else {
            prev.count += 1;
            if (row.mint_number < prev.bestMint) {
              prev.bestMint = row.mint_number;
            }
            prev.allMints.push(row.mint_number);
          }
        }
        for (const key of Object.keys(map)) {
          map[key].allMints.sort((a, b) => a - b);
        }
      }

      setOwnedByCardId(map);
      setLoading(false);
    }

    void loadCatalog();

    return () => {
      mounted = false;
    };
  }, [user]);

  const ownedUniqueCount = useMemo(
    () => cards.filter((c) => Boolean(ownedByCardId[c.id])).length,
    [cards, ownedByCardId]
  );

  const rarityBreakdown = useMemo(() => {
    const totals: Record<Rarity, { total: number; owned: number }> = {
      MYTHIQUE: { total: 0, owned: 0 },
      LEGENDAIRE: { total: 0, owned: 0 },
      EPIQUE: { total: 0, owned: 0 },
      RARE: { total: 0, owned: 0 },
      COMMUN: { total: 0, owned: 0 },
    };
    for (const c of cards) {
      totals[c.rarity].total += 1;
      if (ownedByCardId[c.id]) {
        totals[c.rarity].owned += 1;
      }
    }
    return totals;
  }, [cards, ownedByCardId]);

  const completionPercent =
    cards.length > 0 ? Math.round((ownedUniqueCount / cards.length) * 100) : 0;

  const filteredAndSortedCards = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();

    const filtered = cards.filter((card) => {
      const isOwned = Boolean(ownedByCardId[card.id]);

      if (ownershipFilter === 'POSSÉDÉES' && !isOwned) return false;
      if (ownershipFilter === 'MANQUANTES' && isOwned) return false;

      if (
        selectedCategory !== 'TOUTES' &&
        card.category !== selectedCategory
      ) {
        return false;
      }

      if (selectedRarity !== 'TOUTES' && card.rarity !== selectedRarity) {
        return false;
      }

      if (q) {
        const matchName = card.name.toLowerCase().includes(q);
        const matchTag = card.tag?.toLowerCase().includes(q) ?? false;
        const matchPrefix = card.serial_prefix.toLowerCase().includes(q);
        if (!matchName && !matchTag && !matchPrefix) return false;
      }

      return true;
    });

    filtered.sort((a, b) => {
      if (sortBy === 'serial') {
        return a.serial_prefix.localeCompare(b.serial_prefix, 'fr', {
          numeric: true,
        });
      }
      if (sortBy === 'name') {
        return a.name.localeCompare(b.name, 'fr');
      }
      if (sortBy === 'atk') {
        return b.atk - a.atk;
      }
      if (sortBy === 'def') {
        return b.def - a.def;
      }
      const rarityDiff = RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity];
      if (rarityDiff !== 0) return rarityDiff;
      return a.serial_prefix.localeCompare(b.serial_prefix, 'fr', {
        numeric: true,
      });
    });

    return filtered;
  }, [
    cards,
    ownedByCardId,
    ownershipFilter,
    selectedCategory,
    selectedRarity,
    deferredSearch,
    sortBy,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAndSortedCards.length / PAGE_SIZE)
  );
  const safePage = Math.min(page, totalPages);

  const paginatedCards = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredAndSortedCards.slice(start, start + PAGE_SIZE);
  }, [filteredAndSortedCards, safePage]);

  const pageNumbers = useMemo(() => {
    const windowSize = 5;
    let start = Math.max(1, safePage - Math.floor(windowSize / 2));
    const end = Math.min(totalPages, start + windowSize - 1);
    start = Math.max(1, end - windowSize + 1);
    const arr: number[] = [];
    for (let i = start; i <= end; i++) arr.push(i);
    return arr;
  }, [safePage, totalPages]);

  const goToPage = (nextPage: number) => {
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetFilters = () => {
    setSelectedCategory('TOUTES');
    setSelectedRarity('TOUTES');
    setOwnershipFilter('TOUTES');
    setSearchQuery('');
    setPage(1);
  };

  const rangeStart =
    filteredAndSortedCards.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(
    safePage * PAGE_SIZE,
    filteredAndSortedCards.length
  );

  return (
    <div className="min-h-[calc(100vh-68px)] bg-paper-grain py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col justify-between gap-6 border-b-2 border-carbon pb-6 lg:flex-row lg:items-end">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 border border-carbon bg-carbon px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#D6D3CB] uppercase">
              <BookOpen className="h-3.5 w-3.5" />
              NOMENCLATURE OFFICIELLE // EDITION 305 ({cards.length || 500}{' '}
              CARTES)
            </div>
            <h1 className="font-display text-4xl font-bold tracking-tight uppercase sm:text-5xl">
              CATALOGUE DES 500 HUGOS
            </h1>
            <p className="mt-1 font-mono text-xs text-concrete">
              Parcours les 500 références réparties sur 5 raretés. Les cartes
              manquantes apparaissent verrouillées.
            </p>
          </div>

          {user ? (
            <div className="w-full max-w-sm border-2 border-carbon bg-[#DFDDD6] p-4 shadow-brutal-sm">
              <div className="mb-1.5 flex items-center justify-between font-mono text-xs font-bold uppercase">
                <span>PROGRESSION GLOBALE</span>
                <span>
                  {ownedUniqueCount} / {cards.length || 500} ({completionPercent}
                  %)
                </span>
              </div>
              <div className="h-3 w-full border-2 border-carbon bg-[#16181B]">
                <div
                  style={{ width: `${completionPercent}%` }}
                  className="alu-brushed h-full transition-all duration-500"
                />
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 border-2 border-carbon bg-[#DFDDD6] p-3.5 shadow-brutal-sm">
              <div className="font-mono text-xs text-carbon">
                <div className="font-bold uppercase">CONSULTATION LIBRE</div>
                <div className="text-[11px] text-concrete">
                  Connecte-toi pour suivre tes cartes manquantes.
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  openAuthModal(
                    'Identifie-toi pour croiser le catalogue avec ta collection.'
                  )
                }
                className="alu-brushed inline-flex shrink-0 cursor-pointer items-center gap-1.5 border border-carbon px-3 py-1.5 font-mono text-xs font-bold text-carbon uppercase"
              >
                <UserRound className="h-3.5 w-3.5" />
                Accès
              </button>
            </div>
          )}
        </div>

        {/* Répartition interactive par étape de fabrication (clic direct pour filtrer) */}
        <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {([...RARITIES].reverse() as Rarity[]).map((rar) => {
            const info = rarityBreakdown[rar];
            const totalCount = info.total || RARITY_TOTALS[rar];
            const isSelected = selectedRarity === rar;
            const stageNum = FACTORY_STAGE_META[rar].stepNumber;

            return (
              <button
                key={rar}
                type="button"
                onClick={() => {
                  setSelectedRarity(isSelected ? 'TOUTES' : rar);
                  setPage(1);
                }}
                className={`cursor-pointer border-2 border-carbon p-2.5 text-left font-mono transition-transform hover:-translate-y-0.5 ${
                  isSelected
                    ? 'bg-carbon text-[#D6D3CB] shadow-brutal-sm'
                    : 'bg-[#DFDDD6] text-carbon'
                }`}
              >
                <div className="text-[10px] font-bold uppercase opacity-80">
                  [{stageNum}] {getRarityDisplayLabel(rar)}
                </div>
                <div className="mt-0.5 text-sm font-bold">
                  {user ? `${info.owned} / ${totalCount}` : `${totalCount} CARTES`}
                </div>
              </button>
            );
          })}
        </div>

        {/* Barre de recherche & filtres */}
        <div className="mb-6 space-y-4 border-2 border-carbon bg-[#DFDDD6] p-4 shadow-brutal">
          <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-concrete" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(sanitizeSearchQuery(e.target.value));
                  setPage(1);
                }}
                placeholder="Rechercher par nom (HIOUGO, VICTOR...), tag ou préfixe (M01, L01, C001)..."
                className="w-full border-2 border-carbon bg-[#EAE8E2] py-2 pr-9 pl-9 font-mono text-xs text-carbon placeholder:text-concrete focus:bg-white focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setPage(1);
                  }}
                  aria-label="Effacer"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-concrete hover:text-carbon"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {user && (
                <div className="inline-flex border-2 border-carbon bg-[#16181B]">
                  {(
                    ['TOUTES', 'POSSÉDÉES', 'MANQUANTES'] as OwnershipFilter[]
                  ).map((status, idx) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => {
                        setOwnershipFilter(status);
                        setPage(1);
                      }}
                      className={`cursor-pointer px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase ${
                        idx > 0 ? 'border-l-2 border-carbon' : ''
                      } ${
                        ownershipFilter === status
                          ? 'alu-brushed text-carbon'
                          : 'text-[#B8BCC2] hover:text-white'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              )}

              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as CatalogSort);
                  setPage(1);
                }}
                aria-label="Trier le catalogue"
                className="cursor-pointer border-2 border-carbon bg-[#EAE8E2] px-3 py-2 font-mono text-xs font-bold uppercase focus:outline-none"
              >
                <option value="rarity">Tri : Rareté (Mythique → Commun)</option>
                <option value="serial">Tri : Série (serial_prefix)</option>
                <option value="name">Tri : Nom (A → Z)</option>
                <option value="atk">Tri : Attaque (ATK)</option>
                <option value="def">Tri : Défense (DEF)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3 border-t border-carbon/20 pt-3 lg:flex-row lg:items-center">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 font-mono text-[10px] font-bold text-concrete uppercase">
                CATÉGORIE :
              </span>
              {(['TOUTES', ...CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat);
                    setPage(1);
                  }}
                  className={`cursor-pointer border border-carbon px-2.5 py-1 font-mono text-[11px] font-bold uppercase ${
                    selectedCategory === cat
                      ? 'bg-carbon text-[#D6D3CB]'
                      : 'bg-[#D6D3CB] text-carbon hover:bg-[#C6C3BA]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 font-mono text-[10px] font-bold text-concrete uppercase">
                RARETÉ :
              </span>
              {(['TOUTES', ...RARITIES] as const).map((rar) => (
                <button
                  key={rar}
                  type="button"
                  onClick={() => {
                    setSelectedRarity(rar);
                    setPage(1);
                  }}
                  className={`cursor-pointer border border-carbon px-2.5 py-1 font-mono text-[11px] font-bold uppercase ${
                    selectedRarity === rar
                      ? 'bg-carbon text-[#D6D3CB]'
                      : 'bg-[#D6D3CB] text-carbon hover:bg-[#C6C3BA]'
                  }`}
                >
                  {rar === 'TOUTES' ? 'TOUTES' : getRarityDisplayLabel(rar)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Compteur résultats + pagination rapide en haut */}
        {!loading && filteredAndSortedCards.length > 0 && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2 font-mono text-xs font-bold text-concrete uppercase">
            <span>
              AFFICHAGE {rangeStart}–{rangeEnd} SUR{' '}
              {filteredAndSortedCards.length} CARTES
            </span>
            <span>
              PAGE {safePage} / {totalPages}
            </span>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 place-items-center gap-7 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="h-[368px] w-[262px] animate-pulse rounded-[12px] border-2 border-carbon bg-concrete/20 p-3 shadow-brutal"
              />
            ))}
          </div>
        ) : filteredAndSortedCards.length === 0 ? (
          <div className="border-2 border-carbon bg-[#DFDDD6] p-10 text-center shadow-brutal">
            <h2 className="font-display text-2xl font-bold uppercase">
              AUCUNE CARTE TROUVÉE
            </h2>
            <button
              type="button"
              onClick={resetFilters}
              className="alu-brushed mt-4 cursor-pointer border-2 border-carbon px-4 py-2 font-mono text-xs font-bold text-carbon uppercase"
            >
              Réinitialiser les filtres
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 place-items-center gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {paginatedCards.map((card, index) => {
                const ownedInfo = ownedByCardId[card.id];
                const isOwned = Boolean(ownedInfo);
                const isLocked = Boolean(user && !isOwned);

                return (
                  <motion.div
                    key={card.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.2,
                      delay: Math.min(index * 0.02, 0.25),
                    }}
                    className="flex flex-col items-center gap-2"
                  >
                    <HugoCard
                      name={card.name}
                      category={card.category}
                      rarity={card.rarity}
                      imageUrl={card.image_url}
                      atk={card.atk}
                      def={card.def}
                      tag={card.tag ?? undefined}
                      mintNumber={ownedInfo?.bestMint}
                      serialPrefix={card.serial_prefix}
                      maxSupply={card.max_supply}
                      ownedCount={ownedInfo?.count}
                      locked={isLocked}
                      onClick={() => {
                        if (isLocked) {
                          navigate('/open');
                        } else {
                          setInspectedCard({
                            id: card.id,
                            name: card.name,
                            category: card.category,
                            rarity: card.rarity,
                            imageUrl: card.image_url,
                            atk: card.atk,
                            def: card.def,
                            tag: card.tag,
                            mintNumber: ownedInfo?.bestMint,
                            serialPrefix: card.serial_prefix,
                            maxSupply: card.max_supply,
                            ownedCount: ownedInfo?.count,
                            allMints: ownedInfo?.allMints,
                          });
                        }
                      }}
                    />

                    {user && (
                      <div className="flex w-[264px] items-center justify-between border-2 border-carbon bg-[#DFDDD6] px-2.5 py-1 font-mono text-[10px] font-bold uppercase">
                        {isOwned ? (
                          <>
                            <span className="inline-flex items-center gap-1 text-carbon">
                              <Check className="h-3.5 w-3.5" />
                              POSSÉDÉE ({ownedInfo.count})
                            </span>
                            <span className="text-concrete">
                              #{String(ownedInfo.bestMint).padStart(3, '0')}
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="inline-flex items-center gap-1 text-concrete">
                              <Lock className="h-3 w-3 text-signal" />
                              MANQUANTE
                            </span>
                            <Link
                              to="/open"
                              className="inline-flex items-center gap-1 text-carbon underline hover:text-signal"
                            >
                              <PackageOpen className="h-3 w-3" />
                              DROP-01
                            </Link>
                          </>
                        )}
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>

            {/* Barre de pagination complète pour les 500 cartes */}
            {totalPages > 1 && (
              <div className="mt-12 flex flex-col items-center justify-between gap-4 border-2 border-carbon bg-[#DFDDD6] p-4 font-mono text-xs font-bold shadow-brutal-sm sm:flex-row">
                <span className="text-concrete uppercase">
                  {rangeStart}–{rangeEnd} / {filteredAndSortedCards.length}{' '}
                  CARTES
                </span>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => goToPage(safePage - 1)}
                    className="inline-flex cursor-pointer items-center gap-1 border-2 border-carbon bg-[#EAE8E2] px-3 py-1.5 uppercase disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Préc.
                  </button>

                  {pageNumbers[0] > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => goToPage(1)}
                        className="cursor-pointer border-2 border-carbon bg-[#EAE8E2] px-3 py-1.5 hover:bg-[#CECBC2]"
                      >
                        1
                      </button>
                      {pageNumbers[0] > 2 && (
                        <span className="px-1 text-concrete">...</span>
                      )}
                    </>
                  )}

                  {pageNumbers.map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => goToPage(num)}
                      className={`cursor-pointer border-2 border-carbon px-3 py-1.5 ${
                        num === safePage
                          ? 'bg-carbon text-[#D6D3CB]'
                          : 'bg-[#EAE8E2] text-carbon hover:bg-[#CECBC2]'
                      }`}
                    >
                      {num}
                    </button>
                  ))}

                  {pageNumbers[pageNumbers.length - 1] < totalPages && (
                    <>
                      {pageNumbers[pageNumbers.length - 1] < totalPages - 1 && (
                        <span className="px-1 text-concrete">...</span>
                      )}
                      <button
                        type="button"
                        onClick={() => goToPage(totalPages)}
                        className="cursor-pointer border-2 border-carbon bg-[#EAE8E2] px-3 py-1.5 hover:bg-[#CECBC2]"
                      >
                        {totalPages}
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => goToPage(safePage + 1)}
                    className="inline-flex cursor-pointer items-center gap-1 border-2 border-carbon bg-[#EAE8E2] px-3 py-1.5 uppercase disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Suiv.
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <CardDetailModal
        card={inspectedCard}
        onClose={() => setInspectedCard(null)}
      />
    </div>
  );
}
