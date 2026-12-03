import { useEffect, useRef, useState, type MouseEvent } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  FolderOpen,
  Highlighter,
  Info,
  Loader2,
  Maximize2,
  Minimize2,
  Moon,
  Redo2,
  Share2,
  Sun,
  Undo2,
  User,
} from 'lucide-react';
import {
  ASPECT_RATIO_DIMENSIONS,
  CANVAS_SIZE_PRESETS,
  type AspectRatio,
} from '@/types/project';
import { navigateTo, type AppRoute } from '@/app/router';
import { useProjectStore, useTemporalProjectStore } from '@/store/useProjectStore';
import { useUiStore } from '@/store/useUiStore';
import { useT } from '@/i18n/translations';
import { copyChartImageToClipboard } from '@/export/exportPng';

const QUICK_ASPECT_RATIOS: AspectRatio[] = ['16:9', '4:3', '1:1'];
const EXTRA_CANVAS_PRESETS = CANVAS_SIZE_PRESETS.filter((p) => p.group !== 'standard');

export function FloatingBar() {
  const { t, locale } = useT();
  const toolbarRef = useRef<HTMLDivElement | null>(null);
  const brandMenuRef = useRef<HTMLDivElement | null>(null);
  const sizeMenuRef = useRef<HTMLDivElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const [copyState, setCopyState] = useState<'idle' | 'copying' | 'copied'>('idle');
  const [isBrandMenuOpen, setBrandMenuOpen] = useState(false);
  const [isSizeMenuOpen, setSizeMenuOpen] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');

  const projectName = useProjectStore((s) => s.project.meta.name);
  const setProjectName = useProjectStore((s) => s.setProjectName);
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
  const toggleLocale = useUiStore((s) => s.toggleLocale);
  const toggleFullscreenPreview = useUiStore((s) => s.toggleFullscreenPreview);
  const toggleAnnotationMode = useUiStore((s) => s.toggleAnnotationMode);
  const setExportModalOpen = useUiStore((s) => s.setExportModalOpen);
  const setProjectsModalOpen = useUiStore((s) => s.setProjectsModalOpen);
  const setShareModalOpen = useUiStore((s) => s.setShareModalOpen);
  const announceStatus = useUiStore((s) => s.announceStatus);
  const openSupportPrompt = useUiStore((s) => s.openSupportPrompt);

  useEffect(() => {
    if (!isBrandMenuOpen && !isSizeMenuOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (isBrandMenuOpen && brandMenuRef.current && !brandMenuRef.current.contains(target)) {
        setBrandMenuOpen(false);
      }
      if (isSizeMenuOpen && sizeMenuRef.current && !sizeMenuRef.current.contains(target)) {
        setSizeMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setBrandMenuOpen(false);
        setSizeMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isBrandMenuOpen, isSizeMenuOpen]);

  useEffect(() => {
    if (isEditingName) {
      nameInputRef.current?.focus();
      nameInputRef.current?.select();
    }
  }, [isEditingName]);

  const startEditingProjectName = () => {
    setNameDraft(projectName);
    setIsEditingName(true);
  };

  const commitProjectName = () => {
    const cleaned = nameDraft.trim() || 'Proyek Tanpa Judul';
    setIsEditingName(false);
    if (cleaned !== projectName) {
      setProjectName(cleaned);
      announceStatus(`Nama proyek diubah menjadi "${cleaned}"`);
    }
  };

  const handleNavigateAbout = (event: MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }
    event.preventDefault();
    setBrandMenuOpen(false);
    navigateTo(route);
  };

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
      announceStatus(t.copySuccessHeadline);
      openSupportPrompt(t.copySuccessHeadline);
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
      ? t.canvasBgTransparent
      : canvasBg.color.toUpperCase() === '#FFFFFF'
        ? t.canvasBgWhite
        : canvasBg.color;

  const activeExtraPreset = EXTRA_CANVAS_PRESETS.find((p) => p.id === aspectRatio) ?? null;

  return (
    <div className="pointer-events-none relative z-30 flex w-full shrink-0 flex-wrap items-center justify-between gap-2 px-3 pt-2 sm:px-4">
      {/* Compact Brand (toggles 2 small equal pill-cards underneath) + Developer Credit ("by Nafis") */}
      <div ref={brandMenuRef} className="pointer-events-auto relative shrink-0">
        <div className="imd-studio-pill flex items-center gap-1.5 rounded-xl border border-[var(--imd-border)]/80 bg-[var(--imd-bg-elevated)]/90 px-2.5 py-1 backdrop-blur-md">
          <button
            type="button"
            onClick={() => setBrandMenuOpen((prev) => !prev)}
            aria-expanded={isBrandMenuOpen}
            aria-haspopup="menu"
            title={t.brandMenuTitle}
            aria-label={t.brandMenuAria}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-1 py-0.5 text-xs font-bold tracking-tight text-[var(--imd-text-primary)] transition-colors hover:bg-[var(--imd-bg-hover)] hover:text-[var(--imd-accent)]"
          >
            <span
              className="inline-block h-2 w-2 shrink-0 rounded-full bg-[var(--imd-accent)]"
              aria-hidden="true"
            />
            <span>Draw Your Data</span>
          </button>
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
          <span className="hidden text-xs text-[var(--imd-text-muted)] lg:inline">/</span>
          {isEditingName ? (
            <input
              ref={nameInputRef}
              type="text"
              aria-label="Edit nama proyek"
              value={nameDraft}
              onChange={(event) => setNameDraft(event.target.value)}
              onBlur={commitProjectName}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  commitProjectName();
                } else if (event.key === 'Escape') {
                  event.preventDefault();
                  setIsEditingName(false);
                }
              }}
              className="hidden w-36 rounded border border-[var(--imd-accent)] bg-[var(--imd-bg-surface)] px-1.5 py-0.5 text-xs font-medium text-[var(--imd-text-primary)] lg:inline-block"
            />
          ) : (
            <button
              type="button"
              onClick={startEditingProjectName}
              title="Klik untuk mengganti nama proyek"
              aria-label={`Nama proyek: ${projectName}. Klik untuk mengubah`}
              className="hidden max-w-[140px] cursor-pointer truncate rounded px-1 py-0.5 text-xs font-medium text-[var(--imd-text-secondary)] transition-colors hover:bg-[var(--imd-bg-hover)] hover:text-[var(--imd-text-primary)] lg:inline-block"
            >
              {projectName}
            </button>
          )}
        </div>

        {/* 2 compact equal-sized pill-cards matching the Draw Your Data brand pill */}
        {isBrandMenuOpen ? (
          <div
            role="menu"
            aria-label="Menu informasi Draw Your Data"
            className="absolute top-full left-0 z-40 mt-1.5 flex w-44 flex-col gap-1"
          >
            <a
              role="menuitem"
              href="/about-the-app"
              onClick={(e) => handleNavigateAbout(e, '/about-the-app')}
              className="flex items-center gap-2 rounded-lg border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)]/95 px-2.5 py-1.5 text-xs font-semibold text-[var(--imd-text-primary)] shadow-md backdrop-blur-xs transition-colors hover:border-[var(--imd-accent)] hover:bg-[var(--imd-bg-active)] hover:text-[var(--imd-accent)]"
            >
              <Info className="h-3.5 w-3.5 shrink-0 text-[var(--imd-accent)]" aria-hidden="true" />
              <span>About the App</span>
            </a>

            <a
              role="menuitem"
              href="/about-the-developer"
              onClick={(e) => handleNavigateAbout(e, '/about-the-developer')}
              className="flex items-center gap-2 rounded-lg border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)]/95 px-2.5 py-1.5 text-xs font-semibold text-[var(--imd-text-primary)] shadow-md backdrop-blur-xs transition-colors hover:border-[var(--imd-accent)] hover:bg-[var(--imd-bg-active)] hover:text-[var(--imd-accent)]"
            >
              <User className="h-3.5 w-3.5 shrink-0 text-[var(--imd-accent)]" aria-hidden="true" />
              <span>About the Developer</span>
            </a>
          </div>
        ) : null}
      </div>

      {/* Main Floating Action Bar — 100% live, functional controls */}
      <div
        ref={toolbarRef}
        role="toolbar"
        {...({ focusgroup: 'toolbar wrap' } as Record<string, string>)}
        aria-label="Aksi kanvas dan ruang kerja"
        aria-controls="imd-stage-canvas-frame"
        className="imd-studio-pill pointer-events-auto flex max-w-full flex-wrap items-center gap-0.5 rounded-xl border border-[var(--imd-border)]/80 bg-[var(--imd-bg-elevated)]/90 px-1.5 py-0.5 backdrop-blur-md"
      >
        {/* History group */}
        <div role="group" aria-label="Riwayat perubahan" className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={handleUndo}
              aria-disabled={!canUndo ? 'true' : undefined}
              aria-label={t.undoLabel}
              title={t.undoLabel}
              className="imd-toolbar-btn inline-flex items-center justify-center rounded-md px-1.5"
            >
              <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              aria-disabled={!canRedo ? 'true' : undefined}
              aria-label={t.redoLabel}
              title={t.redoLabel}
              className="imd-toolbar-btn inline-flex items-center justify-center rounded-md px-1.5"
            >
              <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <span role="separator" aria-orientation="vertical" className="imd-toolbar-separator" />

          {/* Aspect Ratio + Publication/Social Presets group */}
          <div role="group" aria-label="Rasio aspek kanvas" className="flex items-center gap-0.5">
            {QUICK_ASPECT_RATIOS.map((ratio) => {
              const active = aspectRatio === ratio;
              return (
                <button
                  key={ratio}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setAspectRatio(ratio);
                    setSizeMenuOpen(false);
                    announceStatus(
                      locale === 'en'
                        ? `Canvas ratio set to ${ratio}`
                        : `Rasio kanvas diubah ke ${ratio}`,
                    );
                  }}
                  title={`Rasio ${ratio}`}
                  className="imd-toolbar-btn inline-flex items-center justify-center rounded-md px-1.5 text-xs font-semibold"
                >
                  {ratio}
                </button>
              );
            })}

            <div ref={sizeMenuRef} className="relative">
              <button
                type="button"
                aria-expanded={isSizeMenuOpen}
                aria-haspopup="menu"
                aria-pressed={Boolean(activeExtraPreset)}
                title={t.moreSizesTitle}
                aria-label={t.moreSizesTitle}
                onClick={() => setSizeMenuOpen((prev) => !prev)}
                className="imd-toolbar-btn inline-flex items-center gap-0.5 rounded-md px-1.5 text-[11px] font-semibold"
              >
                <span>{activeExtraPreset ? activeExtraPreset.shortLabel : t.moreSizesLabel}</span>
                <ChevronDown className="h-3 w-3" aria-hidden="true" />
              </button>

              {isSizeMenuOpen ? (
                <div
                  role="menu"
                  aria-label="Preset ukuran publikasi dan media sosial"
                  className="absolute top-full right-0 z-40 mt-1.5 flex w-56 flex-col gap-1 rounded-lg border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)]/98 p-1.5 shadow-lg backdrop-blur-xs"
                >
                  {EXTRA_CANVAS_PRESETS.map((preset) => {
                    const active = aspectRatio === preset.id;
                    const dims = ASPECT_RATIO_DIMENSIONS[preset.id];
                    const label = locale === 'en' ? preset.labelEn : preset.labelId;
                    return (
                      <button
                        key={preset.id}
                        role="menuitem"
                        type="button"
                        onClick={() => {
                          setAspectRatio(preset.id);
                          setSizeMenuOpen(false);
                          announceStatus(
                            locale === 'en'
                              ? `Canvas preset set to ${label}`
                              : `Ukuran kanvas diubah ke ${label}`,
                          );
                        }}
                        className={`flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors ${
                          active
                            ? 'bg-[var(--imd-bg-active)] font-semibold text-[var(--imd-accent)]'
                            : 'text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]'
                        }`}
                      >
                        <span className="truncate">{label}</span>
                        <span className="shrink-0 font-mono text-[10px] text-[var(--imd-text-muted)]">
                          {dims.width}×{dims.height}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          </div>

          <span role="separator" aria-orientation="vertical" className="imd-toolbar-separator" />

          {/* Decoupled Themes + Language Toggle */}
          <div role="group" aria-label="Tema kanvas, aplikasi, dan bahasa" className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={handleCycleQuickCanvasBg}
              title={t.canvasBgCycleTitle}
              aria-label={`${t.canvasBgCycleTitle}: ${canvasBgLabel}`}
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
                    ? locale === 'en'
                      ? 'App theme switched to light mode'
                      : 'Tema aplikasi beralih ke mode terang'
                    : locale === 'en'
                      ? 'App theme switched to dark mode'
                      : 'Tema aplikasi beralih ke mode gelap',
                );
              }}
              aria-pressed={resolvedAppTheme === 'dark'}
              aria-label={t.uiThemeAria}
              title={t.uiThemeTitle}
              className="imd-toolbar-btn inline-flex items-center justify-center rounded-md px-1.5"
            >
              {resolvedAppTheme === 'dark' ? (
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                const next = locale === 'id' ? 'en' : 'id';
                toggleLocale();
                announceStatus(
                  next === 'en'
                    ? 'Language switched to English'
                    : 'Bahasa diubah ke Indonesia',
                );
              }}
              aria-label={t.languageSwitchAria}
              title={t.languageSwitchTitle}
              className="imd-toolbar-btn inline-flex items-center justify-center rounded-md px-1.5 font-mono text-[11px] font-bold uppercase"
            >
              {locale.toUpperCase()}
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
                    isAnnotationMode
                      ? locale === 'en'
                        ? 'Annotation mode closed'
                        : 'Mode anotasi ditutup'
                      : locale === 'en'
                        ? 'Canvas annotation mode enabled'
                        : 'Mode anotasi kanvas aktif',
                  );
                }}
                aria-label={t.annotateAria}
                title={t.annotateAria}
                className="imd-toolbar-btn inline-flex items-center gap-1 rounded-md px-2 text-xs font-medium"
              >
                <Highlighter className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden lg:inline">{t.annotateBtn}</span>
              </button>
            ) : null}

            <button
              type="button"
              aria-pressed={isFullscreenPreview}
              onClick={() => {
                toggleFullscreenPreview();
                announceStatus(
                  isFullscreenPreview
                    ? locale === 'en'
                      ? 'Exited focus preview'
                      : 'Keluar dari pratinjau fokus'
                    : locale === 'en'
                      ? 'Entered focus preview'
                      : 'Masuk ke pratinjau fokus',
                );
              }}
              aria-label={t.fullscreenAria}
              title={t.fullscreenAria}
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
              aria-label={t.projectsAria}
              title={t.projectsAria}
              className="imd-toolbar-btn inline-flex items-center justify-center rounded-md px-1.5"
            >
              <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            {hasChart ? (
              <>
                <button
                  type="button"
                  onClick={() => setShareModalOpen(true)}
                  aria-label={t.shareAria}
                  title={t.shareAria}
                  className="imd-toolbar-btn inline-flex items-center justify-center rounded-md px-1.5"
                >
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={handleQuickCopyImage}
                  aria-label={t.copyImgAria}
                  title={t.copyImgAria}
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
                  aria-label={t.exportAria}
                  title={t.exportAria}
                  className="imd-toolbar-btn ml-0.5 inline-flex items-center gap-1.5 rounded-md bg-[var(--imd-accent)] px-2.5 text-xs font-semibold text-[var(--imd-accent-text)] hover:bg-[var(--imd-accent-hover)]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.exportBtn}</span>
                </button>
              </>
            ) : null}
          </div>
      </div>
    </div>
  );
}
