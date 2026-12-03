import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { isDarkHexColor, type ProjectSchema } from '@/types/project';
import type { StudioTemplateId } from '@/presets/templates';
import { useProjectStore } from '@/store/useProjectStore';
import { useUiStore } from '@/store/useUiStore';
import { ChartRoot } from '@/engine/ChartRoot';
import { EmptyState } from '@/components/stage/EmptyState';
import { FloatingBar } from '@/components/stage/FloatingBar';
import { AnnotationToolbar } from '@/components/stage/AnnotationToolbar';

interface BoxSize {
  width: number;
  height: number;
}

interface HoverTooltipState {
  text: string;
  x: number;
  y: number;
}

export function StageCanvas() {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [viewportSize, setViewportSize] = useState<BoxSize>({ width: 0, height: 0 });
  const [tooltip, setTooltip] = useState<HoverTooltipState | null>(null);

  const project = useProjectStore((s) => s.project);
  const hasStarted = useProjectStore((s) => s.hasStarted);
  const loadSampleData = useProjectStore((s) => s.loadSampleData);
  const loadTemplatePreset = useProjectStore((s) => s.loadTemplatePreset);
  const startFromScratch = useProjectStore((s) => s.startFromScratch);
  const loadProject = useProjectStore((s) => s.loadProject);

  const activeChartId = useUiStore((s) => s.activeChartId);
  const setActiveChartId = useUiStore((s) => s.setActiveChartId);
  const setActiveTab = useUiStore((s) => s.setActiveTab);
  const setPasteModalOpen = useUiStore((s) => s.setPasteModalOpen);
  const announceStatus = useUiStore((s) => s.announceStatus);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el || typeof ResizeObserver === 'undefined') {
      return;
    }

    const update = () => {
      const rect = el.getBoundingClientRect();
      setViewportSize({ width: rect.width, height: rect.height });
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const { canvas, dataset } = project;
  const targetRatio = canvas.width / canvas.height;
  const padX = 16;
  const padY = 8;
  const availW = Math.max(240, viewportSize.width - padX * 2);
  const availH = Math.max(140, viewportSize.height - padY * 2);

  let frameWidth = availW;
  let frameHeight = frameWidth / targetRatio;
  if (frameHeight > availH) {
    frameHeight = availH;
    frameWidth = frameHeight * targetRatio;
  }

  const showEmptyState = !hasStarted && dataset.rows.length === 0;
  const isSolidCanvas = canvas.background.type === 'solid';
  const canvasScheme = isSolidCanvas
    ? isDarkHexColor(canvas.background.color)
      ? 'dark'
      : 'light'
    : undefined;

  const handleLoadSample = () => {
    loadSampleData();
    setActiveChartId('chart_1');
    announceStatus('Data contoh ilmiah berhasil dimuat');
  };

  const handleLoadTemplate = (templateId: StudioTemplateId) => {
    loadTemplatePreset(templateId);
    setActiveChartId('chart_1');
    announceStatus('Template studio berhasil dimuat');
  };

  const handleOpenPaste = () => {
    setPasteModalOpen(true);
  };

  const handleStartFromScratch = () => {
    startFromScratch();
    setActiveChartId('chart_1');
    setActiveTab('data');
    announceStatus('Tabel kosong siap diisi pada tab Data');
  };

  const handleResumeProject = (saved: ProjectSchema) => {
    loadProject(saved);
    setActiveChartId(saved.charts[0]?.id ?? 'chart_1');
    announceStatus(`Melanjutkan proyek "${saved.meta.name}"`);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const target = event.target instanceof Element ? event.target : null;
    const hit = target?.closest<Element>('[data-tooltip]');
    if (!hit) {
      if (tooltip) setTooltip(null);
      return;
    }
    const text = hit.getAttribute('data-tooltip');
    const container = viewportRef.current;
    if (!text || !container) {
      if (tooltip) setTooltip(null);
      return;
    }
    const rect = container.getBoundingClientRect();
    setTooltip({
      text,
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    });
  };

  return (
    <section
      aria-label="The Stage: Kanvas Pratinjau Grafik"
      className="imd-stage-grid relative flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <FloatingBar />

      {/* Centered floating canvas area */}
      <div
        ref={viewportRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setTooltip(null)}
        className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-3 py-1.5"
      >
        <div
          id="imd-stage-canvas-frame"
          data-canvas-scheme={canvasScheme}
          style={{
            width: viewportSize.width > 0 ? `${Math.floor(frameWidth)}px` : '100%',
            height: viewportSize.height > 0 ? `${Math.floor(frameHeight)}px` : 'auto',
            aspectRatio: `${canvas.width} / ${canvas.height}`,
            backgroundColor: isSolidCanvas ? canvas.background.color : undefined,
          }}
          className={`imd-canvas-surface imd-canvas-elevated relative overflow-hidden rounded-2xl border border-[var(--imd-border)]/70 ${
            !isSolidCanvas ? 'imd-canvas-checkerboard' : ''
          }`}
        >
          {showEmptyState ? (
            <EmptyState
              canvasBackground={canvas.background}
              onLoadSample={handleLoadSample}
              onLoadTemplate={handleLoadTemplate}
              onOpenPaste={handleOpenPaste}
              onStartFromScratch={handleStartFromScratch}
              onResumeProject={handleResumeProject}
            />
          ) : (
            <ChartRoot
              project={project}
              activeChartId={activeChartId}
              onSelectChart={setActiveChartId}
            />
          )}
        </div>

        {/* Editor-only Hover Tooltip (outside #imd-export-root — never exported) */}
        {tooltip ? (
          <div
            role="tooltip"
            style={{
              left: `${Math.min(Math.max(12, tooltip.x + 12), Math.max(12, viewportSize.width - 220))}px`,
              top: `${Math.max(8, tooltip.y - 36)}px`,
            }}
            className="pointer-events-none absolute z-30 max-w-[260px] truncate rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)]/95 px-2.5 py-1 text-[11px] font-medium text-[var(--imd-text-primary)] shadow-md backdrop-blur-xs"
          >
            {tooltip.text}
          </div>
        ) : null}

        {!showEmptyState ? <AnnotationToolbar /> : null}
      </div>
    </section>
  );
}
