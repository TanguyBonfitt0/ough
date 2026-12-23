import { lazy, Suspense } from 'react';
import { RouterProvider, useRouter } from './lib/router';
import { AuthProvider } from './context/AuthContext';
import { ConsentProvider } from './context/ConsentContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { AuthModal } from './components/AuthModal';
import { CookieBanner } from './components/CookieBanner';

// Chargement à la demande (code splitting par route)
const Home = lazy(() =>
  import('./pages/Home').then((m) => ({ default: m.Home }))
);
const OpenPack = lazy(() =>
  import('./pages/OpenPack').then((m) => ({ default: m.OpenPack }))
);
const Collection = lazy(() =>
  import('./pages/Collection').then((m) => ({ default: m.Collection }))
);
const Catalog = lazy(() =>
  import('./pages/Catalog').then((m) => ({ default: m.Catalog }))
);
const PrivacyCenter = lazy(() =>
  import('./pages/PrivacyCenter').then((m) => ({ default: m.PrivacyCenter }))
);

function RouteFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-paper-grain px-4">
      <div className="border-2 border-carbon bg-[#DFDDD6] px-6 py-4 font-mono text-xs font-bold text-carbon uppercase shadow-brutal-sm">
        CHARGEMENT DU MODULE...
      </div>
    </div>
  );
}

function AppRoutes() {
  const { path } = useRouter();

  switch (path) {
    case '/open':
      return <OpenPack />;
    case '/collection':
      return <Collection />;
    case '/catalog':
      return <Catalog />;
    case '/privacy':
      return <PrivacyCenter />;
    case '/':
    default:
      return <Home />;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <ConsentProvider>
        <RouterProvider>
          <AuthProvider>
            <div className="flex min-h-screen flex-col bg-paper text-carbon">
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
