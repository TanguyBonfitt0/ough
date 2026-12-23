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
  luxuryIndex: string;
  thicknessPx: number;
  weightGrams: string;
}

export const FACTORY_STAGE_META: Record<Rarity, FactoryStageMeta> = {
  COMMUN: {
    stepNumber: '01',
    shortStep: '01 // REBUT CARTON',
    stageTitle: 'Chute de Carton Kraft & Tampon Brut',
    materialSpec:
      'Carton recyclé brut 280g, ruban adhésif d’atelier, encre tamponnée, traits de coupe non massicotés',
    qcStatus: 'PRÉCAIRE // CHUTE DE SOL NON TRIÉE',
    luxuryIndex: 'MATIÈRE PRÉCAIRE',
    thicknessPx: 4,
    weightGrams: '3.2G',
  },
  RARE: {
    stepNumber: '02',
    shortStep: '02 // OFFSET CAL.',
    stageTitle: 'Tirage Offset Archival & Découpe Massicot',
    materialSpec:
      'Papier coton technique 400g, calibration CMJN de précision, découpe industrielle nette',
    qcStatus: 'QC PASSED // CALIBRATION CMJN OK',
    luxuryIndex: 'STANDARD USINE',
    thicknessPx: 5,
    weightGrams: '5.8G',
  },
  EPIQUE: {
    stepNumber: '03',
    shortStep: '03 // ACIER USINÉ',
    stageTitle: 'Châssis Acier Laminé Riveté & Vernis Sélectif',
    materialSpec:
      'Plaque acier anodisé brossé 1.4mm, 4 rivets hexagonaux usinés, matricule frappé à froid',
    qcStatus: 'ATELIER MÉTAL // CHÂSSIS RIVETÉ',
    luxuryIndex: 'INGÉNIERIE LOURDE',
    thicknessPx: 7,
    weightGrams: '28.5G',
  },
  LEGENDAIRE: {
    stepNumber: '04',
    shortStep: '04 // CARBONE & OR',
    stageTitle: 'Carbone Forgé Aérospatial & Feuille d’Or 24K',
    materialSpec:
      'Composite carbone forgé marbré, éclats d’or 24K, prisme holographique et gravure laser',
    qcStatus: 'CERTIFIED GRAIL // HAUTE MANUFACTURE',
    luxuryIndex: 'LUXE FORGÉ',
    thicknessPx: 9,
    weightGrams: '42.0G',
  },
  MYTHIQUE: {
    stepNumber: '05',
    shortStep: '05 // MONOLITHE 1/1',
    stageTitle: 'Monolithe Obsidienne, Or Fondu & Coffre Verre 1/1',
    materialSpec:
      'Boîtier Slab blindé verre gravé, obsidienne veinée or 24K pur, pièce unique numérotée 1/1',
    qcStatus: 'MASTER 1/1 // ARCHÉTYPE MUSÉE SCELLÉ',
    luxuryIndex: 'HAUTE JOAILLERIE 1/1',
    thicknessPx: 12,
    weightGrams: '118.0G',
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
