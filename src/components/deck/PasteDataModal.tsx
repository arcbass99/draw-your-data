import { useState } from 'react';
import { Calendar, ClipboardPaste, Sparkles, Wand2 } from 'lucide-react';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { parseTabularString } from '@/engine/stats/sanitizer';
import { useProjectStore } from '@/store/useProjectStore';
import { useUiStore } from '@/store/useUiStore';
import { useT } from '@/i18n/translations';

const EXAMPLE_TSV = `Bulan\tPenjualan\tTarget
Jan\t34.5\t30
Feb\t41.2\t38
Mar\t53.0\t48
Apr\t62.8\t55`;

const EXAMPLE_DIRTY = `Sampel;Konsentrasi;Efisiensi;Biaya
A1;25,5 mg;82%;Rp 10.000
A2;30,2 mg;88%;Rp 12.500
; ; ;
A3;42,0 mg;94%;Rp 15.000`;

const EXAMPLE_TIMESERIES = `Tanggal,Sensor A,Sensor B
01/11/2026,21.5,23.0
02/11/2026,22.1,23.4
05/11/2026,,24.8
10/11/2026,24.2,25.5`;

export function PasteDataModal() {
  const { t, locale } = useT();
  const open = useUiStore((s) => s.isPasteModalOpen);
  const setPasteModalOpen = useUiStore((s) => s.setPasteModalOpen);
  const setActiveTab = useUiStore((s) => s.setActiveTab);
  const setActiveChartId = useUiStore((s) => s.setActiveChartId);
  const announceStatus = useUiStore((s) => s.announceStatus);

  const importDataset = useProjectStore((s) => s.importDataset);
  const datasetOptions = useProjectStore((s) => s.project.dataset.options);

  const [rawText, setRawText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleClose = () => {
    setErrorMsg(null);
    setPasteModalOpen(false);
  };

  const handleImport = () => {
    const parsed = parseTabularString(rawText, datasetOptions);
    if (!parsed || parsed.rows.length === 0) {
      setErrorMsg(
        'Tempel minimal satu baris data valid (pisahkan dengan tab, koma, atau titik koma).',
      );
      return;
    }

    importDataset(parsed, 'Dataset Hasil Tempel');
    setActiveChartId('chart_1');
    setActiveTab('data');
    setRawText('');
    setErrorMsg(null);
    setPasteModalOpen(false);
    announceStatus(
      `Berhasil memuat ${parsed.rows.length} baris dan ${parsed.columns.length} kolom melalui Smart Paste`,
    );
  };

  return (
    <ModalDialog
      open={open}
      onClose={handleClose}
      title={t.pasteModalTitle}
      description={t.pasteModalDesc}
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="imd-paste-textarea"
            className="text-xs font-medium text-[var(--imd-text-secondary)]"
          >
            {t.tabularDataLabel}
          </label>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setRawText(EXAMPLE_TSV);
                setErrorMsg(null);
              }}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-surface)] px-2 py-1 text-[11px] font-medium text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]"
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              {locale === 'en' ? 'TSV Sample' : 'Contoh TSV'}
            </button>
            <button
              type="button"
              onClick={() => {
                setRawText(EXAMPLE_DIRTY);
                setErrorMsg(null);
              }}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-surface)] px-2 py-1 text-[11px] font-medium text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]"
            >
              <Wand2 className="h-3 w-3" aria-hidden="true" />
              {locale === 'en' ? 'Units Sample' : 'Contoh Satuan'}
            </button>
            <button
              type="button"
              onClick={() => {
                setRawText(EXAMPLE_TIMESERIES);
                setErrorMsg(null);
              }}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-surface)] px-2 py-1 text-[11px] font-medium text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]"
            >
              <Calendar className="h-3 w-3" aria-hidden="true" />
              {locale === 'en' ? 'Dates Sample' : 'Contoh Tanggal'}
            </button>
          </div>
        </div>

        <textarea
          id="imd-paste-textarea"
          autoFocus
          rows={7}
          value={rawText}
          onChange={(event) => {
            setRawText(event.target.value);
            if (errorMsg) setErrorMsg(null);
          }}
          placeholder={EXAMPLE_TSV}
          className="w-full rounded-lg border border-[var(--imd-border)] bg-[var(--imd-bg-surface)] p-3 font-mono text-xs text-[var(--imd-text-primary)]"
        />

        {errorMsg ? (
          <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
            {errorMsg}
          </p>
        ) : null}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg border border-[var(--imd-border)] bg-[var(--imd-bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]"
          >
            {t.cancelBtn}
          </button>
          <button
            type="button"
            onClick={handleImport}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--imd-accent)] px-4 py-1.5 text-xs font-semibold text-[var(--imd-accent-text)] hover:bg-[var(--imd-accent-hover)]"
          >
            <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
            {t.loadToCanvasBtn}
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
