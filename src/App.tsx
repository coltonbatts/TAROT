import { lazy, Suspense, useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { SiteHeader } from "./components/SiteHeader";
import { LibraryPage } from "./pages/LibraryPage";

const CardDetailPage = lazy(() =>
  import("./pages/CardDetailPage").then((m) => ({ default: m.CardDetailPage })),
);

const ComparePage = lazy(() =>
  import("./pages/ComparePage").then((m) => ({ default: m.ComparePage })),
);

const FidelitySystemPage = lazy(() =>
  import("./pages/FidelitySystemPage").then((m) => ({ default: m.FidelitySystemPage })),
);

const ReadingPage = lazy(() =>
  import("./pages/ReadingPage").then((m) => ({ default: m.ReadingPage })),
);

function RouteFallback() {
  return (
    <div
      className="flex min-h-[60vh] items-center justify-center font-mono text-[11px] uppercase tracking-archive text-muted"
      aria-busy="true"
    >
      Loading…
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <div className="relative flex min-h-screen flex-col bg-void text-bone">
      <div className="ambient-backdrop pointer-events-none fixed inset-0 -z-20" aria-hidden />
      <div
        className="deck-grain pointer-events-none fixed inset-0 -z-10 opacity-[0.04] mix-blend-overlay"
        aria-hidden
      />

      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:border focus:border-line-strong focus:bg-panel focus:px-4 focus:py-2 focus:font-mono focus:text-xs focus:text-bone"
      >
        Skip to content
      </a>

      <ScrollToTop />
      <SiteHeader />

      <main id="main" className="flex flex-1 flex-col">
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<LibraryPage />} />
            <Route path="/system" element={<FidelitySystemPage />} />
            <Route path="/reading" element={<ReadingPage />} />
            <Route path="/compare" element={<ComparePage />} />
            <Route path="/cards/:slug" element={<CardDetailPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
    </div>
  );
}
