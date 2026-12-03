import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type KeyboardEvent,
} from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Calendar,
  ClipboardPaste,
  Columns3,
  Download,
  Eraser,
  Hash,
  Loader2,
  Plus,
  RotateCcw,
  Trash2,
  Type,
  Upload,
  Wand2,
} from 'lucide-react';
import type {
  ColumnRole,
  DecimalSeparatorOption,
  MissingValuePolicy,
} from '@/types/project';
import { SAMPLE_DATASETS } from '@/presets/sampleData';
import { useProjectStore } from '@/store/useProjectStore';
import { useUiStore } from '@/store/useUiStore';
import {
  countDirtyUnitCells,
  detectDecimalSeparator,
  parseCleanNumber,
  parseDateValue,
  parseNumericWithUnit,
} from '@/engine/stats/sanitizer';
import { validateChartDataset } from '@/engine/stats/validation';
import { importDataFile } from '@/engine/stats/fileImport';
import { exportDatasetToCsv } from '@/store/projectFiles';
import { useT } from '@/i18n/translations';

export interface DataTabProps {
  expanded?: boolean;
}

const ROLE_CYCLE: ColumnRole[] = ['x', 'y', 'error'];

function cellKey(rowIdx: number, colIdx: number): string {
  return `${rowIdx}:${colIdx}`;
}

export function DataTab({ expanded = false }: DataTabProps) {
  const { t, locale } = useT();
  const captionId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cellRefs = useRef<Map<string, HTMLInputElement>>(new Map());
  const pendingFocusRef = useRef<{ row: number; col: number } | null>(null);

  const dataset = useProjectStore((s) => s.project.dataset);
  const projectName = useProjectStore((s) => s.project.meta.name);
  const charts = useProjectStore((s) => s.project.charts);
  const hasStarted = useProjectStore((s) => s.hasStarted);

  const loadSampleData = useProjectStore((s) => s.loadSampleData);
  const importDataset = useProjectStore((s) => s.importDataset);
  const updateCellValue = useProjectStore((s) => s.updateCellValue);
  const pasteIntoGrid = useProjectStore((s) => s.pasteIntoGrid);
  const addEmptyRow = useProjectStore((s) => s.addEmptyRow);
  const deleteRow = useProjectStore((s) => s.deleteRow);
  const removeEmptyRows = useProjectStore((s) => s.removeEmptyRows);
  const addColumn = useProjectStore((s) => s.addColumn);
  const deleteColumn = useProjectStore((s) => s.deleteColumn);
  const renameColumn = useProjectStore((s) => s.renameColumn);
  const setColumnRole = useProjectStore((s) => s.setColumnRole);
  const transposeCurrentDataset = useProjectStore((s) => s.transposeCurrentDataset);
  const stripUnits = useProjectStore((s) => s.stripUnits);
  const setDecimalSeparator = useProjectStore((s) => s.setDecimalSeparator);
  const setMissingValuePolicy = useProjectStore((s) => s.setMissingValuePolicy);
  const resetProject = useProjectStore((s) => s.resetProject);

  const activeChartId = useUiStore((s) => s.activeChartId);
  const setActiveChartId = useUiStore((s) => s.setActiveChartId);
  const setPasteModalOpen = useUiStore((s) => s.setPasteModalOpen);
  const announceStatus = useUiStore((s) => s.announceStatus);

  const [isImportingFile, setIsImportingFile] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [editingCell, setEditingCell] = useState<{ key: string; draft: string } | null>(null);

  const activeChart = charts.find((c) => c.id === activeChartId) ?? charts[0];
  const isEmpty = !hasStarted && dataset.columns.length === 0;

  const dirtyUnits = useMemo(() => countDirtyUnitCells(dataset), [dataset]);
  const validationIssues = useMemo(
    () => validateChartDataset(dataset, activeChart),
    [dataset, activeChart],
  );

  const emptyRowCount = useMemo(
    () =>
      dataset.rows.filter((row) =>
        dataset.columns.every((col) => {
          const val = row[col.id];
          return val === null || val === undefined || String(val).trim() === '';
        }),
      ).length,
    [dataset.rows, dataset.columns],
  );

  const activeDecimalMode = useMemo(() => {
    const strings: string[] = [];
    for (const row of dataset.rows) {
      for (const col of dataset.columns) {
        const val = row[col.id];
        if (typeof val === 'string' && val.trim() !== '') strings.push(val);
      }
    }
    return detectDecimalSeparator(strings, dataset.options.decimalSeparator);
  }, [dataset]);

  // Focus newly added cell after Enter / Tab at end of grid
  useEffect(() => {
    const pending = pendingFocusRef.current;
    if (!pending) return;
    const target = cellRefs.current.get(cellKey(pending.row, pending.col));
    if (target) {
      pendingFocusRef.current = null;
      target.focus();
      target.select();
      target.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    }
  }, [dataset.rows.length, dataset.columns.length]);

  const focusCell = (rowIdx: number, colIdx: number): boolean => {
    const target = cellRefs.current.get(cellKey(rowIdx, colIdx));
    if (!target) return false;
    target.focus();
    target.select();
    target.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    return true;
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setImportError(null);
    setIsImportingFile(true);
    try {
      const result = await importDataFile(file, dataset.options);
      importDataset(result.dataset, result.projectName);
      setActiveChartId('chart_1');
      announceStatus(
        `File ${file.name} dimuat (${result.dataset.rows.length} baris × ${result.dataset.columns.length} kolom)`,
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Gagal membaca file data.';
      setImportError(message);
      announceStatus(message);
    } finally {
      setIsImportingFile(false);
    }
  };

  const handleCellKeyDown = (
    event: KeyboardEvent<HTMLInputElement>,
    rowIdx: number,
    colIdx: number,
  ) => {
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    const rowCount = dataset.rows.length;
    const colCount = dataset.columns.length;
    const input = event.currentTarget;

    if (event.key === 'Enter') {
      event.preventDefault();
      if (event.shiftKey) {
        if (rowIdx > 0) focusCell(rowIdx - 1, colIdx);
      } else if (rowIdx + 1 < rowCount) {
        focusCell(rowIdx + 1, colIdx);
      } else {
        pendingFocusRef.current = { row: rowCount, col: colIdx };
        addEmptyRow();
      }
      return;
    }

    if (event.key === 'Tab') {
      if (event.shiftKey) {
        if (colIdx > 0) {
          event.preventDefault();
          focusCell(rowIdx, colIdx - 1);
        } else if (rowIdx > 0) {
          event.preventDefault();
          focusCell(rowIdx - 1, colCount - 1);
        }
      } else if (colIdx + 1 < colCount) {
        event.preventDefault();
        focusCell(rowIdx, colIdx + 1);
      } else if (rowIdx + 1 < rowCount) {
        event.preventDefault();
        focusCell(rowIdx + 1, 0);
      } else {
        event.preventDefault();
        pendingFocusRef.current = { row: rowCount, col: 0 };
        addEmptyRow();
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      // Preserve native scroll at bottom boundary per modern-web-guidance `spatial-navigation`
      if (rowIdx + 1 < rowCount) {
        event.preventDefault();
        focusCell(rowIdx + 1, colIdx);
      }
      return;
    }

    if (event.key === 'ArrowUp') {
      if (rowIdx > 0) {
        event.preventDefault();
        focusCell(rowIdx - 1, colIdx);
      }
      return;
    }

    if (event.key === 'ArrowRight') {
      const len = input.value.length;
      const selStart = input.selectionStart ?? len;
      const selEnd = input.selectionEnd ?? len;
      const isAllSelected = selStart === 0 && selEnd === len;
      const atEnd = selStart === len && selEnd === len;
      if ((atEnd || isAllSelected) && colIdx + 1 < colCount) {
        event.preventDefault();
        focusCell(rowIdx, colIdx + 1);
      }
      return;
    }

    if (event.key === 'ArrowLeft') {
      const len = input.value.length;
      const selStart = input.selectionStart ?? 0;
      const selEnd = input.selectionEnd ?? 0;
      const isAllSelected = selStart === 0 && selEnd === len;
      const atStart = selStart === 0 && selEnd === 0;
      if ((atStart || isAllSelected) && colIdx > 0) {
        event.preventDefault();
        focusCell(rowIdx, colIdx - 1);
      }
    }
  };

  const handleCellPaste = (
    event: ClipboardEvent<HTMLInputElement>,
    rowIdx: number,
    colIdx: number,
  ) => {
    const pasted = event.clipboardData?.getData('text/plain');
    if (!pasted) return;

    const looksTabular =
      pasted.includes('\t') || pasted.includes('\n') || pasted.includes(';');
    if (!looksTabular) {
      return; // Let native single-cell paste work normally
    }

    event.preventDefault();
    const updated = pasteIntoGrid(rowIdx, colIdx, pasted);
    if (updated > 0) {
      announceStatus(`Menempel ${updated} sel ke tabel data`);
    }
  };

  const renderUploadInput = (
    <input
      ref={fileInputRef}
      type="file"
      accept=".csv,.tsv,.txt,.xlsx,.xls,.ods"
      onChange={handleFileChange}
      className="sr-only"
      aria-label="Unggah file CSV atau Excel"
    />
  );

  if (isEmpty) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2.5 overflow-y-auto p-4 text-center">
        {renderUploadInput}
        <p className="text-xs text-[var(--imd-text-secondary)]">{t.emptyDataHint}</p>
        {importError ? (
          <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
            {importError}
          </p>
        ) : null}
        <button
          type="button"
          disabled={isImportingFile}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--imd-border)] bg-[var(--imd-bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)] disabled:opacity-50"
        >
          {isImportingFile ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Upload className="h-4 w-4 text-[var(--imd-accent)]" aria-hidden="true" />
          )}
          <span>{t.uploadFileBtn}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-2 p-2.5 sm:px-4">
      {renderUploadInput}

      {/* Primary Data Engine Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              addEmptyRow();
              announceStatus(locale === 'en' ? 'New data row added' : 'Baris data baru ditambahkan');
            }}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-surface)] px-2 py-1 text-xs font-medium text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {t.addRowBtn}
          </button>

          <button
            type="button"
            onClick={() => {
              addColumn('y');
              announceStatus(
                locale === 'en' ? 'New Y series column added' : 'Kolom seri Y baru ditambahkan',
              );
            }}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-surface)] px-2 py-1 text-xs font-medium text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]"
          >
            <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
            {t.addColBtn}
          </button>

          <button
            type="button"
            onClick={() => setPasteModalOpen(true)}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-surface)] px-2 py-1 text-xs font-medium text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]"
          >
            <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
            {t.pasteBtn}
          </button>

          <button
            type="button"
            disabled={isImportingFile}
            onClick={() => fileInputRef.current?.click()}
            title={
              locale === 'en'
                ? 'Upload CSV, TSV, Excel (.xlsx/.xls), or ODS file (100% in browser)'
                : 'Unggah file CSV, TSV, Excel (.xlsx/.xls), atau ODS (100% di browser)'
            }
            className="inline-flex items-center gap-1 rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-surface)] px-2 py-1 text-xs font-medium text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)] disabled:opacity-50"
          >
            {isImportingFile ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{isImportingFile ? (locale === 'en' ? 'Loading...' : 'Memuat...') : 'CSV / XLSX'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              transposeCurrentDataset();
              announceStatus(
                locale === 'en'
                  ? 'Table transposed (rows and columns swapped)'
                  : 'Tabel berhasil ditranspose (baris dan kolom ditukar)',
              );
            }}
            title={
              locale === 'en'
                ? 'Swap rows and columns (1-Click Transpose)'
                : 'Tukar baris menjadi kolom (1-Klik Transpose)'
            }
            className="inline-flex items-center gap-1 rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-surface)] px-2 py-1 text-xs font-medium text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
            {t.transposeBtn}
          </button>

          <button
            type="button"
            onClick={() => {
              const filename = exportDatasetToCsv(dataset, projectName);
              announceStatus(
                locale === 'en'
                  ? `Table exported to ${filename}`
                  : `Tabel diekspor ke ${filename}`,
              );
            }}
            title={
              locale === 'en'
                ? 'Download cleaned data table as a .csv file'
                : 'Unduh tabel data bersih sebagai berkas .csv'
            }
            className="inline-flex items-center gap-1 rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-surface)] px-2 py-1 text-xs font-medium text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.exportCsvBtn}</span>
          </button>

          {/* 1-Click Smart Unit Stripper - appears automatically when dirty units are detected */}
          {dirtyUnits.count > 0 ? (
            <button
              type="button"
              onClick={() => {
                const cleaned = stripUnits();
                announceStatus(
                  locale === 'en'
                    ? `${cleaned} cells with units converted to numbers`
                    : `${cleaned} sel bersatuan berhasil dibersihkan menjadi angka`,
                );
              }}
              title={
                locale === 'en'
                  ? `Clean examples: ${dirtyUnits.samples.join(', ')}`
                  : `Bersihkan contoh: ${dirtyUnits.samples.join(', ')}`
              }
              className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/70 bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-500/25 dark:text-amber-300"
            >
              <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {t.stripUnitsPrefix} ({dirtyUnits.count})
              </span>
            </button>
          ) : null}

          {emptyRowCount > 0 && dataset.rows.length > emptyRowCount ? (
            <button
              type="button"
              onClick={() => {
                const removed = removeEmptyRows();
                announceStatus(
                  locale === 'en'
                    ? `${removed} empty rows removed`
                    : `${removed} baris kosong dihapus`,
                );
              }}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-surface)] px-2 py-1 text-xs font-medium text-[var(--imd-text-secondary)] hover:bg-[var(--imd-bg-hover)]"
            >
              <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {t.removeEmptyRowsPrefix} {emptyRowCount} {t.removeEmptyRowsSuffix}
              </span>
            </button>
          ) : null}
        </div>

        {/* Right side: Regional Decimal, Missing Value Policy, Sample Switcher & Reset */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <label className="inline-flex items-center gap-1 text-[11px] text-[var(--imd-text-secondary)]">
            <span>{t.decimalLabel}</span>
            <select
              aria-label="Pemisah desimal regional"
              value={dataset.options.decimalSeparator}
              onChange={(event) => {
                const next = event.target.value as DecimalSeparatorOption;
                setDecimalSeparator(next);
                announceStatus(
                  locale === 'en'
                    ? `Decimal separator set to ${next}`
                    : `Pemisah desimal diatur ke ${next}`,
                );
              }}
              className="rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-surface)] px-1.5 py-1 text-xs text-[var(--imd-text-primary)]"
            >
              <option value="auto">{t.decimalAuto}</option>
              <option value="dot">{t.decimalDot}</option>
              <option value="comma">{t.decimalComma}</option>
            </select>
          </label>

          <label className="inline-flex items-center gap-1 text-[11px] text-[var(--imd-text-secondary)]">
            <span>{t.missingLabel}</span>
            <select
              aria-label="Kebijakan sel kosong untuk Line dan Area"
              value={dataset.options.missingValuePolicy}
              onChange={(event) => {
                const next = event.target.value as MissingValuePolicy;
                setMissingValuePolicy(next);
                announceStatus(
                  locale === 'en'
                    ? `Missing value policy set to ${next}`
                    : `Kebijakan sel kosong diatur ke ${next}`,
                );
              }}
              className="rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-surface)] px-1.5 py-1 text-xs text-[var(--imd-text-primary)]"
            >
              <option value="break">{t.missingBreak}</option>
              <option value="connect">{t.missingConnect}</option>
              <option value="zero">{t.missingZero}</option>
            </select>
          </label>

          <label className="inline-flex items-center text-xs">
            <span className="sr-only">Pilih contoh data</span>
            <select
              value=""
              onChange={(event) => {
                const nextId = event.target.value;
                if (!nextId) return;
                setEditingCell(null);
                loadSampleData(nextId);
                setActiveChartId('chart_1');
                announceStatus(locale === 'en' ? 'Sample dataset loaded' : 'Dataset contoh dimuat');
              }}
              className="h-7 max-w-[180px] truncate rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-surface)] px-2 text-xs text-[var(--imd-text-primary)]"
            >
              <option value="">{t.samplePlaceholder}</option>
              {SAMPLE_DATASETS.map((sample) => (
                <option key={sample.id} value={sample.id}>
                  {sample.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={() => {
              resetProject();
              setImportError(null);
              announceStatus(
                locale === 'en'
                  ? 'Project reset to initial state'
                  : 'Proyek dikembalikan ke keadaan awal',
              );
            }}
            title={t.resetDatasetTitle}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs text-[var(--imd-text-secondary)] hover:bg-[var(--imd-bg-hover)] hover:text-[var(--imd-text-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sr-only">Reset dataset</span>
          </button>
        </div>
      </div>

      {/* Inline Errors & Smart Validation Guardrails */}
      {importError || validationIssues.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          {importError ? (
            <div
              role="alert"
              className="inline-flex items-center gap-1.5 rounded-md border border-red-500/50 bg-red-500/10 px-2.5 py-1 text-[11px] font-medium text-red-700 dark:text-red-300"
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{importError}</span>
            </div>
          ) : null}

          {validationIssues.map((issue) => (
            <div
              key={issue.id}
              role={issue.severity === 'error' ? 'alert' : 'status'}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                issue.severity === 'error'
                  ? 'border-red-500/50 bg-red-500/10 text-red-700 dark:text-red-300'
                  : 'border-amber-500/50 bg-amber-500/10 text-amber-800 dark:text-amber-300'
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{issue.message}</span>
            </div>
          ))}
        </div>
      ) : null}

      {/* Accessible Keyboard-Navigable Spreadsheet Grid (`responsive-table` + `spatial-navigation`) */}
      <div
        tabIndex={0}
        role="region"
        aria-labelledby={captionId}
        className={`imd-table-wrapper min-h-0 flex-1 rounded-lg border border-[var(--imd-border)] bg-[var(--imd-bg-surface)] ${
          expanded ? 'max-h-[64dvh]' : ''
        }`}
      >
        <table
          role="grid"
          aria-rowcount={dataset.rows.length + 1}
          aria-colcount={dataset.columns.length + 1}
          className="imd-data-table w-full text-left text-xs"
        >
          <caption id={captionId} className="sr-only">
            Tabel dataset interaktif ({dataset.rows.length} baris kali {dataset.columns.length}{' '}
            kolom). Gunakan tombol Panah, Tab, atau Enter untuk berpindah sel, atau Ctrl+V untuk
            menempel dari Excel.
          </caption>

          <thead className="bg-[var(--imd-bg-elevated)]">
            <tr role="row">
              <th
                scope="col"
                role="columnheader"
                className="w-12 border-r border-b border-[var(--imd-border-subtle)] bg-[var(--imd-bg-elevated)] px-2 py-1.5 text-center font-medium text-[var(--imd-text-muted)]"
              >
                #
              </th>
              {dataset.columns.map((col) => {
                const TypeIcon =
                  col.type === 'date' ? Calendar : col.type === 'number' ? Hash : Type;
                const typeLabel =
                  col.type === 'date'
                    ? 'Time-Series (Tanggal)'
                    : col.type === 'number'
                      ? 'Numerik'
                      : 'Teks';

                const nextRole =
                  ROLE_CYCLE[(ROLE_CYCLE.indexOf(col.role) + 1) % ROLE_CYCLE.length];

                return (
                  <th
                    key={col.id}
                    scope="col"
                    role="columnheader"
                    className="min-w-[138px] border-r border-b border-[var(--imd-border-subtle)] bg-[var(--imd-bg-elevated)] px-2 py-1 font-semibold text-[var(--imd-text-primary)] last:border-r-0"
                  >
                    <div className="flex items-center gap-1">
                      <span
                        title={`Tipe terdeteksi: ${typeLabel}`}
                        className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded ${
                          col.type === 'date'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'text-[var(--imd-text-muted)]'
                        }`}
                      >
                        <TypeIcon className="h-3 w-3" aria-hidden="true" />
                      </span>

                      <input
                        type="text"
                        aria-label={`Nama kolom ${col.name}`}
                        value={col.name}
                        onChange={(event) => renameColumn(col.id, event.target.value)}
                        className="min-w-0 flex-1 rounded bg-transparent px-1 py-0.5 text-xs font-semibold text-[var(--imd-text-primary)] focus:bg-[var(--imd-bg-surface)]"
                      />

                      <button
                        type="button"
                        onClick={() => {
                          setColumnRole(col.id, nextRole);
                          announceStatus(`Peran kolom ${col.name} diubah ke ${nextRole.toUpperCase()}`);
                        }}
                        title={`Peran kolom: ${col.role.toUpperCase()} (klik untuk ubah ke ${nextRole.toUpperCase()})`}
                        className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                          col.role === 'x'
                            ? 'bg-blue-500/15 text-blue-700 dark:text-blue-300'
                            : col.role === 'error'
                              ? 'bg-purple-500/15 text-purple-700 dark:text-purple-300'
                              : 'bg-[var(--imd-bg-hover)] text-[var(--imd-text-secondary)]'
                        }`}
                      >
                        {col.role === 'error' ? 'ERR' : col.role}
                      </button>

                      {dataset.columns.length > 1 ? (
                        <button
                          type="button"
                          onClick={() => {
                            deleteColumn(col.id);
                            announceStatus(`Kolom ${col.name} dihapus`);
                          }}
                          aria-label={`Hapus kolom ${col.name}`}
                          title={`Hapus kolom ${col.name}`}
                          className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-[var(--imd-text-muted)] hover:bg-red-500/15 hover:text-red-600 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {dataset.rows.map((row, rowIdx) => (
              <tr
                key={rowIdx}
                role="row"
                className="group border-b border-[var(--imd-border-subtle)] last:border-b-0"
              >
                <th
                  scope="row"
                  role="rowheader"
                  className="border-r border-b border-[var(--imd-border-subtle)] px-1.5 py-1 text-center font-mono text-[11px] font-normal text-[var(--imd-text-muted)]"
                >
                  <div className="flex items-center justify-center gap-0.5">
                    <span>{rowIdx + 1}</span>
                    {dataset.rows.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => {
                          deleteRow(rowIdx);
                          announceStatus(`Baris ${rowIdx + 1} dihapus`);
                        }}
                        aria-label={`Hapus baris ${rowIdx + 1}`}
                        title={`Hapus baris ${rowIdx + 1}`}
                        className="inline-flex h-4 w-4 items-center justify-center rounded opacity-0 text-[var(--imd-text-muted)] transition-opacity hover:bg-red-500/15 hover:text-red-600 focus:opacity-100 group-hover:opacity-100 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-2.5 w-2.5" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                </th>

                {dataset.columns.map((col, colIdx) => {
                  const key = cellKey(rowIdx, colIdx);
                  const rawVal = row[col.id];
                  const committedVal =
                    rawVal === null || rawVal === undefined ? '' : String(rawVal);
                  const displayVal =
                    editingCell && editingCell.key === key ? editingCell.draft : committedVal;
                  const hasDirtyUnit =
                    typeof rawVal === 'string' &&
                    parseNumericWithUnit(rawVal, activeDecimalMode) !== null;

                  const commitCellDraft = (text: string) => {
                    if (text.trim() === '') {
                      updateCellValue(rowIdx, col.id, null);
                      return;
                    }
                    if (parseDateValue(text) !== null) {
                      updateCellValue(rowIdx, col.id, text);
                      return;
                    }
                    const parsed = parseCleanNumber(text, activeDecimalMode);
                    updateCellValue(rowIdx, col.id, parsed !== null ? parsed : text);
                  };

                  return (
                    <td
                      key={col.id}
                      role="gridcell"
                      className={`border-r border-b border-[var(--imd-border-subtle)] p-0 last:border-r-0 ${
                        hasDirtyUnit ? 'bg-amber-500/10' : ''
                      }`}
                    >
                      <input
                        ref={(node) => {
                          if (node) cellRefs.current.set(key, node);
                          else cellRefs.current.delete(key);
                        }}
                        type="text"
                        aria-label={`Baris ${rowIdx + 1} kolom ${col.name}`}
                        value={displayVal}
                        title={
                          hasDirtyUnit
                            ? 'Mengandung satuan atau mata uang. Klik "Bersihkan Satuan" untuk konversi otomatis.'
                            : undefined
                        }
                        onFocus={() => setEditingCell({ key, draft: committedVal })}
                        onBlur={() => {
                          if (editingCell && editingCell.key === key) {
                            commitCellDraft(editingCell.draft);
                            setEditingCell(null);
                          }
                        }}
                        onKeyDown={(event) => handleCellKeyDown(event, rowIdx, colIdx)}
                        onPaste={(event) => {
                          setEditingCell(null);
                          handleCellPaste(event, rowIdx, colIdx);
                        }}
                        onChange={(event) => {
                          const text = event.target.value;
                          setEditingCell({ key, draft: text });
                          // Preserve partial numeric drafts (`-`, `12.`, `12,`, `12.0`) while typing
                          const isPartialNumeric =
                            /^[+-]?$/.test(text.trim()) ||
                            /^[+-]?\d+[.,]$/.test(text.trim()) ||
                            /^[+-]?\d+[.,]\d*0$/.test(text.trim());
                          if (!isPartialNumeric) {
                            commitCellDraft(text);
                          }
                        }}
                        className="imd-tabular-nums w-full whitespace-nowrap bg-transparent px-2.5 py-1.5 font-mono text-xs text-[var(--imd-text-primary)] focus:bg-[var(--imd-bg-elevated)]"
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
