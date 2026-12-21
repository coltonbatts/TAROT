import { lazy, Suspense, useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AmbientField } from "./components/AmbientField";
import { CommandPalette, ShortcutsModal } from "./components/CommandPalette";
import { ErrorBoundary } from "./components/ErrorBoundary";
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

const AtlasPage = lazy(() =>
  import("./pages/AtlasPage").then((m) => ({ default: m.AtlasPage })),
);

function RouteFallback() {
  return (
    <div
      className="flex min-h-[60vh] flex-col items-center justify-center gap-3 font-mono text-[11px] uppercase tracking-archive text-muted"
      aria-busy="true"
    >
      <span className="animate-pulse-slow text-base text-ochre" aria-hidden>
        ✦
      </span>
      <span>Loading archive…</span>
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
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  // Global ⌘K / Ctrl+K for Command Palette and "?" for Keyboard Shortcuts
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
      <div className="relative flex min-h-screen flex-col bg-void text-bone">
        <div className="ambient-backdrop pointer-events-none fixed inset-0 -z-20" aria-hidden />
        <AmbientField />
        <div
          className="deck-grain pointer-events-none fixed inset-0 -z-10 opacity-[0.038] mix-blend-overlay"
          aria-hidden
        />

        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:border focus:border-ochre focus:bg-panel focus:px-4 focus:py-2 focus:font-mono focus:text-xs focus:text-bone"
        >
          Skip to content
        </a>

        <ScrollToTop />
        <SiteHeader
          onOpenPalette={() => setPaletteOpen(true)}
          onOpenShortcuts={() => setShortcutsOpen(true)}
        />

        <main id="main" className="flex flex-1 flex-col">
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<LibraryPage />} />
              <Route path="/system" element={<FidelitySystemPage />} />
              <Route path="/reading" element={<ReadingPage />} />
              <Route path="/atlas" element={<AtlasPage />} />
              <Route path="/compare" element={<ComparePage />} />
              <Route path="/cards/:slug" element={<CardDetailPage />} />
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
