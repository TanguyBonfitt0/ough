import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from 'react';

const CONSENT_STORAGE_KEY = 'ough_rgpd_consent_v1';
const PREF_KEY_PREFIX = 'ough_pref_';
const CONSENT_VERSION = '2026.1';
const CNIL_MAX_RETENTION_DAYS = 180; // 6 mois max (recommandation CNIL)

export interface ConsentPreferences {
  strictlyNecessary: true;
  preferences: boolean;
  localDiagnostics: boolean;
}

export interface ConsentRecord {
  version: string;
  decidedAt: string;
  expiresAt: string;
  choices: ConsentPreferences;
}

interface ConsentContextValue {
  record: ConsentRecord | null;
  choices: ConsentPreferences;
  hasDecided: boolean;
  isModalOpen: boolean;
  openModal: () => void;
  closeModal: () => void;
  acceptAll: () => void;
  rejectAll: () => void;
  saveChoices: (next: Omit<ConsentPreferences, 'strictlyNecessary'>) => void;
  purgeOptionalStorage: () => void;
  setOptionalPref: (key: string, value: string) => void;
  getOptionalPref: (key: string) => string | null;
}

const DEFAULT_CHOICES: ConsentPreferences = {
  strictlyNecessary: true,
  preferences: false,
  localDiagnostics: false,
};

function clearPrefKeysFromStorage(): void {
  try {
    const keysToDelete: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(PREF_KEY_PREFIX)) {
        keysToDelete.push(k);
      }
    }
    for (const k of keysToDelete) {
      window.localStorage.removeItem(k);
    }
  } catch {
    // Stockage bloqué par le navigateur
  }
}

function readStoredConsent(): ConsentRecord | null {
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ConsentRecord;
    if (
      !parsed ||
      parsed.version !== CONSENT_VERSION ||
      !parsed.expiresAt ||
      !parsed.choices
    ) {
      return null;
    }
    if (new Date(parsed.expiresAt).getTime() <= Date.now()) {
      window.localStorage.removeItem(CONSENT_STORAGE_KEY);
      clearPrefKeysFromStorage();
      return null;
    }
    return {
      version: parsed.version,
      decidedAt: parsed.decidedAt,
      expiresAt: parsed.expiresAt,
      choices: {
        strictlyNecessary: true,
        preferences: Boolean(parsed.choices.preferences),
        localDiagnostics: Boolean(parsed.choices.localDiagnostics),
      },
    };
  } catch {
    return null;
  }
}

const ConsentContext = createContext<ConsentContextValue | null>(null);

export function ConsentProvider({ children }: { children: ReactNode }) {
  const [record, setRecord] = useState<ConsentRecord | null>(() =>
    readStoredConsent()
  );
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  const persist = useCallback(
    (next: Omit<ConsentPreferences, 'strictlyNecessary'>) => {
      const now = new Date();
      const expires = new Date(
        now.getTime() + CNIL_MAX_RETENTION_DAYS * 24 * 60 * 60 * 1000
      );

      const newRecord: ConsentRecord = {
        version: CONSENT_VERSION,
        decidedAt: now.toISOString(),
        expiresAt: expires.toISOString(),
        choices: {
          strictlyNecessary: true,
          preferences: next.preferences,
          localDiagnostics: next.localDiagnostics,
        },
      };

      if (!next.preferences) {
        clearPrefKeysFromStorage();
      }

      try {
        window.localStorage.setItem(
          CONSENT_STORAGE_KEY,
          JSON.stringify(newRecord)
        );
      } catch {
        // Ignoré si navigation privée stricte
      }

      setRecord(newRecord);
      setIsModalOpen(false);
    },
    []
  );

  const acceptAll = useCallback(() => {
    persist({ preferences: true, localDiagnostics: true });
  }, [persist]);

  const rejectAll = useCallback(() => {
    persist({ preferences: false, localDiagnostics: false });
  }, [persist]);

  const purgeOptionalStorage = useCallback(() => {
    clearPrefKeysFromStorage();
  }, []);

  const choices = record?.choices ?? DEFAULT_CHOICES;

  const setOptionalPref = useCallback(
    (key: string, value: string) => {
      if (!choices.preferences) return;
      try {
        window.localStorage.setItem(`${PREF_KEY_PREFIX}${key}`, value);
      } catch {
        // Ignoré
      }
    },
    [choices.preferences]
  );

  const getOptionalPref = useCallback(
    (key: string): string | null => {
      if (!choices.preferences) return null;
      try {
        return window.localStorage.getItem(`${PREF_KEY_PREFIX}${key}`);
      } catch {
        return null;
      }
    },
    [choices.preferences]
  );

  return (
    <ConsentContext.Provider
      value={{
        record,
        choices,
        hasDecided: record !== null,
        isModalOpen,
        openModal: () => setIsModalOpen(true),
        closeModal: () => setIsModalOpen(false),
        acceptAll,
        rejectAll,
        saveChoices: persist,
        purgeOptionalStorage,
        setOptionalPref,
        getOptionalPref,
      }}
    >
      {children}
    </ConsentContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useConsent(): ConsentContextValue {
  const ctx = useContext(ConsentContext);
  if (!ctx) {
    throw new Error('useConsent must be used inside a ConsentProvider');
  }
  return ctx;
}
