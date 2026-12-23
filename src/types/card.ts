export type Category = 'HISTORIQUE' | 'SPORT' | 'FICTIF' | 'POP CULTURE';

export type Rarity =
  | 'COMMUN'
  | 'RARE'
  | 'EPIQUE'
  | 'LEGENDAIRE'
  | 'MYTHIQUE';

export const CATEGORIES: readonly Category[] = [
  'HISTORIQUE',
  'SPORT',
  'FICTIF',
  'POP CULTURE',
] as const;

export const RARITIES: readonly Rarity[] = [
  'COMMUN',
  'RARE',
  'EPIQUE',
  'LEGENDAIRE',
  'MYTHIQUE',
] as const;

export const RARITY_RANK: Record<Rarity, number> = {
  MYTHIQUE: 5,
  LEGENDAIRE: 4,
  EPIQUE: 3,
  RARE: 2,
  COMMUN: 1,
};

export const RARITY_TOTALS: Record<Rarity, number> = {
  MYTHIQUE: 2,
  LEGENDAIRE: 20,
  EPIQUE: 50,
  RARE: 125,
  COMMUN: 303,
};

export const RARITY_DISPLAY_LABEL: Record<Rarity, string> = {
  COMMUN: 'COMMUN',
  RARE: 'RARE',
  EPIQUE: 'ÉPIQUE',
  LEGENDAIRE: 'LÉGENDAIRE',
  MYTHIQUE: 'MYTHIQUE',
};

export interface FactoryStageMeta {
  stepNumber: '01' | '02' | '03' | '04' | '05';
  shortStep: string;
  stageTitle: string;
  materialSpec: string;
  qcStatus: string;
}

export const FACTORY_STAGE_META: Record<Rarity, FactoryStageMeta> = {
  COMMUN: {
    stepNumber: '01',
    shortStep: 'ÉTAPE 01 // SORTIE PRESSE',
    stageTitle: 'Carton Brut & Épreuve Non Découpée',
    materialSpec: 'Carton Kraft recyclé #D6C7B2 (traits de coupe visibles)',
    qcStatus: 'ÉPREUVE BRUTE // NON DÉCOUPÉE',
  },
  RARE: {
    stepNumber: '02',
    shortStep: 'ÉTAPE 02 // OFFSET & QC',
    stageTitle: 'Impression Offset & Contrôle Qualité',
    materialSpec: 'Papier mat industriel #F5F3EC (découpe nette 2px)',
    qcStatus: 'QC PASSED // CALIBRATION CMJN OK',
  },
  EPIQUE: {
    stepNumber: '03',
    shortStep: 'ÉTAPE 03 // ATELIER MÉTAL',
    stageTitle: 'Finition Atelier, Vernis Sélectif & Acier',
    materialSpec: 'Châssis acier anodisé brossé #181A1F + rivets coins',
    qcStatus: 'PROTOTYPE AVANCÉ // VERNIS SÉLECTIF',
  },
  LEGENDAIRE: {
    stepNumber: '04',
    shortStep: 'ÉTAPE 04 // HOLO PRESTIGE',
    stageTitle: 'Traitement Holographique & Gravure Laser',
    materialSpec: 'Châssis carbone #0E0F12 + prisme holographique #C6FF00',
    qcStatus: 'CERTIFIED GRAIL // SÉRIE GRAVÉE LASER',
  },
  MYTHIQUE: {
    stepNumber: '05',
    shortStep: 'ÉTAPE 05 // MASTER 1/1',
    stageTitle: 'Le Master / L’Archétype Scellé (1/1)',
    materialSpec: 'Boîtier Slab Verre & Obsidienne + Chrome / Or-Acide pur',
    qcStatus: 'MASTER 1/1 // ARCHÉTYPE MUSÉE SCELLÉ',
  },
};

export function normalizeRarity(value: string): Rarity {
  const upper = value.trim().toUpperCase();
  if (upper === 'MYTHIQUE' || upper === 'MYTHIC') return 'MYTHIQUE';
  if (upper === 'LEGENDAIRE' || upper === 'LÉGENDAIRE' || upper === 'LEGENDARY' || upper === 'GRAIL') {
    return 'LEGENDAIRE';
  }
  if (upper === 'EPIQUE' || upper === 'ÉPIQUE' || upper === 'EPIC' || upper === 'LIMITED DROP') {
    return 'EPIQUE';
  }
  if (upper === 'RARE') return 'RARE';
  return 'COMMUN';
}

export function getRarityDisplayLabel(rarity: Rarity | string): string {
  return RARITY_DISPLAY_LABEL[normalizeRarity(rarity)];
}

export interface DropRow {
  id: string;
  code: string;
  name: string;
  is_live: boolean;
  created_at?: string;
}

export interface CardRow {
  id: string;
  drop_id: string;
  serial_prefix: string;
  max_supply: number | null;
  name: string;
  category: Category;
  rarity: Rarity;
  image_url: string;
  atk: number;
  def: number;
  tag: string | null;
  drop_weight: number;
  created_at?: string;
}

export interface UserCardRow {
  id: string;
  user_id?: string;
  card_id?: string;
  mint_number: number;
  obtained_at: string;
  cards?: CardRow | CardRow[] | null;
}

export interface UserCardWithDetails {
  id: string;
  card_id: string;
  mint_number: number;
  obtained_at: string;
  card: CardRow;
}

export interface GroupedUserCard {
  card: CardRow;
  count: number;
  bestMint: number;
  latestObtainedAt: string;
  instances: {
    id: string;
    mint_number: number;
    obtained_at: string;
  }[];
}

export interface PulledCard {
  user_card_id: string;
  card_id: string;
  name: string;
  category: Category;
  rarity: Rarity;
  image_url: string;
  atk: number;
  def: number;
  tag: string | null;
  mint_number: number;
}

export interface InspectableCard {
  id?: string;
  name: string;
  category: Category;
  rarity: Rarity;
  imageUrl: string;
  atk: number;
  def: number;
  tag?: string | null;
  mintNumber?: number;
  serialPrefix?: string;
  maxSupply?: number | null;
  serial?: string;
  ownedCount?: number;
  allMints?: number[];
  obtainedAt?: string;
}

export function formatCardSerial(options: {
  mintNumber?: number;
  serialPrefix?: string;
  maxSupply?: number | null;
  fallbackSerial?: string;
}): string {
  const { mintNumber, serialPrefix, maxSupply, fallbackSerial } = options;

  if (typeof mintNumber === 'number') {
    if (maxSupply === 1) {
      return `#${mintNumber}/1`;
    }
    const padded = String(mintNumber).padStart(3, '0');
    if (maxSupply) {
      return `#${padded}/${maxSupply}`;
    }
    if (serialPrefix) {
      return `${serialPrefix} #${padded}`;
    }
    return `#${padded}`;
  }

  if (fallbackSerial) {
    return fallbackSerial;
  }

  if (serialPrefix && maxSupply === 1) {
    return `${serialPrefix} • 1/1`;
  }

  if (serialPrefix && maxSupply) {
    return `${serialPrefix} • /${maxSupply}`;
  }

  if (serialPrefix) {
    return serialPrefix;
  }

  if (maxSupply) {
    return `#001/${maxSupply}`;
  }

  return '#001';
}

export function normalizeUserCardRow(row: UserCardRow): UserCardWithDetails | null {
  const rawCard = Array.isArray(row.cards) ? row.cards[0] : row.cards;
  if (!rawCard) return null;

  return {
    id: row.id,
    card_id: row.card_id ?? rawCard.id,
    mint_number: row.mint_number,
    obtained_at: row.obtained_at,
    card: {
      ...rawCard,
      rarity: normalizeRarity(rawCard.rarity),
    },
  };
}
