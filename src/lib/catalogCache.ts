import { supabase } from './supabase';
import { sanitizeCardRow } from './security';
import type { CardRow, DropRow } from '../types/card';

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

interface CatalogCacheState {
  cards: CardRow[] | null;
  fetchedAt: number;
  inFlight: Promise<CardRow[]> | null;
}

const catalogState: CatalogCacheState = {
  cards: null,
  fetchedAt: 0,
  inFlight: null,
};

let cachedDrop: { data: DropRow | null; fetchedAt: number } | null = null;

/**
 * Charge et met en cache les 500 cartes de `cards` (déduplication des appels concurrents + TTL 5 min).
 * Utilise la requête officielle : .from('cards').select('*').order('serial_prefix', { ascending: true })
 */
export async function getCatalogCards(forceRefresh = false): Promise<CardRow[]> {
  const now = Date.now();
  if (
    !forceRefresh &&
    catalogState.cards &&
    now - catalogState.fetchedAt < CACHE_TTL_MS
  ) {
    return catalogState.cards;
  }

  if (!forceRefresh && catalogState.inFlight) {
    return catalogState.inFlight;
  }

  const request = (async () => {
    const { data, error } = await supabase
      .from('cards')
      .select('*')
      .order('serial_prefix', { ascending: true });

    if (error || !data) {
      return catalogState.cards ?? [];
    }

    const sanitized = (data as CardRow[]).map(sanitizeCardRow);
    catalogState.cards = sanitized;
    catalogState.fetchedAt = Date.now();
    return sanitized;
  })();

  catalogState.inFlight = request;
  try {
    return await request;
  } finally {
    catalogState.inFlight = null;
  }
}

export async function getLiveDrop(code = 'DROP-01'): Promise<DropRow | null> {
  const now = Date.now();
  if (cachedDrop && now - cachedDrop.fetchedAt < CACHE_TTL_MS) {
    return cachedDrop.data;
  }

  const { data } = await supabase
    .from('drops')
    .select('*')
    .eq('code', code)
    .maybeSingle();

  const row = (data as DropRow | null) ?? null;
  cachedDrop = { data: row, fetchedAt: Date.now() };
  return row;
}

export function clearCatalogCache(): void {
  catalogState.cards = null;
  catalogState.fetchedAt = 0;
  cachedDrop = null;
}
