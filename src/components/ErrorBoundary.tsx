import { Component, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Pare-feu React global : intercepte les crashs d'exécution sans jamais exposer
 * de stack trace ni de détails techniques sensibles à l'utilisateur.
 */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  override state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(): void {
    // Volontairement silencieux en production pour éviter toute fuite console
  }

  handleReload = (): void => {
    this.setState({ hasError: false });
    window.location.href = '/';
  };

  override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#D6D3CB] p-6 text-[#141517]">
          <div className="w-full max-w-lg border-2 border-[#141517] bg-[#DFDDD6] p-8 text-center shadow-[6px_6px_0px_0px_#141517]">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center border-2 border-[#141517] bg-[#C83E13] text-white">
              <AlertTriangle className="h-7 w-7" />
            </div>
            <div className="font-mono text-[10px] font-bold tracking-widest text-[#6E7278] uppercase">
              PROTECTION SYSTÈME // ARRÊT SÉCURISÉ
            </div>
            <h1 className="mt-2 font-display text-3xl font-bold uppercase">
              INCIDENT D’AFFICHAGE DÉTECTÉ
            </h1>
            <p className="mt-2 font-mono text-xs text-[#6E7278]">
              L’application a été isolée proprement pour protéger ta session et
              tes données.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="alu-brushed mt-6 inline-flex cursor-pointer items-center gap-2 border-2 border-[#141517] px-5 py-3 font-mono text-xs font-bold text-[#141517] uppercase shadow-[3px_3px_0px_0px_#141517]"
            >
              <RotateCcw className="h-4 w-4" />
              Revenir à l’accueil
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
