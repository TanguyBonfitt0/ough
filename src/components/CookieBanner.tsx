import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Lock, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import { useConsent } from '../context/ConsentContext';
import { Link } from '../lib/router';

/**
 * Bandeau & Modale de consentement conformes CNIL / RGPD (UE 2016/679) :
 * - Aucun dark pattern : "Tout refuser" et "Tout accepter" au même niveau visuel.
 * - Opt-in strict par défaut (tout est décoché avant choix explicite).
 * - Durée maximale de 6 mois (180 jours) + preuve horodatée.
 */
export function CookieBanner() {
  const {
    hasDecided,
    choices,
    isModalOpen,
    openModal,
    closeModal,
    acceptAll,
    rejectAll,
    saveChoices,
  } = useConsent();

  const [draftPreferences, setDraftPreferences] = useState<boolean>(
    choices.preferences
  );
  const [draftDiagnostics, setDraftDiagnostics] = useState<boolean>(
    choices.localDiagnostics
  );

  const handleOpenCustomize = () => {
    setDraftPreferences(choices.preferences);
    setDraftDiagnostics(choices.localDiagnostics);
    openModal();
  };

  return (
    <>
      {/* Bandeau discret en bas d'écran tant que l'utilisateur n'a pas fait de choix */}
      <AnimatePresence>
        {!hasDecided && !isModalOpen && (
          <motion.aside
            role="dialog"
            aria-label="Gestion du consentement RGPD"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed right-4 bottom-4 left-4 z-50 mx-auto max-w-4xl border-2 border-carbon bg-[#16181B] p-4 text-[#D6D3CB] shadow-[6px_6px_0px_0px_#0B0C0E] sm:p-5"
          >
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 font-mono text-[10px] font-bold tracking-widest text-[#B8BCC2] uppercase">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#D6D3CB]" />
                  <span>CONFIDENTIALITÉ & RGPD (UE 2016/679)</span>
                </div>
                <p className="text-xs leading-relaxed text-[#C8CCD0]">
                  OUGH utilise un stockage local strictement nécessaire pour
                  sécuriser ta session Supabase Auth.{' '}
                  <strong className="text-white">
                    Aucun cookie publicitaire ni traceur tiers.
                  </strong>{' '}
                  Tu peux accepter ou refuser les préférences locales au même
                  niveau, et changer d’avis à tout moment.{' '}
                  <Link
                    to="/privacy"
                    className="font-mono text-[11px] text-white underline hover:text-[#9EA4AC]"
                  >
                    Politique RGPD
                  </Link>
                </p>
              </div>

              {/* Règle CNIL : Refuser et Accepter strictement au même niveau d'importance */}
              <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                <button
                  type="button"
                  onClick={handleOpenCustomize}
                  className="inline-flex cursor-pointer items-center gap-1.5 border border-[#6E7278] bg-transparent px-3 py-2 font-mono text-[11px] font-bold text-[#D6D3CB] uppercase transition-colors hover:border-white hover:text-white"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Personnaliser
                </button>
                <button
                  type="button"
                  onClick={rejectAll}
                  className="alu-brushed cursor-pointer border-2 border-carbon px-4 py-2 font-mono text-[11px] font-bold text-carbon uppercase transition-transform hover:-translate-y-0.5"
                >
                  Tout refuser
                </button>
                <button
                  type="button"
                  onClick={acceptAll}
                  className="alu-brushed cursor-pointer border-2 border-carbon px-4 py-2 font-mono text-[11px] font-bold text-carbon uppercase transition-transform hover:-translate-y-0.5"
                >
                  Tout accepter
                </button>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Modale granulaire de gestion des préférences RGPD */}
      <AnimatePresence>
        {isModalOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Préférences de confidentialité RGPD"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeModal}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl border-2 border-carbon bg-[#D6D3CB] text-carbon shadow-brutal-lg"
            >
              <div className="flex items-center justify-between border-b-2 border-carbon bg-[#16181B] px-5 py-3.5 text-[#D6D3CB]">
                <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase">
                  <ShieldCheck className="h-4 w-4" />
                  <span>GESTIONNAIRE DE CONSENTEMENT // CNIL</span>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Fermer"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center border border-concrete/40 bg-[#23262B] text-[#D6D3CB] hover:bg-signal hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-4 p-6">
                <p className="font-mono text-xs leading-relaxed text-carbon/80">
                  Choisis finement les stockages locaux autorisés sur ton
                  appareil. Tes choix sont conservés 6 mois maximum conformément
                  aux lignes directrices de la CNIL.
                </p>

                {/* 1. Strictement nécessaire (verrouillé) */}
                <div className="border-2 border-carbon bg-[#DFDDD6] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase">
                        <Lock className="h-3.5 w-3.5" />
                        1. Strictement nécessaires (Sécurité & Auth)
                      </div>
                      <p className="mt-1 text-xs text-concrete">
                        Maintien de session Supabase Auth (JWT), protection
                        anti-abus et preuve de ton choix RGPD. Exempté de
                        consentement (Art. 82 Loi Informatique et Libertés).
                      </p>
                    </div>
                    <span className="shrink-0 border border-carbon bg-carbon px-2 py-1 font-mono text-[10px] font-bold text-[#D6D3CB] uppercase">
                      TOUJOURS ACTIF
                    </span>
                  </div>
                </div>

                {/* 2. Préférences d'interface */}
                <label className="flex cursor-pointer items-start justify-between gap-4 border-2 border-carbon bg-[#DFDDD6] p-4">
                  <div>
                    <div className="font-mono text-xs font-bold uppercase">
                      2. Préférences d’interface locales (Optionnel)
                    </div>
                    <p className="mt-1 text-xs text-concrete">
                      Mémorise tes filtres et ton mode d’affichage favori
                      (groupé / par #mint) uniquement sur ton navigateur.
                      Aucune donnée envoyée à un tiers.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={draftPreferences}
                    onChange={(e) => setDraftPreferences(e.target.checked)}
                    className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-[#141517]"
                  />
                </label>

                {/* 3. Diagnostics locaux de performance */}
                <label className="flex cursor-pointer items-start justify-between gap-4 border-2 border-carbon bg-[#DFDDD6] p-4">
                  <div>
                    <div className="font-mono text-xs font-bold uppercase">
                      3. Diagnostics de performance locaux (Optionnel)
                    </div>
                    <p className="mt-1 text-xs text-concrete">
                      Adaptation automatique de la qualité du rendu 3D WebGL
                      selon la fluidité de ton appareil. Zéro tracking externe.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={draftDiagnostics}
                    onChange={(e) => setDraftDiagnostics(e.target.checked)}
                    className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-[#141517]"
                  />
                </label>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-carbon/25 pt-4">
                  <button
                    type="button"
                    onClick={rejectAll}
                    className="cursor-pointer border-2 border-carbon bg-[#CECBC2] px-3.5 py-2 font-mono text-xs font-bold text-carbon uppercase hover:bg-[#BFBCB3]"
                  >
                    Tout refuser
                  </button>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        saveChoices({
                          preferences: draftPreferences,
                          localDiagnostics: draftDiagnostics,
                        })
                      }
                      className="cursor-pointer border-2 border-carbon bg-carbon px-4 py-2 font-mono text-xs font-bold text-[#D6D3CB] uppercase"
                    >
                      Enregistrer mes choix
                    </button>
                    <button
                      type="button"
                      onClick={acceptAll}
                      className="alu-brushed cursor-pointer border-2 border-carbon px-4 py-2 font-mono text-xs font-bold text-carbon uppercase"
                    >
                      Tout accepter
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
