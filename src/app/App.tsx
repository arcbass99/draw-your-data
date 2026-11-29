import {
  Suspense,
  lazy,
  useEffect,
  useRef,
  useState,
  type DragEvent as ReactDragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { MonitorSmartphone, Upload } from 'lucide-react';
import { registerGlobalShortcuts } from '@/app/shortcuts';
import { useAppRoute } from '@/app/router';
import { COLOR_SCHEME_STORAGE_KEY, useUiStore } from '@/store/useUiStore';
import { useProjectStore } from '@/store/useProjectStore';
import { decodeProjectFromHash } from '@/store/urlShare';
import { saveProjectToDb } from '@/store/db';
import { parseProjectFileText, parseThemeTemplateText } from '@/store/projectFiles';
import { importDataFile } from '@/engine/stats/fileImport';
import { StageCanvas } from '@/components/stage/StageCanvas';
import { ControlDeck } from '@/components/deck/ControlDeck';
import { ToastNotification } from '@/components/ui/ToastNotification';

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

const SUPPORTED_DATA_EXTS = ['.csv', '.tsv', '.txt', '.xlsx', '.xls', '.ods'];

export function App() {
  const route = useAppRoute();
  const mainRef = useRef<HTMLElement | null>(null);
  const dragDepthRef = useRef(0);
  const [isDragActive, setIsDragActive] = useState(false);

  const isFullscreenPreview = useUiStore((s) => s.isFullscreenPreview);
  const isPasteModalOpen = useUiStore((s) => s.isPasteModalOpen);
  const isExportModalOpen = useUiStore((s) => s.isExportModalOpen);
  const isProjectsModalOpen = useUiStore((s) => s.isProjectsModalOpen);
  const isShareModalOpen = useUiStore((s) => s.isShareModalOpen);
  const statusMessage = useUiStore((s) => s.statusMessage);
  const stageHeightPercent = useUiStore((s) => s.stageHeightPercent);
  const setStageHeightPercent = useUiStore((s) => s.setStageHeightPercent);
  const resetStageHeight = useUiStore((s) => s.resetStageHeight);
  const syncThemeFromEnvironment = useUiStore((s) => s.syncThemeFromEnvironment);
  const setActiveChartId = useUiStore((s) => s.setActiveChartId);
  const announceStatus = useUiStore((s) => s.announceStatus);

  const project = useProjectStore((s) => s.project);
  const hasStarted = useProjectStore((s) => s.hasStarted);
  const loadProject = useProjectStore((s) => s.loadProject);
  const importDataset = useProjectStore((s) => s.importDataset);
  const applyThemeTemplate = useProjectStore((s) => s.applyThemeTemplate);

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

  const handleSplitterPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const mainEl = mainRef.current;
    if (!mainEl) return;
    event.preventDefault();

    const handleMove = (moveEvent: PointerEvent) => {
      const rect = mainEl.getBoundingClientRect();
      if (rect.height <= 0) return;
      const pct = ((moveEvent.clientY - rect.top) / rect.height) * 100;
      setStageHeightPercent(pct);
    };

    const handleUp = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
  };

  const handleSplitterKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setStageHeightPercent(stageHeightPercent - 3);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      setStageHeightPercent(stageHeightPercent + 3);
    } else if (event.key === 'Home') {
      event.preventDefault();
      setStageHeightPercent(35);
    } else if (event.key === 'End') {
      event.preventDefault();
      setStageHeightPercent(75);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      resetStageHeight();
      announceStatus('Tinggi panel dikembalikan ke posisi awal');
    }
  };

  const hasDraggedFiles = (event: ReactDragEvent<HTMLDivElement>): boolean => {
    const types = event.dataTransfer?.types;
    if (!types) return false;
    return Array.from(types).includes('Files');
  };

  const handleDragEnter = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!hasDraggedFiles(event)) return;
    event.preventDefault();
    dragDepthRef.current += 1;
    setIsDragActive(true);
  };

  const handleDragOver = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!hasDraggedFiles(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  };

  const handleDragLeave = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!hasDraggedFiles(event)) return;
    event.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragActive(false);
    }
  };

  const handleDrop = async (event: ReactDragEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragDepthRef.current = 0;
    setIsDragActive(false);

    const file = event.dataTransfer?.files?.[0];
    if (!file) return;

    const lower = file.name.toLowerCase();
    try {
      if (lower.endsWith('.imd')) {
        const text = await file.text();
        const parsed = parseProjectFileText(text);
        loadProject(parsed);
        setActiveChartId(parsed.charts[0]?.id ?? 'chart_1');
        announceStatus(`Proyek "${parsed.meta.name}" berhasil dimuat`);
        return;
      }

      if (lower.endsWith('.json')) {
        const text = await file.text();
        try {
          const parsed = parseProjectFileText(text);
          loadProject(parsed);
          setActiveChartId(parsed.charts[0]?.id ?? 'chart_1');
          announceStatus(`Proyek "${parsed.meta.name}" berhasil dimuat`);
        } catch {
          const theme = parseThemeTemplateText(text);
          applyThemeTemplate(theme);
          announceStatus(`Template tema "${theme.name}" diterapkan`);
        }
        return;
      }

      if (SUPPORTED_DATA_EXTS.some((ext) => lower.endsWith(ext))) {
        const result = await importDataFile(file, project.dataset.options);
        importDataset(result.dataset, result.projectName);
        setActiveChartId('chart_1');
        announceStatus(
          `Berkas ${file.name} dimuat (${result.dataset.rows.length} baris × ${result.dataset.columns.length} kolom)`,
        );
        return;
      }

      announceStatus(
        'Format berkas tidak didukung. Gunakan .csv, .xlsx, .ods, .imd, atau .json.',
      );
    } catch (error) {
      announceStatus(
        error instanceof Error ? error.message : 'Gagal membaca berkas yang dijatuhkan.',
      );
    }
  };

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
    <div
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="relative flex h-dvh w-screen flex-col overflow-hidden bg-[var(--imd-bg-stage)] text-[var(--imd-text-primary)]"
    >
      {/* Subtle mobile quick-preview banner (desktop-first workspace per spec) */}
      <div className="flex shrink-0 items-center justify-center gap-1.5 border-b border-[var(--imd-border-subtle)] bg-[var(--imd-bg-elevated)] px-3 py-1 text-[11px] text-[var(--imd-text-secondary)] sm:hidden">
        <MonitorSmartphone className="h-3.5 w-3.5 shrink-0 text-[var(--imd-accent)]" aria-hidden="true" />
        <span>Mode pratinjau cepat. Buka di layar desktop untuk penyuntingan yang lebih optimal.</span>
      </div>

      <main ref={mainRef} className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {/* Top Zone: The Stage (resizable height in normal workspace, 100% in Focus/Fullscreen mode) */}
        <div
          style={isFullscreenPreview ? undefined : { flexBasis: `${stageHeightPercent}%` }}
          className={`flex min-h-0 flex-col overflow-hidden ${
            isFullscreenPreview ? 'flex-1 basis-full' : 'shrink-0'
          }`}
        >
          <StageCanvas />
        </div>

        {/* Resizable Horizontal Split-Pane Divider */}
        {!isFullscreenPreview ? (
          <div
            role="separator"
            tabIndex={0}
            aria-orientation="horizontal"
            aria-label="Ubah tinggi area grafik dan panel kontrol"
            aria-valuemin={35}
            aria-valuemax={75}
            aria-valuenow={Math.round(stageHeightPercent)}
            title="Seret untuk mengubah tinggi panel (klik ganda untuk reset)"
            onPointerDown={handleSplitterPointerDown}
            onDoubleClick={() => {
              resetStageHeight();
              announceStatus('Tinggi panel dikembalikan ke posisi awal');
            }}
            onKeyDown={handleSplitterKeyDown}
            className="group flex h-2 shrink-0 cursor-row-resize items-center justify-center bg-[var(--imd-bg-deck)] transition-colors hover:bg-[var(--imd-bg-active)]"
          >
            <span
              aria-hidden="true"
              className="h-1 w-12 rounded-full bg-[var(--imd-border)] transition-colors group-hover:bg-[var(--imd-accent)]"
            />
          </div>
        ) : null}

        {/* Bottom Zone: The Control Deck */}
        {!isFullscreenPreview ? (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <ControlDeck />
          </div>
        ) : null}
      </main>

      {/* Global Drag-and-Drop Overlay (outside #imd-export-root) */}
      {isDragActive ? (
        <div
          data-dropzone-overlay="true"
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[var(--imd-bg-stage)]/80 p-6 backdrop-blur-xs"
        >
          <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-[var(--imd-accent)] bg-[var(--imd-bg-elevated)] px-8 py-6 text-center shadow-xl">
            <Upload className="h-8 w-8 text-[var(--imd-accent)]" aria-hidden="true" />
            <p className="text-sm font-bold text-[var(--imd-text-primary)]">
              Lepaskan berkas di sini untuk memuat
            </p>
            <p className="text-xs text-[var(--imd-text-secondary)]">
              Mendukung .csv, .tsv, .xlsx, .ods, proyek .imd, dan template tema .json
            </p>
          </div>
        </div>
      ) : null}

      {/* Lazy-loaded Global Modals (only loaded on demand when opened) */}
      <Suspense fallback={null}>
        {isPasteModalOpen ? <PasteDataModal /> : null}
        {isExportModalOpen ? <ExportModal /> : null}
        {isProjectsModalOpen ? <ProjectsModal /> : null}
        {isShareModalOpen ? <ShareModal /> : null}
      </Suspense>

      {/* Lightweight Visual Toast Notification (outside #imd-export-root) */}
      <ToastNotification />

      {/* Always-mounted live region outside toolbars for screen-reader action feedback */}
      <p role="status" aria-live="polite" className="sr-only">
        {statusMessage}
      </p>
    </div>
  );
}
export default App;
