import { Suspense, lazy, useEffect } from 'react';
import { MonitorSmartphone } from 'lucide-react';
import { registerGlobalShortcuts } from '@/app/shortcuts';
import { useAppRoute } from '@/app/router';
import { COLOR_SCHEME_STORAGE_KEY, useUiStore } from '@/store/useUiStore';
import { useProjectStore } from '@/store/useProjectStore';
import { decodeProjectFromHash } from '@/store/urlShare';
import { saveProjectToDb } from '@/store/db';
import { StageCanvas } from '@/components/stage/StageCanvas';
import { ControlDeck } from '@/components/deck/ControlDeck';

const PasteDataModal = lazy(() =>
  import('@/components/deck/PasteDataModal').then((m) => ({ default: m.PasteDataModal })),
);
const ExportModal = lazy(() =>
  import('@/components/stage/ExportModal').then((m) => ({ default: m.ExportModal })),
);
const ProjectsModal = lazy(() =>
  import('@/components/stage/ProjectsModal').then((m) => ({ default: m.ProjectsModal })),
);
const ShareModal = lazy(() =>
  import('@/components/stage/ShareModal').then((m) => ({ default: m.ShareModal })),
);
const AboutAppPage = lazy(() =>
  import('@/components/pages/AboutPages').then((m) => ({ default: m.AboutAppPage })),
);
const AboutDeveloperPage = lazy(() =>
  import('@/components/pages/AboutPages').then((m) => ({ default: m.AboutDeveloperPage })),
);

export function App() {
  const route = useAppRoute();
  const isFullscreenPreview = useUiStore((s) => s.isFullscreenPreview);
  const isPasteModalOpen = useUiStore((s) => s.isPasteModalOpen);
  const isExportModalOpen = useUiStore((s) => s.isExportModalOpen);
  const isProjectsModalOpen = useUiStore((s) => s.isProjectsModalOpen);
  const isShareModalOpen = useUiStore((s) => s.isShareModalOpen);
  const statusMessage = useUiStore((s) => s.statusMessage);
  const syncThemeFromEnvironment = useUiStore((s) => s.syncThemeFromEnvironment);
  const setActiveChartId = useUiStore((s) => s.setActiveChartId);
  const announceStatus = useUiStore((s) => s.announceStatus);

  const project = useProjectStore((s) => s.project);
  const hasStarted = useProjectStore((s) => s.hasStarted);
  const loadProject = useProjectStore((s) => s.loadProject);

  // Hydrate shared project from URL hash (`#data=...`) if present on initial load
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) return;
    const decoded = decodeProjectFromHash(hash);
    if (decoded) {
      loadProject(decoded);
      setActiveChartId(decoded.charts[0]?.id ?? 'chart_1');
      announceStatus(`Proyek bersama "${decoded.meta.name}" dimuat dari tautan`);
    }
  }, [loadProject, setActiveChartId, announceStatus]);

  // Debounced auto-save to local IndexedDB (Dexie.js) whenever active project changes
  useEffect(() => {
    if (!hasStarted) return;
    const timer = window.setTimeout(() => {
      void saveProjectToDb(project);
    }, 800);
    return () => window.clearTimeout(timer);
  }, [project, hasStarted]);

  useEffect(() => {
    syncThemeFromEnvironment();
    const unregisterShortcuts = registerGlobalShortcuts();

    const handleStorage = (event: StorageEvent) => {
      if (event.key === COLOR_SCHEME_STORAGE_KEY || event.key === null) {
        syncThemeFromEnvironment();
      }
    };
    window.addEventListener('storage', handleStorage);

    let mediaQuery: MediaQueryList | null = null;
    const handleMediaChange = () => {
      // Only update resolved theme when following OS; never remove an explicit stored override
      if (useUiStore.getState().appThemePreference === 'system') {
        syncThemeFromEnvironment();
      }
    };
    if (typeof window.matchMedia === 'function') {
      mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      mediaQuery.addEventListener?.('change', handleMediaChange);
    }

    return () => {
      unregisterShortcuts();
      window.removeEventListener('storage', handleStorage);
      mediaQuery?.removeEventListener?.('change', handleMediaChange);
    };
  }, [syncThemeFromEnvironment]);

  if (route === '/about-the-app') {
    return (
      <Suspense fallback={null}>
        <AboutAppPage />
      </Suspense>
    );
  }

  if (route === '/about-the-developer') {
    return (
      <Suspense fallback={null}>
        <AboutDeveloperPage />
      </Suspense>
    );
  }

  return (
    <div className="flex h-dvh w-screen flex-col overflow-hidden bg-[var(--imd-bg-stage)] text-[var(--imd-text-primary)]">
      {/* Subtle mobile quick-preview banner (desktop-first workspace per spec) */}
      <div className="flex shrink-0 items-center justify-center gap-1.5 border-b border-[var(--imd-border-subtle)] bg-[var(--imd-bg-elevated)] px-3 py-1 text-[11px] text-[var(--imd-text-secondary)] sm:hidden">
        <MonitorSmartphone className="h-3.5 w-3.5 shrink-0 text-[var(--imd-accent)]" aria-hidden="true" />
        <span>Mode pratinjau cepat. Buka di layar desktop untuk penyuntingan yang lebih optimal.</span>
      </div>

      <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {/* Top Zone: The Stage (58% height in normal workspace, 100% in Focus/Fullscreen mode) */}
        <div
          className={`flex min-h-0 flex-col overflow-hidden ${
            isFullscreenPreview ? 'flex-1 basis-full' : 'basis-[58%]'
          }`}
        >
          <StageCanvas />
        </div>

        {/* Bottom Zone: The Control Deck (42% height, hidden in Focus/Fullscreen mode) */}
        {!isFullscreenPreview ? (
          <div className="flex min-h-0 basis-[42%] flex-col overflow-hidden">
            <ControlDeck />
          </div>
        ) : null}
      </main>

      {/* Lazy-loaded Global Modals (only loaded on demand when opened) */}
      <Suspense fallback={null}>
        {isPasteModalOpen ? <PasteDataModal /> : null}
        {isExportModalOpen ? <ExportModal /> : null}
        {isProjectsModalOpen ? <ProjectsModal /> : null}
        {isShareModalOpen ? <ShareModal /> : null}
      </Suspense>

      {/* Always-mounted live region outside toolbars for screen-reader action feedback */}
      <p role="status" aria-live="polite" className="sr-only">
        {statusMessage}
      </p>
    </div>
  );
}
export default App;
