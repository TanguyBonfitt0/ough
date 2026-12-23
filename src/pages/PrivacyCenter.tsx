import { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Database,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  LogOut,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useConsent } from '../context/ConsentContext';
import { normalizeUserCardRow, type UserCardRow } from '../types/card';

type PrivacyTab = 'rights' | 'registry' | 'cookies' | 'legal';

export function PrivacyCenter() {
  const { user, openAuthModal, signOut } = useAuth();
  const { record, choices, openModal, purgeOptionalStorage } = useConsent();

  const [activeTab, setActiveTab] = useState<PrivacyTab>('rights');
  const [exporting, setExporting] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [revokingAll, setRevokingAll] = useState<boolean>(false);

  /**
   * Droit d'accès & Portabilité (Articles 15 & 20 RGPD) :
   * Exporte un fichier JSON complet, structuré et horodaté de toutes les données du joueur.
   */
  const handleExportMyData = async () => {
    if (!user) {
      openAuthModal(
        'Connecte-toi pour télécharger l’archive JSON de tes données personnelles (Art. 15 & 20 RGPD).'
      );
      return;
    }

    setExporting(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase
        .from('user_cards')
        .select('id, mint_number, obtained_at, cards(*)')
        .order('obtained_at', { ascending: false });

      if (error) {
        setFeedback(
          'Impossible de récupérer les cartes pour l’export. Réessaie dans un instant.'
        );
        return;
      }

      const normalizedCards = ((data ?? []) as unknown as UserCardRow[])
        .map(normalizeUserCardRow)
        .filter((item): item is NonNullable<typeof item> => item !== null);

      const exportPayload = {
        schema: 'OUGH-RGPD-PORTABILITY-EXPORT-1.0',
        legalBasis: 'Articles 15 (Accès) & 20 (Portabilité) — Règlement (UE) 2016/679',
        exportedAt: new Date().toISOString(),
        account: {
          userId: user.id,
          email: user.email ?? null,
          createdAt: user.created_at ?? null,
          lastSignInAt: user.last_sign_in_at ?? null,
        },
        rgpdConsentProof: record ?? {
          status: 'NO_OPTIONAL_CONSENT_RECORDED',
          choices,
        },
        inventorySummary: {
          totalOwnedCards: normalizedCards.length,
        },
        ownedCards: normalizedCards.map((entry) => ({
          userCardId: entry.id,
          mintNumber: entry.mint_number,
          obtainedAt: entry.obtained_at,
          card: {
            id: entry.card.id,
            serialPrefix: entry.card.serial_prefix,
            name: entry.card.name,
            category: entry.card.category,
            rarity: entry.card.rarity,
            atk: entry.card.atk,
            def: entry.card.def,
            tag: entry.card.tag,
          },
        })),
      };

      const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      const dateStamp = new Date().toISOString().slice(0, 10);
      anchor.href = url;
      anchor.download = `ough-rgpd-export-${dateStamp}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);

      setFeedback(
        `Export JSON téléchargé (${normalizedCards.length} carte(s) incluse(s)).`
      );
    } finally {
      setExporting(false);
    }
  };

  /** Révocation globale des sessions sur tous les appareils */
  const handleGlobalSignOut = async () => {
    if (!user) return;
    setRevokingAll(true);
    try {
      await supabase.auth.signOut({ scope: 'global' });
      purgeOptionalStorage();
      await signOut();
      setFeedback(
        'Toutes tes sessions actives ont été révoquées et les préférences locales purgées.'
      );
    } finally {
      setRevokingAll(false);
    }
  };

  /** Copie d'une demande formelle d'effacement (Art. 17 RGPD) */
  const handleCopyErasureRequest = async () => {
    const text = [
      'Objet : Exercice du droit à l’effacement (Article 17 RGPD)',
      '',
      'Bonjour au DPO OUGH,',
      'Conformément à l’article 17 du Règlement (UE) 2016/679 (RGPD), je demande la suppression définitive de mon compte et de l’ensemble des données personnelles associées (profil auth.users et table user_cards).',
      '',
      `Identifiant compte (UID) : ${user?.id ?? '[NON CONNECTÉ]'}`,
      `Adresse email : ${user?.email ?? '[À COMPLÉTER]'}`,
      `Date de demande : ${new Date().toLocaleDateString('fr-FR')}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setFeedback(
        'Demande officielle d’effacement (Art. 17) copiée dans le presse-papiers. Réponse garantie sous 30 jours max (Art. 12.3).'
      );
    } catch {
      setFeedback(
        'Envoie ta demande au DPO en précisant ton adresse email (délai légal : 30 jours max).'
      );
    }
  };

  return (
    <div className="min-h-[calc(100vh-68px)] bg-hangar-concrete py-10 text-[#EAE6DC]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* En-tête */}
        <div className="mb-8 border-b border-white/15 pb-6">
          <div className="mb-2 inline-flex items-center gap-2 border border-white/15 bg-[#14171D] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#C6FF00] uppercase">
            <ShieldCheck className="h-3.5 w-3.5" />
            CONFORMITÉ RGPD (UE 2016/679) • LIGNES DIRECTRICES CNIL
          </div>
          <h1 className="font-display text-4xl font-bold tracking-tight text-white uppercase sm:text-5xl">
            CENTRE DE CONFIDENTIALITÉ & DROITS RGPD
          </h1>
          <p className="mt-2 max-w-2xl font-mono text-xs leading-relaxed text-concrete">
            Transparence totale sur tes données, zéro traceur publicitaire,
            export JSON en 1 clic et maîtrise complète de ton consentement.
          </p>
        </div>

        {/* Navigation par onglets */}
        <div className="mb-8 inline-flex flex-wrap border border-white/15 bg-[#12141A]">
          {(
            [
              { id: 'rights', label: '01 // Mes Droits & Export', icon: Download },
              { id: 'registry', label: '02 // Registre des Traitements', icon: Database },
              { id: 'cookies', label: '03 // Cookies & Stockage', icon: SlidersHorizontal },
              { id: 'legal', label: '04 // Mentions Légales & Sécurité', icon: FileText },
            ] as const
          ).map((tab, idx) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex cursor-pointer items-center gap-2 px-4 py-2.5 font-mono text-xs font-bold uppercase ${
                  idx > 0 ? 'border-l border-white/15' : ''
                } ${
                  active
                    ? 'bg-[#EAE6DC] text-[#0B0C0E]'
                    : 'text-[#C8C4BA] hover:bg-[#1B1F27] hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {feedback && (
          <div className="alu-brushed mb-6 flex items-center gap-2.5 border border-black p-4 font-mono text-xs font-bold text-[#0B0C0E] shadow-brutal-sm">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        {/* =========================================================
            ONGLET 1 : EXERCICE DIRECT DES DROITS RGPD
           ========================================================= */}
        {activeTab === 'rights' && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Droit d'accès & Portabilité */}
            <div className="hangar-panel flex flex-col justify-between p-6">
              <div>
                <span className="border border-white/15 bg-[#0A0B0E] px-2 py-0.5 font-mono text-[10px] font-bold text-[#EAE6DC] uppercase">
                  ARTICLES 15 & 20 RGPD
                </span>
                <h2 className="mt-3 font-display text-2xl font-bold text-white uppercase">
                  ACCÈS & PORTABILITÉ (EXPORT JSON)
                </h2>
                <p className="mt-2 text-sm text-[#B8BCC6]">
                  Télécharge instantanément une archive JSON structurée et
                  lisible par machine contenant ton compte, ta preuve de
                  consentement RGPD et l’intégralité de ta collection de cartes
                  numérotées.
                </p>
              </div>
              <div className="mt-6">
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => void handleExportMyData()}
                  className="alu-brushed inline-flex w-full cursor-pointer items-center justify-center gap-2 border border-black px-4 py-3 font-mono text-xs font-bold text-[#0B0C0E] uppercase shadow-brutal-sm disabled:opacity-60"
                >
                  {exporting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Génération de l’archive...
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4" />
                      Télécharger mes données (.JSON)
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Retrait de consentement & Purge locale */}
            <div className="hangar-panel flex flex-col justify-between p-6">
              <div>
                <span className="border border-white/15 bg-[#0A0B0E] px-2 py-0.5 font-mono text-[10px] font-bold text-[#EAE6DC] uppercase">
                  ARTICLE 7.3 RGPD
                </span>
                <h2 className="mt-3 font-display text-2xl font-bold text-white uppercase">
                  GESTION & RETRAIT DU CONSENTEMENT
                </h2>
                <p className="mt-2 text-sm text-[#B8BCC6]">
                  Modifie ou retire ton consentement à tout moment en un clic.
                  Statut actuel :{' '}
                  <strong className="font-mono text-xs text-white">
                    Préférences {choices.preferences ? 'ACTIVES' : 'REFUSÉES'} /
                    Diagnostics{' '}
                    {choices.localDiagnostics ? 'ACTIFS' : 'REFUSÉS'}
                  </strong>
                  .
                </p>
                {record && (
                  <p className="mt-2 font-mono text-[11px] text-concrete">
                    Enregistré le{' '}
                    {new Date(record.decidedAt).toLocaleDateString('fr-FR')} —
                    Expire le{' '}
                    {new Date(record.expiresAt).toLocaleDateString('fr-FR')} (6
                    mois max).
                  </p>
                )}
              </div>
              <div className="mt-6 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={openModal}
                  className="alu-brushed flex-1 cursor-pointer border border-black px-4 py-3 font-mono text-xs font-bold text-[#0B0C0E] uppercase shadow-brutal-sm"
                >
                  Modifier mes choix
                </button>
                <button
                  type="button"
                  onClick={() => {
                    purgeOptionalStorage();
                    setFeedback(
                      'Toutes les clés optionnelles locales ont été supprimées.'
                    );
                  }}
                  className="cursor-pointer border border-white/20 bg-[#1B1F27] px-4 py-3 font-mono text-xs font-bold text-[#EAE6DC] uppercase hover:border-[#FF4D00]"
                >
                  Purger le cache local
                </button>
              </div>
            </div>

            {/* Révocation globale des sessions */}
            <div className="hangar-panel flex flex-col justify-between p-6">
              <div>
                <span className="border border-white/15 bg-[#0A0B0E] px-2 py-0.5 font-mono text-[10px] font-bold text-[#EAE6DC] uppercase">
                  SÉCURITÉ COMPTE // ART. 32 RGPD
                </span>
                <h2 className="mt-3 font-display text-2xl font-bold text-white uppercase">
                  RÉVOCATION GLOBALE DES SESSIONS
                </h2>
                <p className="mt-2 text-sm text-[#B8BCC6]">
                  Déconnecte immédiatement tous les appareils et navigateurs
                  connectés à ton compte Supabase Auth et purge les jetons
                  locaux.
                </p>
              </div>
              <div className="mt-6">
                <button
                  type="button"
                  disabled={!user || revokingAll}
                  onClick={() => void handleGlobalSignOut()}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 border border-white/20 bg-[#0A0B0E] px-4 py-3 font-mono text-xs font-bold text-[#EAE6DC] uppercase hover:border-[#FF4D00] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <LogOut className="h-4 w-4" />
                  {user
                    ? 'Révoquer toutes mes sessions actives'
                    : 'Connecte-toi pour gérer tes sessions'}
                </button>
              </div>
            </div>

            {/* Droit à l'effacement & Réclamation CNIL */}
            <div className="hangar-panel flex flex-col justify-between p-6">
              <div>
                <span className="border border-black bg-[#FF4D00] px-2 py-0.5 font-mono text-[10px] font-bold text-white uppercase">
                  ARTICLES 17 & 77 RGPD
                </span>
                <h2 className="mt-3 font-display text-2xl font-bold text-white uppercase">
                  DROIT À L’EFFACEMENT & RECOURS CNIL
                </h2>
                <p className="mt-2 text-sm text-[#B8BCC6]">
                  Tu peux demander la suppression définitive de ton compte et de
                  tes cartes (traitement garanti sous 30 jours maximum — Art.
                  12.3). Tu disposes également du droit d’introduire une
                  réclamation auprès de la CNIL.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleCopyErasureRequest()}
                  className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 border border-black bg-[#FF4D00] px-4 py-3 font-mono text-xs font-bold text-white uppercase"
                >
                  <Trash2 className="h-4 w-4" />
                  <Copy className="h-3.5 w-3.5" />
                  Copier demande d’effacement
                </button>
                <a
                  href="https://www.cnil.fr/fr/plaintes"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 border border-white/20 bg-[#1B1F27] px-4 py-3 font-mono text-xs font-bold text-[#EAE6DC] uppercase hover:border-white/50"
                >
                  CNIL.fr
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================
            ONGLET 2 : REGISTRE DES TRAITEMENTS (ART. 13 & 30)
           ========================================================= */}
        {activeTab === 'registry' && (
          <div className="space-y-6">
            <div className="overflow-x-auto border border-white/15 bg-[#12141A] shadow-brutal">
              <table className="w-full border-collapse text-left font-mono text-xs">
                <thead>
                  <tr className="border-b border-white/15 bg-[#090A0D] text-[10px] text-concrete uppercase">
                    <th className="px-4 py-3">FINALITÉ</th>
                    <th className="px-4 py-3">DONNÉES MINIMALES</th>
                    <th className="px-4 py-3">BASE LÉGALE (ART. 6)</th>
                    <th className="px-4 py-3">SOUS-TRAITANT</th>
                    <th className="px-4 py-3">CONSERVATION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 text-[#C8C4BA]">
                  <tr>
                    <td className="px-4 py-3.5 font-bold">
                      Authentification & Compte
                    </td>
                    <td className="px-4 py-3.5">
                      Email, hash mot de passe (bcrypt), UID technique
                    </td>
                    <td className="px-4 py-3.5">
                      Exécution du contrat (Art. 6.1.b)
                    </td>
                    <td className="px-4 py-3.5">
                      Supabase Auth (TLS 1.3 / AES-256 / SCC UE)
                    </td>
                    <td className="px-4 py-3.5">
                      Durée du compte + suppression sous 30j après demande
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3.5 font-bold">
                      Inventaire & Tirages Boosters
                    </td>
                    <td className="px-4 py-3.5">
                      `user_id`, `card_id`, `mint_number`, date de tirage
                    </td>
                    <td className="px-4 py-3.5">
                      Exécution du service TCG (Art. 6.1.b)
                    </td>
                    <td className="px-4 py-3.5">
                      Supabase PostgreSQL (Row Level Security strict)
                    </td>
                    <td className="px-4 py-3.5">
                      Durée du compte actif (effacé en cascade sur clôture)
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3.5 font-bold">
                      Preuve de consentement RGPD
                    </td>
                    <td className="px-4 py-3.5">
                      Horodatage + choix booléens (localStorage uniquement)
                    </td>
                    <td className="px-4 py-3.5">
                      Obligation légale (Art. 6.1.c & Art. 7.1)
                    </td>
                    <td className="px-4 py-3.5">
                      Aucun (stocké uniquement sur ton terminal)
                    </td>
                    <td className="px-4 py-3.5">6 mois maximum (180 jours)</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3.5 font-bold">
                      Sécurité & Anti-abus
                    </td>
                    <td className="px-4 py-3.5">
                      Limitation de débit locale en mémoire RAM
                    </td>
                    <td className="px-4 py-3.5">
                      Intérêt légitime de sécurité (Art. 6.1.f)
                    </td>
                    <td className="px-4 py-3.5">Aucun (volatile en mémoire)</td>
                    <td className="px-4 py-3.5">60 secondes glissantes</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="hangar-panel p-5 font-mono text-xs leading-relaxed text-[#C8C4BA]">
              <strong className="text-white uppercase">
                ENGAGEMENT ZÉRO MONÉTISATION DE DONNÉES :
              </strong>{' '}
              OUGH ne vend, ne loue et ne partage aucune donnée personnelle à
              des régies publicitaires, courtiers en données ou réseaux sociaux.
              Aucun pixel de suivi tiers (Meta, Google Analytics, TikTok) n’est
              chargé.
            </div>
          </div>
        )}

        {/* =========================================================
            ONGLET 3 : AUDIT DES COOKIES & STOCKAGES LOCAUX
           ========================================================= */}
        {activeTab === 'cookies' && (
          <div className="space-y-6">
            <div className="overflow-x-auto border border-white/15 bg-[#12141A] shadow-brutal">
              <table className="w-full border-collapse text-left font-mono text-xs">
                <thead>
                  <tr className="border-b border-white/15 bg-[#090A0D] text-[10px] text-concrete uppercase">
                    <th className="px-4 py-3">CLÉ / TRACEUR</th>
                    <th className="px-4 py-3">CATÉGORIE</th>
                    <th className="px-4 py-3">FINALITÉ EXACTE</th>
                    <th className="px-4 py-3">DURÉE</th>
                    <th className="px-4 py-3">STATUT</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 text-[#C8C4BA]">
                  <tr>
                    <td className="px-4 py-3.5 font-bold">sb-*-auth-token</td>
                    <td className="px-4 py-3.5">Strictement nécessaire</td>
                    <td className="px-4 py-3.5">
                      Jeton d’authentification Supabase Auth (maintien de
                      session sécurisée)
                    </td>
                    <td className="px-4 py-3.5">Durée de la session</td>
                    <td className="px-4 py-3.5 font-bold">ACTIF (EXEMPTÉ)</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3.5 font-bold">
                      ough_rgpd_consent_v1
                    </td>
                    <td className="px-4 py-3.5">Strictement nécessaire</td>
                    <td className="px-4 py-3.5">
                      Enregistrement de tes choix de confidentialité et preuve
                      horodatée
                    </td>
                    <td className="px-4 py-3.5">180 jours max (CNIL)</td>
                    <td className="px-4 py-3.5 font-bold">ACTIF (EXEMPTÉ)</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3.5 font-bold">ough_pref_*</td>
                    <td className="px-4 py-3.5">Préférences (Optionnel)</td>
                    <td className="px-4 py-3.5">
                      Mémorisation locale du mode d’affichage de la collection
                    </td>
                    <td className="px-4 py-3.5">Jusqu’au retrait</td>
                    <td className="px-4 py-3.5 font-bold">
                      {choices.preferences ? 'AUTORISÉ' : 'BLOQUÉ'}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <button
              type="button"
              onClick={openModal}
              className="alu-brushed inline-flex cursor-pointer items-center gap-2 border-2 border-carbon px-5 py-3 font-mono text-xs font-bold text-carbon uppercase shadow-brutal-sm"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Ouvrir le gestionnaire de consentement
            </button>
          </div>
        )}

        {/* =========================================================
            ONGLET 4 : MENTIONS LÉGALES & ARCHITECTURE SÉCURITÉ
           ========================================================= */}
        {activeTab === 'legal' && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="hangar-panel p-6">
              <h2 className="font-display text-2xl font-bold text-white uppercase">
                MENTIONS LÉGALES & CONTACT DPO
              </h2>
              <ul className="mt-4 space-y-2.5 font-mono text-xs leading-relaxed text-[#C8C4BA]">
                <li>
                  <strong>Éditeur :</strong> Projet OUGH — Collection Numérique
                  Edition 305.
                </li>
                <li>
                  <strong>Délégué à la Protection des Données (DPO) :</strong>{' '}
                  dpo@ough-tcg.example (réponse sous 30 jours maximum).
                </li>
                <li>
                  <strong>Base de données & Authentification :</strong> Supabase
                  Inc. (PostgreSQL isolé avec Row Level Security activé).
                </li>
                <li>
                  <strong>Autorité de contrôle compétente :</strong> Commission
                  Nationale de l’Informatique et des Libertés (CNIL), 3 Place de
                  Fontenoy, 75007 Paris.
                </li>
              </ul>
            </div>

            <div className="border-2 border-carbon bg-[#16181B] p-6 text-[#D6D3CB] shadow-brutal">
              <h2 className="font-display text-2xl font-bold uppercase">
                ARCHITECTURE DE SÉCURITÉ APPLIQUÉE
              </h2>
              <ul className="mt-4 space-y-2 font-mono text-xs leading-relaxed text-[#C8CCD0]">
                <li>
                  • <strong>Row Level Security (RLS) :</strong> Lecture des
                  cartes joueur strictement cloisonnée à `auth.uid() = user_id`.
                </li>
                <li>
                  • <strong>Intégrité des tirages :</strong> Aucun `INSERT`
                  direct côté client — exécution atomique via la RPC serveur
                  `open_booster`.
                </li>
                <li>
                  • <strong>Défense XSS & Clickjacking :</strong> En-têtes
                  `Content-Security-Policy`, `X-Frame-Options: DENY`,
                  `HSTS`, `Permissions-Policy` et sanitisation stricte des URLs
                  d’images.
                </li>
                <li>
                  • <strong>Durcissement Auth :</strong> Politique mot de passe
                  ANSSI (10+ caractères mixtes) et limitation anti-brute-force.
                </li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
