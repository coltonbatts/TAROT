import { lazy, Suspense, useEffect, useState } from "react";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { CommandPalette, ShortcutsModal } from "./components/CommandPalette";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { LearnNav } from "./components/LearnNav";
import { SiteHeader } from "./components/SiteHeader";
import { HomePage } from "./pages/HomePage";

const LibraryPage = lazy(() =>
  import("./pages/LibraryPage").then((m) => ({ default: m.LibraryPage })),
);
const CardDetailPage = lazy(() =>
  import("./pages/CardDetailPage").then((m) => ({ default: m.CardDetailPage })),
);
const ReadingPage = lazy(() =>
  import("./pages/ReadingPage").then((m) => ({ default: m.ReadingPage })),
);
const LearnPage = lazy(() => import("./pages/LearnPage").then((m) => ({ default: m.LearnPage })));
const AtlasPage = lazy(() => import("./pages/AtlasPage").then((m) => ({ default: m.AtlasPage })));
const ComparePage = lazy(() =>
  import("./pages/ComparePage").then((m) => ({ default: m.ComparePage })),
);
const FidelitySystemPage = lazy(() =>
  import("./pages/FidelitySystemPage").then((m) => ({ default: m.FidelitySystemPage })),
);

function RouteFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center" aria-busy="true">
      <img src="/art/magpie-small.webp" alt="" width={80} className="animate-pulse" />
      <span className="sr-only">Loading</span>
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

/** Atlas, Compare and Study: reference pages that live inside Learn. */
function StudyLayout() {
  return (
    <>
      <LearnNav />
      <div className="study-page">
        <Outlet />
      </div>
    </>
  );
}

export default function App() {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  // ⌘K / Ctrl+K opens search, "?" lists keyboard shortcuts.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setShortcutsOpen(false);
        setPaletteOpen((v) => !v);
        return;
      }
      if (event.key === "?" && !event.metaKey && !event.ctrlKey && !event.altKey) {
        const tag = (event.target as HTMLElement | null)?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        event.preventDefault();
        setPaletteOpen(false);
        setShortcutsOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <ErrorBoundary>
      <div className="relative flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-bone focus:px-5 focus:py-3 focus:text-panel"
        >
          Skip to content
        </a>
        <ScrollToTop />
        <SiteHeader onOpenPalette={() => setPaletteOpen(true)} />
        <main id="main" className="flex flex-1 flex-col">
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/reading" element={<ReadingPage />} />
              <Route path="/cards" element={<LibraryPage />} />
              <Route path="/cards/:slug" element={<CardDetailPage />} />
              <Route path="/learn" element={<LearnPage />} />
              <Route element={<StudyLayout />}>
                <Route path="/atlas" element={<AtlasPage />} />
                <Route path="/compare" element={<ComparePage />} />
                <Route path="/system" element={<FidelitySystemPage />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </main>
        <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
        <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      </div>
    </ErrorBoundary>
  );
}
