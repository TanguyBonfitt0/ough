import type { Category, Rarity } from '../types/card';

export interface RecentDropSale {
  id: string;
  batchRef: string;
  cardName: string;
  category: Category;
  rarity: Rarity;
  imageUrl: string;
  atk: number;
  def: number;
  serial: string;
  tag: string;
  operatorId: string;
  weightSpec: string;
  timeAgo: string;
  sealedStatus: 'SCELLÉ' | 'ARCHIVÉ';
}

/**
 * Journal brut de sortie de chaîne (registre des derniers tirages — Edition 305).
 */
export const RECENT_MARKET_SALES: RecentDropSale[] = [
  {
    id: 'lot-1',
    batchRef: 'LOT-01-M01',
    cardName: 'HIOUGO',
    category: 'FICTIF',
    rarity: 'MYTHIQUE',
    imageUrl: '/cards/hiougo.png',
    atk: 120,
    def: 118,
    serial: '#1/1',
    tag: 'ORIGINEL',
    operatorId: 'OP-0001',
    weightSpec: 'MYTHIQUE 1/1',
    timeAgo: 'T-02 MIN',
    sealedStatus: 'ARCHIVÉ',
  },
  {
    id: 'lot-2',
    batchRef: 'LOT-01-L01',
    cardName: 'VICTOR HUGO',
    category: 'HISTORIQUE',
    rarity: 'LEGENDAIRE',
    imageUrl: '/cards/victor-hugo.png',
    atk: 112,
    def: 105,
    serial: '#007/100',
    tag: 'PATRIMOINE',
    operatorId: 'OP-4091',
    weightSpec: 'OR 24K',
    timeAgo: 'T-06 MIN',
    sealedStatus: 'SCELLÉ',
  },
  {
    id: 'lot-3',
    batchRef: 'LOT-01-E04',
    cardName: 'HUGO LLORIS',
    category: 'SPORT',
    rarity: 'EPIQUE',
    imageUrl: '/cards/hugo-lloris.png',
    atk: 86,
    def: 114,
    serial: '#023/250',
    tag: 'CAPITAINE 2018',
    operatorId: 'OP-1182',
    weightSpec: 'PRISMATIQUE',
    timeAgo: 'T-11 MIN',
    sealedStatus: 'SCELLÉ',
  },
  {
    id: 'lot-4',
    batchRef: 'LOT-01-R18',
    cardName: 'HUGO DÉCRYPTE',
    category: 'POP CULTURE',
    rarity: 'RARE',
    imageUrl: '/cards/hugo-decrypte.png',
    atk: 91,
    def: 88,
    serial: '#142/999',
    tag: 'ACTUALITÉ',
    operatorId: 'OP-7730',
    weightSpec: 'CHROME PRIZM',
    timeAgo: 'T-19 MIN',
    sealedStatus: 'SCELLÉ',
  },
];

export const TICKER_ITEMS: readonly string[] = [
  'DROP-01 : THE REAL HUGOS — EDITION 305 // 500 CARTES EN BASE SUPABASE',
  '2 MYTHIQUES (1/1) • 20 LÉGENDAIRES (/100) • 50 ÉPIQUES (/250) • 125 RARES (/999) • 303 COMMUNES',
  'SACHET ALUMINIUM BRUT 120µm // DÉCHIRAGE MANUEL PAR LANGUETTE SUPÉRIEURE',
  'TIRAGES CERTIFIÉS PAR RPC SUPABASE // 05 CARTES NUMÉROTÉES PAR BOOSTER',
] as const;
