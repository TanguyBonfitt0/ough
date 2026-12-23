import { useMemo, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Link } from '../lib/router';
import {
  assessPasswordStrength,
  createRateLimiter,
  isValidEmail,
} from '../lib/security';
import { HypeStar, OughLogo } from './BrandElements';

type AuthMode = 'signin' | 'signup';

export function AuthModal() {
  const {
    isAuthModalOpen,
    authModalReason,
    closeAuthModal,
    signIn,
    signUp,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rgpdAccepted, setRgpdAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Protection anti-brute-force côté client : 5 tentatives par fenêtre de 60s
  const rateLimiterRef = useRef(createRateLimiter(5, 60_000));

  const passwordCheck = useMemo(
    () => assessPasswordStrength(password),
    [password]
  );

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const limit = rateLimiterRef.current.check();
    if (!limit.allowed) {
      setErrorMsg(
        `Trop de tentatives. Par sécurité, patiente ${limit.retryAfterSec}s avant de réessayer.`
      );
      return;
    }

    if (!isValidEmail(email)) {
      setErrorMsg('Adresse email invalide.');
      return;
    }

    if (mode === 'signup') {
      if (!passwordCheck.isAcceptable) {
        setErrorMsg(
          `Mot de passe trop faible. Requis : ${passwordCheck.missing.join(', ')}.`
        );
        return;
      }
      if (!rgpdAccepted) {
        setErrorMsg(
          'Tu dois accepter la Politique de Confidentialité (RGPD) pour créer un compte.'
        );
        return;
      }
    } else if (password.length < 6) {
      setErrorMsg('Identifiants invalides.');
      return;
    }

    rateLimiterRef.current.record();
    setSubmitting(true);

    try {
      if (mode === 'signin') {
        const { error } = await signIn(email, password);
        if (error) {
          setErrorMsg(error);
        } else {
          rateLimiterRef.current.reset();
          setEmail('');
          setPassword('');
        }
      } else {
        const { error, needsEmailConfirmation } = await signUp(email, password);
        if (error) {
          setErrorMsg(error);
        } else if (needsEmailConfirmation) {
          rateLimiterRef.current.reset();
          setSuccessMsg(
            'Compte créé ! Vérifie ta boîte mail pour confirmer ton adresse, puis connecte-toi.'
          );
          setMode('signin');
          setPassword('');
        } else {
          rateLimiterRef.current.reset();
          setEmail('');
          setPassword('');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const strengthColor =
    passwordCheck.score >= 4
      ? 'bg-emerald-600'
      : passwordCheck.score === 3
        ? 'bg-blue-600'
        : passwordCheck.score === 2
          ? 'bg-amber-500'
          : 'bg-signal';

  return (
    <AnimatePresence>
      {isAuthModalOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Authentification sécurisée OUGH"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4"
          onClick={closeAuthModal}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="relative my-auto w-full max-w-md border border-white/20 bg-[#111317] text-[#EAE6DC] shadow-[0_28px_80px_rgba(0,0,0,0.9)]"
          >
            <div className="hazard-stripe-micro h-1.5 w-full" />
            <div className="flex items-center justify-between border-b border-white/15 bg-[#0A0B0E] px-5 py-3.5 text-[#EAE6DC]">
              <div className="flex items-center gap-2.5">
                <OughLogo variant="light" size="sm" />
                <span className="border border-white/20 bg-[#171A21] px-2 py-0.5 font-mono text-[10px] font-bold text-[#FF6A1A] uppercase">
                  ACCÈS HANGAR
                </span>
              </div>

              <button
                type="button"
                onClick={closeAuthModal}
                aria-label="Fermer le terminal"
                className="flex h-8 w-8 cursor-pointer items-center justify-center border border-white/20 bg-[#171A21] text-[#EAE6DC] transition-colors hover:border-[#FF4D00] hover:bg-[#FF4D00] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6">
              {authModalReason && (
                <div className="mb-5 flex items-start gap-2.5 border border-[#FF4D00]/40 bg-[#FF4D00]/10 p-3">
                  <HypeStar className="mt-0.5 h-4 w-4 shrink-0 text-[#FF4D00]" />
                  <p className="font-mono text-xs font-bold leading-relaxed text-[#EAE6DC]">
                    {authModalReason}
                  </p>
                </div>
              )}

              <div className="mb-5 grid grid-cols-2 border border-white/15 bg-[#0A0B0E]">
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className={`cursor-pointer py-2.5 font-mono text-xs font-bold uppercase transition-colors ${
                    mode === 'signin'
                      ? 'alu-brushed text-[#0B0C0E]'
                      : 'text-[#B8BCC2] hover:text-white'
                  }`}
                >
                  Connexion
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className={`cursor-pointer border-l border-white/15 py-2.5 font-mono text-xs font-bold uppercase transition-colors ${
                    mode === 'signup'
                      ? 'alu-brushed text-[#0B0C0E]'
                      : 'text-[#B8BCC2] hover:text-white'
                  }`}
                >
                  Inscription
                </button>
              </div>

              <div className="mb-4">
                <h2 className="font-display text-2xl font-bold tracking-tight text-white uppercase">
                  {mode === 'signin'
                    ? 'Identification Opérateur'
                    : 'Création de Compte Sécurisé'}
                </h2>
                <p className="mt-1 font-mono text-xs text-concrete">
                  {mode === 'signin'
                    ? 'Accède au poste de déscellage et à ton coffre RLS.'
                    : 'Collecte minimale (email uniquement) — zéro partage tiers.'}
                </p>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="mb-4 flex items-start gap-2 border-2 border-carbon bg-signal px-3 py-2.5 text-white"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span className="font-mono text-xs font-bold">{errorMsg}</span>
                </div>
              )}

              {successMsg && (
                <div className="alu-brushed mb-4 flex items-start gap-2 border-2 border-carbon px-3 py-2.5 text-carbon">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span className="font-mono text-xs font-bold">{successMsg}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="ough-auth-email"
                    className="mb-1.5 block font-mono text-xs font-bold uppercase"
                  >
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-concrete" />
                    <input
                      id="ough-auth-email"
                      type="email"
                      autoComplete="email"
                      maxLength={254}
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="operateur@ough-usine.ind"
                      className="w-full border border-white/20 bg-[#0B0C10] py-2.5 pr-3 pl-10 font-mono text-sm text-white placeholder:text-concrete/70 focus:border-[#FF4D00] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="ough-auth-password"
                    className="mb-1.5 block font-mono text-xs font-bold uppercase"
                  >
                    Mot de passe
                  </label>
                  <div className="relative">
                    <KeyRound className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-concrete" />
                    <input
                      id="ough-auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={
                        mode === 'signin' ? 'current-password' : 'new-password'
                      }
                      maxLength={128}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••"
                      className="w-full border border-white/20 bg-[#0B0C10] py-2.5 pr-10 pl-10 font-mono text-sm text-white placeholder:text-concrete/70 focus:border-[#FF4D00] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword
                          ? 'Masquer le mot de passe'
                          : 'Afficher le mot de passe'
                      }
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-concrete hover:text-white"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>

                  {/* Indicateur de robustesse ANSSI/CNIL à l'inscription */}
                  {mode === 'signup' && password.length > 0 && (
                    <div className="mt-2 space-y-1.5">
                      <div className="flex items-center justify-between font-mono text-[10px] font-bold">
                        <span className="text-concrete">
                          ROBUSTESSE (ANSSI/CNIL)
                        </span>
                        <span>{passwordCheck.label}</span>
                      </div>
                      <div className="grid grid-cols-4 gap-1">
                        {[1, 2, 3, 4].map((level) => (
                          <div
                            key={level}
                            className={`h-1.5 border border-carbon/30 ${
                              passwordCheck.score >= level
                                ? strengthColor
                                : 'bg-[#BFBCB3]'
                            }`}
                          />
                        ))}
                      </div>
                      {passwordCheck.missing.length > 0 && (
                        <p className="font-mono text-[10px] text-concrete">
                          Manquant : {passwordCheck.missing.join(' • ')}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Case de consentement RGPD explicite à l'inscription (Art. 7 & 13 RGPD) */}
                {mode === 'signup' && (
                  <label className="flex cursor-pointer items-start gap-2.5 border border-white/15 bg-[#0B0C10] p-3">
                    <input
                      type="checkbox"
                      checked={rgpdAccepted}
                      onChange={(e) => setRgpdAccepted(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[#FF4D00]"
                    />
                    <span className="font-mono text-[10px] leading-relaxed text-[#C8C4BA]">
                      J’ai pris connaissance de la{' '}
                      <Link
                        to="/privacy"
                        onClick={closeAuthModal}
                        className="font-bold text-white underline"
                      >
                        Politique de Confidentialité (RGPD)
                      </Link>{' '}
                      et j’accepte le traitement de mon email pour la gestion de
                      mon compte et de ma collection.
                    </span>
                  </label>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="alu-brushed flex w-full cursor-pointer items-center justify-center gap-2 border border-black px-4 py-3 font-mono text-sm font-bold tracking-wider text-[#0B0C0E] uppercase shadow-brutal transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Vérification...
                    </>
                  ) : mode === 'signin' ? (
                    '[ Valider Identification ]'
                  ) : (
                    '[ Créer Mon Compte Sécurisé ]'
                  )}
                </button>
              </form>

              <div className="mt-5 flex items-center justify-between border-t border-white/15 pt-3 font-mono text-[10px] text-concrete uppercase">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#C6FF00]" />
                  TLS 1.3 • RLS • RGPD
                </span>
                <Link
                  to="/privacy"
                  onClick={closeAuthModal}
                  className="underline hover:text-white"
                >
                  MES DROITS
                </Link>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
