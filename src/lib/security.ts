import {
  CATEGORIES,
  normalizeRarity,
  type CardRow,
  type Category,
  type PulledCard,
} from '../types/card';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SAFE_RELATIVE_IMG_REGEX = /^\/[a-zA-Z0-9._/-]+$/;

/**
 * Empêche toute injection via image_url (javascript:, data:text/html, path traversal ..)
 */
export function sanitizeImageUrl(url: string | null | undefined): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed || trimmed.includes('..')) return '';

  if (SAFE_RELATIVE_IMG_REGEX.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }

  return '';
}

export function sanitizeText(value: unknown, maxLen = 80): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[<>]/g, '').trim().slice(0, maxLen);
}

export function sanitizeSearchQuery(value: string): string {
  return value.replace(/[<>]/g, '').slice(0, 64);
}

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  return trimmed.length <= 254 && EMAIL_REGEX.test(trimmed);
}

export interface PasswordAssessment {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'TROP COURT' | 'FAIBLE' | 'MOYEN' | 'FORT' | 'BLINDÉ';
  isAcceptable: boolean;
  missing: string[];
}

/**
 * Politique de mot de passe robuste (recommandation ANSSI / CNIL) :
 * >= 10 caractères, majuscule, minuscule, chiffre, caractère spécial.
 */
export function assessPasswordStrength(password: string): PasswordAssessment {
  const missing: string[] = [];
  if (password.length < 10) missing.push('10 caractères min.');
  if (!/[a-z]/.test(password)) missing.push('1 minuscule');
  if (!/[A-Z]/.test(password)) missing.push('1 majuscule');
  if (!/[0-9]/.test(password)) missing.push('1 chiffre');
  if (!/[^a-zA-Z0-9]/.test(password)) missing.push('1 caractère spécial');

  if (password.length < 8) {
    return {
      score: 0,
      label: 'TROP COURT',
      isAcceptable: false,
      missing,
    };
  }

  const criteriaMet = 5 - missing.length;
  if (criteriaMet <= 2) {
    return { score: 1, label: 'FAIBLE', isAcceptable: false, missing };
  }
  if (criteriaMet === 3) {
    return { score: 2, label: 'MOYEN', isAcceptable: false, missing };
  }
  if (criteriaMet === 4) {
    return {
      score: 3,
      label: 'FORT',
      isAcceptable: password.length >= 10,
      missing,
    };
  }
  return { score: 4, label: 'BLINDÉ', isAcceptable: true, missing: [] };
}

/**
 * Limiteur anti-brute-force / anti-spam côté client (fenêtre glissante).
 */
export interface RateLimiter {
  check: () => { allowed: boolean; retryAfterSec: number };
  record: () => void;
  reset: () => void;
}

export function createRateLimiter(
  maxAttempts: number,
  windowMs: number
): RateLimiter {
  let timestamps: number[] = [];

  const prune = (now: number) => {
    timestamps = timestamps.filter((t) => now - t < windowMs);
  };

  return {
    check: () => {
      const now = Date.now();
      prune(now);
      if (timestamps.length >= maxAttempts) {
        const oldest = timestamps[0] ?? now;
        const retryAfterSec = Math.max(
          1,
          Math.ceil((windowMs - (now - oldest)) / 1000)
        );
        return { allowed: false, retryAfterSec };
      }
      return { allowed: true, retryAfterSec: 0 };
    },
    record: () => {
      const now = Date.now();
      prune(now);
      timestamps.push(now);
    },
    reset: () => {
      timestamps = [];
    },
  };
}

function clampStat(val: unknown): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return 1;
  return Math.max(1, Math.min(120, Math.round(num)));
}

function normalizeCategory(val: unknown): Category {
  const str = typeof val === 'string' ? val.trim().toUpperCase() : '';
  if ((CATEGORIES as readonly string[]).includes(str)) {
    return str as Category;
  }
  return 'POP CULTURE';
}

/** Validation & sanitisation stricte d'une ligne de la table `cards` */
export function sanitizeCardRow(raw: CardRow): CardRow {
  return {
    ...raw,
    id: sanitizeText(raw.id, 64),
    drop_id: sanitizeText(raw.drop_id, 64),
    serial_prefix: sanitizeText(raw.serial_prefix, 16) || 'C001',
    max_supply:
      typeof raw.max_supply === 'number' && Number.isFinite(raw.max_supply)
        ? Math.max(1, Math.round(raw.max_supply))
        : null,
    name: sanitizeText(raw.name, 60) || 'HUGO',
    category: normalizeCategory(raw.category),
    rarity: normalizeRarity(raw.rarity),
    image_url: sanitizeImageUrl(raw.image_url),
    atk: clampStat(raw.atk),
    def: clampStat(raw.def),
    tag: raw.tag ? sanitizeText(raw.tag, 32) : null,
    drop_weight:
      typeof raw.drop_weight === 'number' && Number.isFinite(raw.drop_weight)
        ? Math.max(1, Math.round(raw.drop_weight))
        : 1,
  };
}

/** Validation & sanitisation stricte d'une carte retournée par la RPC `open_booster` */
export function sanitizePulledCard(raw: PulledCard): PulledCard {
  return {
    user_card_id: sanitizeText(raw.user_card_id, 64),
    card_id: sanitizeText(raw.card_id, 64),
    name: sanitizeText(raw.name, 60) || 'HUGO',
    category: normalizeCategory(raw.category),
    rarity: normalizeRarity(raw.rarity),
    image_url: sanitizeImageUrl(raw.image_url),
    atk: clampStat(raw.atk),
    def: clampStat(raw.def),
    tag: raw.tag ? sanitizeText(raw.tag, 32) : null,
    mint_number:
      typeof raw.mint_number === 'number' && Number.isFinite(raw.mint_number)
        ? Math.max(1, Math.round(raw.mint_number))
        : 1,
  };
}

/** Empêche d'exposer des détails internes PostgreSQL / stack traces à l'utilisateur */
export function toSafeUserError(
  rawMessage: string | undefined,
  fallback = 'Une erreur technique est survenue. Réessaie dans un instant.'
): string {
  if (!rawMessage) return fallback;
  const lower = rawMessage.toLowerCase();

  if (lower.includes('jwt') || lower.includes('not authenticated') || lower.includes('auth')) {
    return 'Ta session a expiré. Reconnecte-toi pour continuer.';
  }
  if (lower.includes('network') || lower.includes('failed to fetch')) {
    return 'Connexion réseau interrompue. Vérifie ton accès internet.';
  }
  if (lower.includes('rate limit') || lower.includes('too many')) {
    return 'Trop de requêtes en peu de temps. Patiente quelques secondes.';
  }
  if (lower.includes('sold out') || lower.includes('supply') || lower.includes('épuisé')) {
    return 'Le stock de ce drop est momentanément épuisé.';
  }
  if (lower.includes('drop') && lower.includes('not live')) {
    return 'Ce drop n’est pas ouvert actuellement.';
  }
  return fallback;
}
