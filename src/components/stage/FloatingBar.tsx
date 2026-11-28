import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FolderOpen,
  Highlighter,
  Loader2,
  Maximize2,
  Minimize2,
  Moon,
  Redo2,
  Share2,
  Sun,
  Undo2,
} from 'lucide-react';
import type { AspectRatio } from '@/types/project';
import { useProjectStore, useTemporalProjectStore } from '@/store/useProjectStore';
import { useUiStore } from '@/store/useUiStore';
import { copyChartImageToClipboard } from '@/export/exportPng';

const ASPECT_RATIOS: AspectRatio[] = ['16:9', '4:3', '1:1'];

export function FloatingBar() {
  const toolbarRef = useRef<HTMLDivElement | null>(null);
  const [copyState, setCopyState] = useState<'idle' | 'copying' | 'copied'>('idle');

  const projectName = useProjectStore((s) => s.project.meta.name);
  const aspectRatio = useProjectStore((s) => s.project.canvas.aspectRatio);
  const canvasBg = useProjectStore((s) => s.project.canvas.background);
  const hasChart = useProjectStore(
    (s) => s.hasStarted || s.project.dataset.rows.length > 0,
  );
  const setAspectRatio = useProjectStore((s) => s.setAspectRatio);
  const setCanvasBackground = useProjectStore((s) => s.setCanvasBackground);

  const pastCount = useTemporalProjectStore((s) => s.pastStates.length);
  const futureCount = useTemporalProjectStore((s) => s.futureStates.length);
  const undo = useTemporalProjectStore((s) => s.undo);
  const redo = useTemporalProjectStore((s) => s.redo);

  const resolvedAppTheme = useUiStore((s) => s.resolvedAppTheme);
  const isFullscreenPreview = useUiStore((s) => s.isFullscreenPreview);
  const isAnnotationMode = useUiStore((s) => s.isAnnotationMode);
  const toggleAppTheme = useUiStore((s) => s.toggleAppTheme);
  const toggleFullscreenPreview = useUiStore((s) => s.toggleFullscreenPreview);
  const toggleAnnotationMode = useUiStore((s) => s.toggleAnnotationMode);
  const setExportModalOpen = useUiStore((s) => s.setExportModalOpen);
  const setProjectsModalOpen = useUiStore((s) => s.setProjectsModalOpen);
  const setShareModalOpen = useUiStore((s) => s.setShareModalOpen);
  const announceStatus = useUiStore((s) => s.announceStatus);

  const canUndo = pastCount > 0;
  const canRedo = futureCount > 0;

  // Roving tabindex keyboard fallback when native `focusgroup` is unsupported
  useEffect(() => {
    const bar = toolbarRef.current;
    if (!bar || 'focusGroup' in HTMLElement.prototype) {
      return;
    }

    const getButtons = () =>
      Array.from(bar.querySelectorAll<HTMLButtonElement>('button'));

    const initButtons = getButtons();
    initButtons.forEach((btn, idx) => {
      btn.tabIndex = idx === 0 ? 0 : -1;
    });

    const onFocusIn = (event: FocusEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLButtonElement)) return;
      const buttons = getButtons();
      if (!buttons.includes(target)) return;
      buttons.forEach((btn) => {
        btn.tabIndex = btn === target ? 0 : -1;
      });
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const buttons = getButtons();
      const active = document.activeElement;
      const currentIdx = buttons.findIndex((b) => b === active);
      if (currentIdx === -1) return;

      const rtl = getComputedStyle(bar).direction === 'rtl';
      let nextIdx: number | null = null;

      if (event.key === 'ArrowRight') {
        nextIdx = (currentIdx + (rtl ? -1 : 1) + buttons.length) % buttons.length;
      } else if (event.key === 'ArrowLeft') {
        nextIdx = (currentIdx + (rtl ? 1 : -1) + buttons.length) % buttons.length;
      } else if (event.key === 'Home') {
        nextIdx = 0;
      } else if (event.key === 'End') {
        nextIdx = buttons.length - 1;
      }

      if (nextIdx !== null) {
        event.preventDefault();
        buttons[nextIdx]?.focus();
      }
    };

    bar.addEventListener('focusin', onFocusIn);
    bar.addEventListener('keydown', onKeyDown);
    return () => {
      bar.removeEventListener('focusin', onFocusIn);
      bar.removeEventListener('keydown', onKeyDown);
    };
  }, [hasChart]);

  const handleUndo = () => {
    if (!canUndo) return;
    undo();
    announceStatus('Perubahan diurungkan');
  };

  const handleRedo = () => {
    if (!canRedo) return;
    redo();
    announceStatus('Perubahan diulangi');
  };

  const handleCycleQuickCanvasBg = () => {
    if (canvasBg.type === 'transparent') {
      setCanvasBackground({ type: 'solid', color: '#FFFFFF' });
      announceStatus('Latar kanvas diatur ke Putih');
    } else if (canvasBg.color.toUpperCase() === '#FFFFFF') {
      setCanvasBackground({ type: 'solid', color: '#0F172A' });
      announceStatus('Latar kanvas diatur ke Slide Gelap');
    } else {
      setCanvasBackground({ type: 'transparent', color: '#FFFFFF' });
      announceStatus('Latar kanvas diatur ke Transparan');
    }
  };

  const handleQuickCopyImage = async () => {
    if (!hasChart || copyState === 'copying') return;
    const svgEl = document.getElementById('imd-export-root');
    if (!(svgEl instanceof SVGSVGElement)) return;

    setCopyState('copying');
    try {
      await copyChartImageToClipboard(svgEl, 'match-canvas');
      setCopyState('copied');
      announceStatus('Gambar grafik disalin ke clipboard');
      window.setTimeout(() => setCopyState('idle'), 2000);
    } catch (error) {
      setCopyState('idle');
      announceStatus(
        error instanceof Error ? error.message : 'Gagal menyalin gambar ke clipboard',
      );
    }
  };

  const canvasBgLabel =
    canvasBg.type === 'transparent'
      ? 'Transparan'
      : canvasBg.color.toUpperCase() === '#FFFFFF'
        ? 'Putih'
        : canvasBg.color;

  return (
    <div className="pointer-events-none flex w-full shrink-0 flex-wrap items-center justify-between gap-2 px-3 pt-2 sm:px-4">
      {/* Compact Brand + Developer Credit ("by Nafis") + Project Identifier */}
      <div className="pointer-events-auto flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)]/95 px-2.5 py-1 shadow-xs backdrop-blur-xs">
        <span
          className="inline-block h-2 w-2 shrink-0 rounded-full bg-[var(--imd-accent)]"
          aria-hidden="true"
        />
        <span className="text-xs font-bold tracking-tight text-[var(--imd-text-primary)]">
          Draw Your Data
        </span>
        <span className="text-[11px] text-[var(--imd-text-muted)]">
          by{' '}
          <a
            href="https://im-nafis.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[var(--imd-accent)] underline-offset-2 hover:underline"
          >
            Nafis
          </a>
        </span>
        <span className="hidden text-xs text-[var(--imd-text-muted)] 2xl:inline">/</span>
        <span className="hidden max-w-[140px] truncate text-xs font-medium text-[var(--imd-text-secondary)] 2xl:inline">
          {projectName}
        </span>
      </div>

      {/* Main Floating Action Bar — 100% live, functional controls */}
      <div
        ref={toolbarRef}
        role="toolbar"
        {...({ focusgroup: 'toolbar wrap' } as Record<string, string>)}
        aria-label="Aksi kanvas dan ruang kerja"
        aria-controls="imd-stage-canvas-frame"
        className="pointer-events-auto flex max-w-full flex-wrap items-center gap-0.5 rounded-lg border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)]/95 px-1.5 py-0.5 shadow-xs backdrop-blur-xs"
      >
        {/* History group */}
        <div role="group" aria-label="Riwayat perubahan" className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={handleUndo}
            aria-disabled={!canUndo ? 'true' : undefined}
            aria-label="Urungkan (Ctrl+Z)"
            title={canUndo ? 'Urungkan (Ctrl+Z)' : 'Belum ada riwayat untuk diurungkan'}
            className="imd-toolbar-btn inline-flex items-center justify-center rounded-md px-1.5"
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            aria-disabled={!canRedo ? 'true' : undefined}
            aria-label="Ulangi (Ctrl+Y)"
            title={canRedo ? 'Ulangi (Ctrl+Y)' : 'Belum ada riwayat untuk diulangi'}
            className="imd-toolbar-btn inline-flex items-center justify-center rounded-md px-1.5"
          >
            <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <span role="separator" aria-orientation="vertical" className="imd-toolbar-separator" />

        {/* Aspect Ratio group */}
        <div role="group" aria-label="Rasio aspek kanvas" className="flex items-center gap-0.5">
          {ASPECT_RATIOS.map((ratio) => {
            const active = aspectRatio === ratio;
            return (
              <button
                key={ratio}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setAspectRatio(ratio);
                  announceStatus(`Rasio kanvas diubah ke ${ratio}`);
                }}
                title={`Rasio ${ratio}`}
                className="imd-toolbar-btn inline-flex items-center justify-center rounded-md px-1.5 text-xs font-semibold"
              >
                {ratio}
              </button>
            );
          })}
        </div>

        <span role="separator" aria-orientation="vertical" className="imd-toolbar-separator" />

        {/* Decoupled Themes group: Canvas Background vs App UI Theme */}
        <div role="group" aria-label="Tema kanvas dan aplikasi" className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={handleCycleQuickCanvasBg}
            title="Ganti latar kanvas (Putih / Gelap / Transparan)"
            aria-label={`Latar kanvas: ${canvasBgLabel}. Klik untuk ganti`}
            className="imd-toolbar-btn inline-flex items-center gap-1.5 rounded-md px-1.5 text-xs font-medium"
          >
            <span
              className={`h-3 w-3 rounded-xs border border-[var(--imd-border)] ${
                canvasBg.type === 'transparent' ? 'imd-canvas-checkerboard' : ''
              }`}
              style={
                canvasBg.type === 'solid'
                  ? { backgroundColor: canvasBg.color }
                  : undefined
              }
              aria-hidden="true"
            />
            <span className="hidden xl:inline">{canvasBgLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              toggleAppTheme();
              announceStatus(
                resolvedAppTheme === 'dark'
                  ? 'Tema aplikasi beralih ke mode terang'
                  : 'Tema aplikasi beralih ke mode gelap',
              );
            }}
            aria-pressed={resolvedAppTheme === 'dark'}
            aria-label="Mode gelap antarmuka aplikasi"
            title="Ganti tema antarmuka aplikasi (tidak memengaruhi warna kanvas)"
            className="imd-toolbar-btn inline-flex items-center justify-center rounded-md px-1.5"
          >
            {resolvedAppTheme === 'dark' ? (
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        <span role="separator" aria-orientation="vertical" className="imd-toolbar-separator" />

        {/* Annotations, Focus, Projects, Share & Export */}
        <div role="group" aria-label="Anotasi, proyek, dan ekspor" className="flex items-center gap-0.5">
          {hasChart ? (
            <button
              type="button"
              aria-pressed={isAnnotationMode}
              onClick={() => {
                toggleAnnotationMode();
                announceStatus(
                  isAnnotationMode ? 'Mode anotasi ditutup' : 'Mode anotasi kanvas aktif',
                );
              }}
              aria-label="Anotasi kanvas (panah, sorotan, teks)"
              title="Tambahkan panah callout, kotak sorotan, atau teks bebas di kanvas"
              className="imd-toolbar-btn inline-flex items-center gap-1 rounded-md px-2 text-xs font-medium"
            >
              <Highlighter className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden lg:inline">Anotasi</span>
            </button>
          ) : null}

          <button
            type="button"
            aria-pressed={isFullscreenPreview}
            onClick={() => {
              toggleFullscreenPreview();
              announceStatus(
                isFullscreenPreview
                  ? 'Keluar dari pratinjau fokus'
                  : 'Masuk ke pratinjau fokus',
              );
            }}
            aria-label="Pratinjau fokus layar penuh"
            title="Pratinjau fokus (Esc untuk keluar)"
            className="imd-toolbar-btn inline-flex items-center justify-center rounded-md px-1.5"
          >
            {isFullscreenPreview ? (
              <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setProjectsModalOpen(true)}
            aria-label="Manajer proyek lokal & template"
            title="Proyek tersimpan lokal (.imd & template tema)"
            className="imd-toolbar-btn inline-flex items-center justify-center rounded-md px-1.5"
          >
            <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          {hasChart ? (
            <>
              <button
                type="button"
                onClick={() => setShareModalOpen(true)}
                aria-label="Bagikan tautan proyek"
                title="Bagikan via tautan URL terkompresi (#data=...)"
                className="imd-toolbar-btn inline-flex items-center justify-center rounded-md px-1.5"
              >
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleQuickCopyImage}
                aria-label="Salin gambar grafik (1-Klik)"
                title="Salin gambar 2x PNG ke clipboard"
                className="imd-toolbar-btn inline-flex items-center justify-center rounded-md px-1.5"
              >
                {copyState === 'copying' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : copyState === 'copied' ? (
                  <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setExportModalOpen(true)}
                aria-label="Ekspor grafik (Ctrl+E)"
                title="Ekspor PNG 2x/3x, Vector SVG, atau Vector PDF (Ctrl+E)"
                className="imd-toolbar-btn ml-0.5 inline-flex items-center gap-1.5 rounded-md bg-[var(--imd-accent)] px-2.5 text-xs font-semibold text-[var(--imd-accent-text)] hover:bg-[var(--imd-accent-hover)]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ekspor</span>
              </button>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
