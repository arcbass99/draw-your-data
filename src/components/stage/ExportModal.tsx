import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  FileImage,
  FileText,
  Loader2,
} from 'lucide-react';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { useProjectStore } from '@/store/useProjectStore';
import { useUiStore } from '@/store/useUiStore';
import type { ExportBackgroundMode } from '@/export/fontEmbedder';
import { exportSvgFile } from '@/export/exportSvg';
import {
  copyChartImageToClipboard,
  exportPngFile,
  type PngScaleFactor,
} from '@/export/exportPng';
import { exportPdfFile } from '@/export/exportPdf';
import { useT } from '@/i18n/translations';

type ExportFormat = 'png' | 'svg' | 'pdf';

const FORMAT_OPTIONS: {
  id: ExportFormat;
  label: string;
  taglineId: string;
  taglineEn: string;
  icon: typeof FileImage;
}[] = [
  { id: 'png', label: 'PNG HD', taglineId: '2x / 3x (~300 DPI)', taglineEn: '2x / 3x (~300 DPI)', icon: FileImage },
  { id: 'svg', label: 'Vector SVG', taglineId: 'Editable tanpa pecah', taglineEn: 'Lossless editable vector', icon: FileCode2 },
  { id: 'pdf', label: 'Vector PDF', taglineId: 'Siap cetak jurnal/skripsi', taglineEn: 'Print-ready journal/thesis', icon: FileText },
];

export function ExportModal() {
  const { t, locale } = useT();
  const open = useUiStore((s) => s.isExportModalOpen);
  const setExportModalOpen = useUiStore((s) => s.setExportModalOpen);
  const announceStatus = useUiStore((s) => s.announceStatus);

  const projectName = useProjectStore((s) => s.project.meta.name);
  const canvasWidth = useProjectStore((s) => s.project.canvas.width);
  const canvasHeight = useProjectStore((s) => s.project.canvas.height);

  const [format, setFormat] = useState<ExportFormat>('png');
  const [pngScale, setPngScale] = useState<PngScaleFactor>(2);
  const [backgroundMode, setBackgroundMode] =
    useState<ExportBackgroundMode>('match-canvas');
  const [busyAction, setBusyAction] = useState<'download' | 'copy' | null>(null);
  const [copiedOk, setCopiedOk] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  const getExportSvg = (): SVGSVGElement | null => {
    const el = document.getElementById('imd-export-root');
    return el instanceof SVGSVGElement ? el : null;
  };

  const handleClose = () => {
    setFeedbackError(null);
    setCopiedOk(false);
    setExportModalOpen(false);
  };

  const handleCopyImage = async () => {
    const svgEl = getExportSvg();
    if (!svgEl) {
      setFeedbackError('Kanvas grafik belum siap diekspor. Muat data terlebih dahulu.');
      return;
    }
    setFeedbackError(null);
    setBusyAction('copy');
    try {
      await copyChartImageToClipboard(svgEl, backgroundMode);
      setCopiedOk(true);
      announceStatus('Gambar grafik 2x PNG berhasil disalin ke clipboard');
      window.setTimeout(() => setCopiedOk(false), 2200);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Gagal menyalin gambar ke clipboard.';
      setFeedbackError(msg);
      announceStatus(msg);
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownload = async () => {
    const svgEl = getExportSvg();
    if (!svgEl) {
      setFeedbackError('Kanvas grafik belum siap diekspor. Muat data terlebih dahulu.');
      return;
    }

    setFeedbackError(null);
    setBusyAction('download');
    try {
      let filename: string;
      if (format === 'png') {
        filename = await exportPngFile(svgEl, {
          projectName,
          scale: pngScale,
          backgroundMode,
        });
      } else if (format === 'svg') {
        filename = await exportSvgFile(svgEl, {
          projectName,
          backgroundMode,
        });
      } else {
        filename = await exportPdfFile(svgEl, {
          projectName,
          backgroundMode: backgroundMode === 'transparent' ? 'white' : backgroundMode,
        });
      }
      announceStatus(`Berhasil mengekspor ${filename}`);
      setExportModalOpen(false);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Gagal mengekspor grafik.';
      setFeedbackError(msg);
      announceStatus(msg);
    } finally {
      setBusyAction(null);
    }
  };

  const backgroundOptions: { id: ExportBackgroundMode; label: string }[] = [
    { id: 'match-canvas', label: t.bgMatchCanvas },
    { id: 'white', label: t.bgWhite },
    { id: 'transparent', label: t.bgTransparent },
  ];

  const outputSpecText =
    format === 'png'
      ? `${canvasWidth * pngScale} × ${canvasHeight * pngScale} px (PNG ${pngScale}x)`
      : format === 'svg'
        ? locale === 'en'
          ? `${canvasWidth} × ${canvasHeight} viewBox (Vector SVG + embedded Inter font)`
          : `${canvasWidth} × ${canvasHeight} viewBox (Vektor SVG + Font Inter tertanam)`
        : `${canvasWidth} × ${canvasHeight} pt (${locale === 'en' ? 'Vector PDF' : 'Vektor PDF'})`;

  return (
    <ModalDialog
      open={open}
      onClose={handleClose}
      title={t.exportModalTitle}
      description={t.exportModalDesc}
    >
      <div className="flex flex-col gap-4">
        {/* 1-Click Copy Image Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--imd-border-subtle)] bg-[var(--imd-bg-surface)] px-3 py-2.5">
          <div>
            <p className="text-xs font-semibold text-[var(--imd-text-primary)]">
              {t.quickCopyHeading}
            </p>
            <p className="text-[11px] text-[var(--imd-text-muted)]">{t.quickCopySub}</p>
          </div>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={handleCopyImage}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)] disabled:opacity-50"
          >
            {busyAction === 'copy' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : copiedOk ? (
              <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{copiedOk ? t.copiedText : t.copyImg1Click}</span>
          </button>
        </div>

        {/* Format Picker */}
        <div>
          <p className="mb-1.5 text-xs font-semibold text-[var(--imd-text-primary)]">
            {t.fileFormatHeading}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {FORMAT_OPTIONS.map(({ id, label, taglineId, taglineEn, icon: Icon }) => {
              const selected = format === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setFormat(id);
                    if (id === 'pdf' && backgroundMode === 'transparent') {
                      setBackgroundMode('white');
                    }
                    setFeedbackError(null);
                  }}
                  className={`flex flex-col items-start gap-1 rounded-lg border p-2.5 text-left ${
                    selected
                      ? 'border-[var(--imd-accent)] bg-[var(--imd-bg-active)] text-[var(--imd-accent)]'
                      : 'border-[var(--imd-border)] bg-[var(--imd-bg-surface)] text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span className="text-xs font-semibold">{label}</span>
                  <span className="text-[10px] text-[var(--imd-text-muted)]">
                    {locale === 'en' ? taglineEn : taglineId}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* PNG Resolution Scale */}
        {format === 'png' ? (
          <div>
            <p className="mb-1.5 text-xs font-semibold text-[var(--imd-text-primary)]">
              {t.pngScaleHeading}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {([2, 3] as PngScaleFactor[]).map((scale) => {
                const selected = pngScale === scale;
                return (
                  <button
                    key={scale}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setPngScale(scale)}
                    className={`rounded-lg border px-3 py-2 text-left text-xs ${
                      selected
                        ? 'border-[var(--imd-accent)] bg-[var(--imd-bg-active)] font-semibold text-[var(--imd-accent)]'
                        : 'border-[var(--imd-border)] bg-[var(--imd-bg-surface)] text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]'
                    }`}
                  >
                    <div>
                      {scale === 2
                        ? locale === 'en'
                          ? '2x · Presentation HD'
                          : '2x · Presentasi HD'
                        : locale === 'en'
                          ? '3x · Print ~300 DPI'
                          : '3x · Cetak ~300 DPI'}
                    </div>
                    <div className="mt-0.5 text-[10px] text-[var(--imd-text-muted)]">
                      {canvasWidth * scale} × {canvasHeight * scale} px
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Background Selection */}
        <div>
          <p className="mb-1.5 text-xs font-semibold text-[var(--imd-text-primary)]">
            {t.outputBgHeading}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {backgroundOptions.map(({ id, label }) => {
              const selected = backgroundMode === id;
              const disabledForPdf = format === 'pdf' && id === 'transparent';
              return (
                <button
                  key={id}
                  type="button"
                  disabled={disabledForPdf}
                  aria-pressed={disabledForPdf ? undefined : selected}
                  onClick={() => setBackgroundMode(id)}
                  className={`rounded-md border px-2.5 py-1.5 text-xs font-medium ${
                    disabledForPdf
                      ? 'cursor-not-allowed border-[var(--imd-border-subtle)] bg-[var(--imd-bg-surface)]/50 text-[var(--imd-text-muted)] opacity-50'
                      : selected
                        ? 'border-[var(--imd-accent)] bg-[var(--imd-bg-active)] text-[var(--imd-accent)]'
                        : 'border-[var(--imd-border)] bg-[var(--imd-bg-surface)] text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Output Summary & Errors */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-[var(--imd-bg-surface)] px-3 py-2 text-[11px] text-[var(--imd-text-secondary)]">
          <span>Output:</span>
          <span className="font-mono font-medium text-[var(--imd-text-primary)]">
            {outputSpecText}
          </span>
        </div>

        {feedbackError ? (
          <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
            {feedbackError}
          </p>
        ) : null}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg border border-[var(--imd-border)] bg-[var(--imd-bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]"
          >
            {t.closeBtn}
          </button>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--imd-accent)] px-4 py-1.5 text-xs font-semibold text-[var(--imd-accent-text)] hover:bg-[var(--imd-accent-hover)] disabled:opacity-50"
          >
            {busyAction === 'download' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {busyAction === 'download'
                ? t.preparingText
                : `${t.downloadPrefix} ${format.toUpperCase()}`}
            </span>
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
