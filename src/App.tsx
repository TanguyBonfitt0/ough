import { lazy, Suspense } from 'react';
import { RouterProvider, useRouter } from './lib/router';
import { AuthProvider } from './context/AuthContext';
import { ConsentProvider } from './context/ConsentContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { AuthModal } from './components/AuthModal';
import { CookieBanner } from './components/CookieBanner';
import { OpenPack } from './pages/OpenPack';

// Chargement à la demande pour les vues secondaires
const Collection = lazy(() =>
  import('./pages/Collection').then((m) => ({ default: m.Collection }))
);
const PrivacyCenter = lazy(() =>
  import('./pages/PrivacyCenter').then((m) => ({ default: m.PrivacyCenter }))
);

function RouteFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-hangar-concrete px-4">
      <div className="border border-white/15 bg-[#111318] px-5 py-3 font-mono text-[11px] font-bold tracking-widest text-[#EAE6DC] uppercase">
        CHARGEMENT...
      </div>
    </div>
  );
}

function AppRoutes() {
  const { path } = useRouter();

  switch (path) {
    case '/collection':
      return <Collection />;
    case '/privacy':
      return <PrivacyCenter />;
    case '/open':
    case '/':
    default:
      return <OpenPack />;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <ConsentProvider>
        <RouterProvider>
          <AuthProvider>
            <div className="flex min-h-screen flex-col bg-hangar text-bone">
              <Navbar />
              <main className="flex-1">
                <Suspense fallback={<RouteFallback />}>
                  <AppRoutes />
                </Suspense>
              </main>
              <Footer />
              <AuthModal />
              <CookieBanner />
            </div>
          </AuthProvider>
        </RouterProvider>
      </ConsentProvider>
    </ErrorBoundary>
  );
}
