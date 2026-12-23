import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Grid2x2,
  Hash,
  Layers,
  Lock,
  PackageOpen,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { sanitizeSearchQuery, toSafeUserError } from '../lib/security';
import { Link } from '../lib/router';
import { useAuth } from '../context/AuthContext';
import { useConsent } from '../context/ConsentContext';
import {
  CATEGORIES,
  RARITIES,
  RARITY_RANK,
  RARITY_TOTALS,
  getRarityDisplayLabel,
  normalizeUserCardRow,
  type Category,
  type GroupedUserCard,
  type InspectableCard,
  type Rarity,
  type UserCardRow,
  type UserCardWithDetails,
} from '../types/card';
import { CardDetailModal } from '../components/CardDetailModal';
import { HugoCard } from '../components/HugoCard';

type ViewMode = 'grouped' | 'individual';
type SortOption = 'recent' | 'rarity' | 'mint' | 'atk' | 'def';

const PAGE_SIZE = 24;

export function Collection() {
  const { user, loading: authLoading, openAuthModal } = useAuth();
  const { getOptionalPref, setOptionalPref } = useConsent();

  const [fetchedCards, setFetchedCards] = useState<UserCardWithDetails[]>([]);
  const [loadedForKey, setLoadedForKey] = useState<string | null>(null);
  const [syncNonce, setSyncNonce] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    const saved = getOptionalPref('collection_view');
    return saved === 'individual' ? 'individual' : 'grouped';
  });
  const [selectedCategory, setSelectedCategory] = useState<'TOUTES' | Category>(
    'TOUTES'
  );
  const [selectedRarity, setSelectedRarity] = useState<'TOUTES' | Rarity>(
    'TOUTES'
  );
  const [searchQuery, setSearchQuery] = useState<string>('');
  const deferredSearch = useDeferredValue(searchQuery);
  const [sortBy, setSortBy] = useState<SortOption>('recent');
  const [page, setPage] = useState<number>(1);
  const [inspectedCard, setInspectedCard] = useState<InspectableCard | null>(
    null
  );

  const currentRequestKey = user ? `${user.id}:${syncNonce}` : null;
  const loading = Boolean(user && loadedForKey !== currentRequestKey);
  const userCards = useMemo(
    () => (user ? fetchedCards : []),
    [user, fetchedCards]
  );

  const triggerSync = useCallback(() => {
    setErrorMsg(null);
    setSyncNonce((n) => n + 1);
  }, []);

  // Requête exacte du guide Supabase (jointure user_cards -> cards)
  useEffect(() => {
    if (authLoading || !user || !currentRequestKey) return;

    let mounted = true;
    const targetKey = currentRequestKey;

    supabase
      .from('user_cards')
      .select('id, mint_number, obtained_at, cards(*)')
      .order('obtained_at', { ascending: false })
      .then(({ data, error }) => {
        if (!mounted) return;
        if (error) {
          setErrorMsg(
            toSafeUserError(
              error.message,
              'Impossible de charger ta collection. Vérifie ta connexion.'
            )
          );
          setLoadedForKey(targetKey);
          return;
        }

        const normalized: UserCardWithDetails[] = [];
        for (const row of (data ?? []) as unknown as UserCardRow[]) {
          const item = normalizeUserCardRow(row);
          if (item) normalized.push(item);
        }

        setErrorMsg(null);
        setFetchedCards(normalized);
        setLoadedForKey(targetKey);
      });

    return () => {
      mounted = false;
    };
  }, [authLoading, user, currentRequestKey]);

  const stats = useMemo(() => {
    const uniqueIds = new Set<string>();
    const counts: Record<Rarity, number> = {
      MYTHIQUE: 0,
      LEGENDAIRE: 0,
      EPIQUE: 0,
      RARE: 0,
      COMMUN: 0,
    };

    for (const item of userCards) {
      uniqueIds.add(item.card_id);
      counts[item.card.rarity] += 1;
    }

    return {
      total: userCards.length,
      unique: uniqueIds.size,
      duplicates: Math.max(0, userCards.length - uniqueIds.size),
      counts,
    };
  }, [userCards]);

  const filteredRawCards = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return userCards.filter((item) => {
      if (
        selectedCategory !== 'TOUTES' &&
        item.card.category !== selectedCategory
      ) {
        return false;
      }
      if (selectedRarity !== 'TOUTES' && item.card.rarity !== selectedRarity) {
        return false;
      }
      if (q) {
        const matchName = item.card.name.toLowerCase().includes(q);
        const matchTag = item.card.tag?.toLowerCase().includes(q) ?? false;
        const matchPrefix = item.card.serial_prefix.toLowerCase().includes(q);
        const matchMint = String(item.mint_number).includes(q);
        if (!matchName && !matchTag && !matchPrefix && !matchMint) return false;
      }
      return true;
    });
  }, [userCards, selectedCategory, selectedRarity, deferredSearch]);

  const groupedCards = useMemo<GroupedUserCard[]>(() => {
    const map = new Map<string, GroupedUserCard>();

    for (const item of filteredRawCards) {
      const existing = map.get(item.card_id);
      if (!existing) {
        map.set(item.card_id, {
          card: item.card,
          count: 1,
          bestMint: item.mint_number,
          latestObtainedAt: item.obtained_at,
          instances: [
            {
              id: item.id,
              mint_number: item.mint_number,
              obtained_at: item.obtained_at,
            },
          ],
        });
      } else {
        existing.count += 1;
        if (item.mint_number < existing.bestMint) {
          existing.bestMint = item.mint_number;
        }
        if (item.obtained_at > existing.latestObtainedAt) {
          existing.latestObtainedAt = item.obtained_at;
        }
        existing.instances.push({
          id: item.id,
          mint_number: item.mint_number,
          obtained_at: item.obtained_at,
        });
      }
    }

    const list = Array.from(map.values());
    list.sort((a, b) => {
      if (sortBy === 'rarity') {
        const diff = RARITY_RANK[b.card.rarity] - RARITY_RANK[a.card.rarity];
        if (diff !== 0) return diff;
      } else if (sortBy === 'mint') {
        return a.bestMint - b.bestMint;
      } else if (sortBy === 'atk') {
        return b.card.atk - a.card.atk;
      } else if (sortBy === 'def') {
        return b.card.def - a.card.def;
      }
      return b.latestObtainedAt.localeCompare(a.latestObtainedAt);
    });

    return list;
  }, [filteredRawCards, sortBy]);

  const sortedIndividualCards = useMemo(() => {
    const list = [...filteredRawCards];
    list.sort((a, b) => {
      if (sortBy === 'rarity') {
        const diff = RARITY_RANK[b.card.rarity] - RARITY_RANK[a.card.rarity];
        if (diff !== 0) return diff;
      } else if (sortBy === 'mint') {
        return a.mint_number - b.mint_number;
      } else if (sortBy === 'atk') {
        return b.card.atk - a.card.atk;
      } else if (sortBy === 'def') {
        return b.card.def - a.card.def;
      }
      return b.obtained_at.localeCompare(a.obtained_at);
    });
    return list;
  }, [filteredRawCards, sortBy]);

  const activeTotalCount =
    viewMode === 'grouped' ? groupedCards.length : sortedIndividualCards.length;
  const totalPages = Math.max(1, Math.ceil(activeTotalCount / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const paginatedGrouped = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return groupedCards.slice(start, start + PAGE_SIZE);
  }, [groupedCards, safePage]);

  const paginatedIndividual = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return sortedIndividualCards.slice(start, start + PAGE_SIZE);
  }, [sortedIndividualCards, safePage]);

  const resetFilters = () => {
    setSelectedCategory('TOUTES');
    setSelectedRarity('TOUTES');
    setSearchQuery('');
    setPage(1);
  };

  if (!authLoading && !user) {
    return (
      <div className="min-h-[calc(100vh-68px)] bg-paper-grain px-4 py-16">
        <div className="mx-auto max-w-xl border-2 border-carbon bg-[#DFDDD6] p-8 text-center shadow-brutal-lg">
          <div className="alu-brushed mx-auto mb-4 flex h-14 w-14 items-center justify-center border-2 border-carbon text-carbon">
            <Lock className="h-7 w-7" />
          </div>
          <span className="border border-carbon bg-carbon px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#D6D3CB] uppercase">
            STOCK PERSONNEL // ACCÈS RESTREINT RLS
          </span>
          <h1 className="mt-3 font-display text-3xl font-bold uppercase sm:text-4xl">
            ENTREPÔT VERROUILLÉ
          </h1>
          <p className="mt-2 font-mono text-xs text-concrete">
            Identifie-toi pour consulter tes cartes tirées, leurs numéros de
            série et ton avancement sur les 500 cartes.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() =>
                openAuthModal('Identifie-toi pour ouvrir ton inventaire.')
              }
              className="alu-brushed cursor-pointer border-2 border-carbon px-6 py-3 font-mono text-xs font-bold text-carbon uppercase shadow-brutal-sm"
            >
              [ Identification Opérateur ]
            </button>
            <Link
              to="/catalog"
              className="border-2 border-carbon bg-[#CECBC2] px-5 py-3 font-mono text-xs font-bold text-carbon uppercase hover:bg-[#C2BFB6]"
            >
              Consulter les 500 cartes
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-68px)] bg-paper-grain py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 border-b-2 border-carbon pb-6 md:flex-row md:items-end">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 border border-carbon bg-carbon px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#D6D3CB] uppercase">
              <Layers className="h-3.5 w-3.5" />
              ENTREPÔT // EDITION 305
            </div>
            <h1 className="font-display text-4xl font-bold tracking-tight uppercase sm:text-5xl">
              MA COLLECTION HUGO
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={triggerSync}
              className="inline-flex cursor-pointer items-center gap-1.5 border-2 border-carbon bg-[#DFDDD6] px-3 py-2 font-mono text-xs font-bold uppercase hover:bg-[#CECBC2]"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
              />
              Sync
            </button>

            <Link
              to="/open"
              className="alu-brushed inline-flex items-center gap-2 border-2 border-carbon px-4 py-2 font-mono text-xs font-bold text-carbon uppercase shadow-brutal-sm"
            >
              <PackageOpen className="h-4 w-4" />
              Ouvrir un sachet
            </Link>
          </div>
        </div>

        {/* KPIs sur les 5 raretés */}
        <div className="mb-8 grid grid-cols-2 border-2 border-carbon bg-[#DFDDD6] shadow-brutal-sm lg:grid-cols-5">
          <div className="border-r-2 border-b-2 border-carbon p-4 lg:border-b-0">
            <div className="font-mono text-[10px] font-bold text-concrete uppercase">
              TOTAL CARTES
            </div>
            <div className="mt-1 font-display text-3xl font-bold text-carbon">
              {stats.total}
            </div>
          </div>

          <div className="border-b-2 border-carbon p-4 lg:border-r-2 lg:border-b-0">
            <div className="font-mono text-[10px] font-bold text-concrete uppercase">
              UNIQUES (/ 500)
            </div>
            <div className="mt-1 font-display text-3xl font-bold text-carbon">
              {stats.unique}
            </div>
          </div>

          <div className="stage5-mythic-rim border-r-2 border-b-2 border-carbon p-4 text-[#111215] lg:border-b-0">
            <div className="font-mono text-[10px] font-bold uppercase">
              05 MYTHIQUES (/ {RARITY_TOTALS.MYTHIQUE})
            </div>
            <div className="mt-1 font-display text-3xl font-bold">
              {stats.counts.MYTHIQUE}
            </div>
          </div>

          <div className="border-b-2 border-carbon bg-[#C6FF00] p-4 text-[#111215] lg:border-r-2 lg:border-b-0">
            <div className="font-mono text-[10px] font-bold uppercase">
              04 LÉGENDAIRES (/ {RARITY_TOTALS.LEGENDAIRE})
            </div>
            <div className="mt-1 font-display text-3xl font-bold">
              {stats.counts.LEGENDAIRE}
            </div>
          </div>

          <div className="stage3-anodized-steel col-span-2 p-4 text-white lg:col-span-1">
            <div className="font-mono text-[10px] font-bold uppercase">
              03 ÉPIQUES (/ {RARITY_TOTALS.EPIQUE})
            </div>
            <div className="mt-1 font-display text-3xl font-bold">
              {stats.counts.EPIQUE}
            </div>
          </div>
        </div>

        {/* Barre de filtres */}
        <div className="mb-8 space-y-4 border-2 border-carbon bg-[#DFDDD6] p-4 shadow-brutal">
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
                placeholder="Rechercher un Hugo, un tag, un préfixe (M01) ou un #mint..."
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
              <div className="inline-flex border-2 border-carbon bg-[#16181B]">
                <button
                  type="button"
                  onClick={() => {
                    setViewMode('grouped');
                    setOptionalPref('collection_view', 'grouped');
                    setPage(1);
                  }}
                  className={`inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 font-mono text-[11px] font-bold uppercase ${
                    viewMode === 'grouped'
                      ? 'alu-brushed text-carbon'
                      : 'text-[#B8BCC2] hover:text-white'
                  }`}
                >
                  <Grid2x2 className="h-3.5 w-3.5" />
                  Groupé (×N)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setViewMode('individual');
                    setOptionalPref('collection_view', 'individual');
                    setPage(1);
                  }}
                  className={`inline-flex cursor-pointer items-center gap-1.5 border-l-2 border-carbon px-3 py-1.5 font-mono text-[11px] font-bold uppercase ${
                    viewMode === 'individual'
                      ? 'alu-brushed text-carbon'
                      : 'text-[#B8BCC2] hover:text-white'
                  }`}
                >
                  <Hash className="h-3.5 w-3.5" />
                  Par #Mint
                </button>
              </div>

              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as SortOption);
                  setPage(1);
                }}
                aria-label="Trier l'inventaire"
                className="cursor-pointer border-2 border-carbon bg-[#EAE8E2] px-3 py-2 font-mono text-xs font-bold uppercase focus:outline-none"
              >
                <option value="recent">Tri : Plus récentes</option>
                <option value="rarity">Tri : Rareté</option>
                <option value="mint">Tri : Mint # le plus bas</option>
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

        {errorMsg && (
          <div className="mb-6 flex items-center gap-2.5 border-2 border-carbon bg-signal p-4 font-mono text-xs font-bold text-white">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Erreur registre : {errorMsg}</span>
          </div>
        )}

        {loading || authLoading ? (
          <div className="grid grid-cols-1 place-items-center gap-7 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-[368px] w-[262px] animate-pulse rounded-[12px] border-2 border-carbon bg-concrete/20 p-3 shadow-brutal"
              />
            ))}
          </div>
        ) : userCards.length === 0 ? (
          <div className="border-2 border-carbon bg-[#DFDDD6] p-12 text-center shadow-brutal">
            <h2 className="font-display text-3xl font-bold uppercase">
              TON STOCK EST ENCORE VIDE
            </h2>
            <p className="mx-auto mt-2 max-w-md font-mono text-xs text-concrete">
              Ouvre ton premier sachet aluminium brut pour obtenir 5 cartes
              numérotées parmi les 500 références !
            </p>
            <Link
              to="/open"
              className="alu-brushed mt-6 inline-flex items-center gap-2 border-2 border-carbon px-6 py-3.5 font-mono text-xs font-bold text-carbon uppercase shadow-brutal-sm"
            >
              <PackageOpen className="h-4 w-4" />
              Ouvrir mon premier sachet
            </Link>
          </div>
        ) : filteredRawCards.length === 0 ? (
          <div className="border-2 border-carbon bg-[#DFDDD6] p-10 text-center shadow-brutal">
            <h3 className="font-display text-2xl font-bold uppercase">
              AUCUNE CARTE CORRESPONDANTE
            </h3>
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
            {viewMode === 'grouped' ? (
              <div className="grid grid-cols-1 place-items-center gap-7 sm:grid-cols-2 lg:grid-cols-4">
                {paginatedGrouped.map((group, index) => {
                  const sortedMints = group.instances
                    .map((i) => i.mint_number)
                    .sort((a, b) => a - b);

                  return (
                    <motion.div
                      key={group.card.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.2,
                        delay: Math.min(index * 0.025, 0.25),
                      }}
                    >
                      <HugoCard
                        name={group.card.name}
                        category={group.card.category}
                        rarity={group.card.rarity}
                        imageUrl={group.card.image_url}
                        atk={group.card.atk}
                        def={group.card.def}
                        tag={group.card.tag ?? undefined}
                        mintNumber={group.bestMint}
                        serialPrefix={group.card.serial_prefix}
                        maxSupply={group.card.max_supply}
                        ownedCount={group.count}
                        onClick={() =>
                          setInspectedCard({
                            id: group.card.id,
                            name: group.card.name,
                            category: group.card.category,
                            rarity: group.card.rarity,
                            imageUrl: group.card.image_url,
                            atk: group.card.atk,
                            def: group.card.def,
                            tag: group.card.tag,
                            mintNumber: group.bestMint,
                            serialPrefix: group.card.serial_prefix,
                            maxSupply: group.card.max_supply,
                            ownedCount: group.count,
                            allMints: sortedMints,
                            obtainedAt: group.latestObtainedAt,
                          })
                        }
                      />
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 place-items-center gap-7 sm:grid-cols-2 lg:grid-cols-4">
                {paginatedIndividual.map((entry, index) => (
                  <motion.div
                    key={entry.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.2,
                      delay: Math.min(index * 0.02, 0.25),
                    }}
                  >
                    <HugoCard
                      name={entry.card.name}
                      category={entry.card.category}
                      rarity={entry.card.rarity}
                      imageUrl={entry.card.image_url}
                      atk={entry.card.atk}
                      def={entry.card.def}
                      tag={entry.card.tag ?? undefined}
                      mintNumber={entry.mint_number}
                      serialPrefix={entry.card.serial_prefix}
                      maxSupply={entry.card.max_supply}
                      onClick={() =>
                        setInspectedCard({
                          id: entry.card.id,
                          name: entry.card.name,
                          category: entry.card.category,
                          rarity: entry.card.rarity,
                          imageUrl: entry.card.image_url,
                          atk: entry.card.atk,
                          def: entry.card.def,
                          tag: entry.card.tag,
                          mintNumber: entry.mint_number,
                          serialPrefix: entry.card.serial_prefix,
                          maxSupply: entry.card.max_supply,
                          obtainedAt: entry.obtained_at,
                        })
                      }
                    />
                  </motion.div>
                ))}
              </div>
            )}

            {/* Pagination si > 24 cartes */}
            {totalPages > 1 && (
              <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-2 border-carbon bg-[#DFDDD6] p-3 font-mono text-xs font-bold">
                <span className="text-concrete">
                  PAGE {safePage} / {totalPages} ({activeTotalCount} RÉSULTATS)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => {
                      setPage((p) => Math.max(1, p - 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 border-2 border-carbon bg-[#EAE8E2] px-3 py-1.5 uppercase disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Préc.
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => {
                      setPage((p) => Math.min(totalPages, p + 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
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
