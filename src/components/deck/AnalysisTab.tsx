import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  GitCommitHorizontal,
  Plus,
  RotateCcw,
  Ruler,
  Sigma,
  Trash2,
} from 'lucide-react';
import type {
  AxisScaleMode,
  ErrorMetric,
  SummaryBoxPosition,
} from '@/types/project';
import {
  computeSummaryStats,
  extractChartNumericValues,
  resolveEffectiveDataset,
} from '@/engine/stats/calculations';
import { useProjectStore } from '@/store/useProjectStore';
import { useUiStore } from '@/store/useUiStore';

function parseOptionalNumber(raw: string): number | null {
  const trimmed = raw.trim().replace(',', '.');
  if (trimmed === '') return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

const SCALE_MODES: { mode: AxisScaleMode; label: string; hint: string }[] = [
  { mode: 'auto-fit', label: 'Auto-Fit', hint: 'Padding 5–10% + angka bulat rapi' },
  { mode: 'baseline-0', label: 'Baseline 0', hint: 'Kunci titik awal pada 0' },
  { mode: 'manual', label: 'Manual', hint: 'Atur Min / Max / Step sendiri' },
];

export function AnalysisTab() {
  const dataset = useProjectStore((s) => s.project.dataset);
  const charts = useProjectStore((s) => s.project.charts);
  const updateAxisScale = useProjectStore((s) => s.updateAxisScale);
  const updateSecondaryYAxis = useProjectStore((s) => s.updateSecondaryYAxis);
  const resetAxisScale = useProjectStore((s) => s.resetAxisScale);
  const setReplicateOptions = useProjectStore((s) => s.setReplicateOptions);
  const updateChartAnalysis = useProjectStore((s) => s.updateChartAnalysis);
  const addReferenceLine = useProjectStore((s) => s.addReferenceLine);
  const removeReferenceLine = useProjectStore((s) => s.removeReferenceLine);

  const activeChartId = useUiStore((s) => s.activeChartId);
  const announceStatus = useUiStore((s) => s.announceStatus);

  const [refAxis, setRefAxis] = useState<'y' | 'x'>('y');
  const [refValue, setRefValue] = useState('');
  const [refLabel, setRefLabel] = useState('Target');
  const [refDashed, setRefDashed] = useState(true);

  const activeChart = charts.find((c) => c.id === activeChartId) ?? charts[0];

  const [minDraft, setMinDraft] = useState(() =>
    activeChart?.scales.y.min !== null && activeChart?.scales.y.min !== undefined
      ? String(activeChart.scales.y.min)
      : '',
  );
  const [maxDraft, setMaxDraft] = useState(() =>
    activeChart?.scales.y.max !== null && activeChart?.scales.y.max !== undefined
      ? String(activeChart.scales.y.max)
      : '',
  );
  const [stepDraft, setStepDraft] = useState(() =>
    activeChart?.scales.y.step !== null && activeChart?.scales.y.step !== undefined
      ? String(activeChart.scales.y.step)
      : '',
  );

  useEffect(() => {
    if (!activeChart) return;
    const { min, max, step } = activeChart.scales.y;
    setMinDraft((prev) => {
      const parsedPrev = parseOptionalNumber(prev);
      if (min === null && (prev === '' || prev === '-' || prev === '+')) return prev;
      return parsedPrev === min ? prev : min === null ? '' : String(min);
    });
    setMaxDraft((prev) => {
      const parsedPrev = parseOptionalNumber(prev);
      if (max === null && (prev === '' || prev === '-' || prev === '+')) return prev;
      return parsedPrev === max ? prev : max === null ? '' : String(max);
    });
    setStepDraft((prev) => {
      const parsedPrev = parseOptionalNumber(prev);
      if (step === null && (prev === '' || prev === '0' || prev === '0.' || prev === '0,')) {
        return prev;
      }
      return parsedPrev === step ? prev : step === null ? '' : String(step);
    });
  }, [activeChart?.id, activeChart?.scales.y.min, activeChart?.scales.y.max, activeChart?.scales.y.step]);

  const hasErrorColumn = useMemo(
    () => dataset.columns.some((c) => c.role === 'error'),
    [dataset.columns],
  );

  const hasDuplicateXRows = useMemo(() => {
    const xCol = dataset.columns.find((c) => c.role === 'x') ?? dataset.columns[0];
    if (!xCol) return false;
    const seen = new Set<string>();
    for (const row of dataset.rows) {
      const raw = row[xCol.id];
      const key = raw === null || raw === undefined ? '' : String(raw).trim();
      if (!key) continue;
      if (seen.has(key)) return true;
      seen.add(key);
    }
    return false;
  }, [dataset.columns, dataset.rows]);

  const liveSummary = useMemo(() => {
    if (!activeChart) return null;
    const effective = resolveEffectiveDataset(dataset);
    return computeSummaryStats(extractChartNumericValues(effective, activeChart));
  }, [dataset, activeChart]);

  if (!activeChart) return null;

  const yScale = activeChart.scales.y;
  const xScale = activeChart.scales.x;
  const analysis = activeChart.analysis;
  const supportsRegression =
    activeChart.type === 'bar-vertical' ||
    activeChart.type === 'grouped-bar' ||
    activeChart.type === 'line' ||
    activeChart.type === 'area' ||
    activeChart.type === 'scatter' ||
    activeChart.type === 'combo';

  const handleAddReferenceLine = () => {
    const num = parseOptionalNumber(refValue);
    if (num === null) return;
    addReferenceLine(activeChart.id, {
      axis: refAxis,
      value: num,
      label: refLabel.trim() || 'Target',
      dashed: refDashed,
    });
    setRefValue('');
    announceStatus(`Garis referensi ${refAxis.toUpperCase()} = ${num} ditambahkan`);
  };

  return (
    <div className="grid grid-cols-1 items-start gap-2.5 p-3 sm:px-4 lg:grid-cols-3">
      {/* Column 1: Smart Axis Scaling, Log Scale & Scientific Axis Labels */}
      <div className="flex flex-col gap-2 rounded-lg border border-[var(--imd-border-subtle)] bg-[var(--imd-bg-surface)] p-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--imd-text-primary)]">
            <Ruler className="h-3.5 w-3.5 text-[var(--imd-accent)]" aria-hidden="true" />
            Skala Sumbu &amp; Logaritmik
          </h3>
          <button
            type="button"
            onClick={() => {
              resetAxisScale(activeChart.id, 'y');
              setMinDraft('');
              setMaxDraft('');
              setStepDraft('');
              announceStatus('Skala sumbu dikembalikan ke mode otomatis');
            }}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Reset ke Auto
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1">
          {SCALE_MODES.map(({ mode, label, hint }) => {
            const active = yScale.mode === mode;
            return (
              <button
                key={mode}
                type="button"
                aria-pressed={active}
                title={hint}
                onClick={() => {
                  updateAxisScale(activeChart.id, 'y', {
                    mode,
                    ...(mode !== 'manual' ? { min: null, max: null, step: null } : {}),
                  });
                  if (mode !== 'manual') {
                    setMinDraft('');
                    setMaxDraft('');
                    setStepDraft('');
                  }
                  announceStatus(`Mode skala sumbu diubah ke ${label}`);
                }}
                className={`rounded-md border px-2 py-1 text-center text-[11px] font-semibold ${
                  active
                    ? 'border-[var(--imd-accent)] bg-[var(--imd-bg-active)] text-[var(--imd-accent)]'
                    : 'border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          <label className="flex flex-col gap-0.5 text-[11px] text-[var(--imd-text-secondary)]">
            <span>Min</span>
            <input
              type="text"
              inputMode="decimal"
              aria-label="Batas minimum sumbu Y"
              placeholder="Auto"
              value={minDraft}
              onChange={(event) => {
                const raw = event.target.value;
                setMinDraft(raw);
                const trimmed = raw.trim();
                if (trimmed === '') {
                  updateAxisScale(activeChart.id, 'y', { min: null });
                  return;
                }
                if (/^[+-]?$/.test(trimmed) || /^[+-]?\d+[.,]$/.test(trimmed)) return;
                const parsed = parseOptionalNumber(trimmed);
                if (parsed !== null) {
                  updateAxisScale(activeChart.id, 'y', { min: parsed });
                }
              }}
              onBlur={() => {
                const parsed = parseOptionalNumber(minDraft);
                setMinDraft(parsed === null ? '' : String(parsed));
              }}
              className="rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] px-2 py-1 font-mono text-xs text-[var(--imd-text-primary)]"
            />
          </label>

          <label className="flex flex-col gap-0.5 text-[11px] text-[var(--imd-text-secondary)]">
            <span>Max</span>
            <input
              type="text"
              inputMode="decimal"
              aria-label="Batas maksimum sumbu Y"
              placeholder="Auto"
              value={maxDraft}
              onChange={(event) => {
                const raw = event.target.value;
                setMaxDraft(raw);
                const trimmed = raw.trim();
                if (trimmed === '') {
                  updateAxisScale(activeChart.id, 'y', { max: null });
                  return;
                }
                if (/^[+-]?$/.test(trimmed) || /^[+-]?\d+[.,]$/.test(trimmed)) return;
                const parsed = parseOptionalNumber(trimmed);
                if (parsed !== null) {
                  updateAxisScale(activeChart.id, 'y', { max: parsed });
                }
              }}
              onBlur={() => {
                const parsed = parseOptionalNumber(maxDraft);
                setMaxDraft(parsed === null ? '' : String(parsed));
              }}
              className="rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] px-2 py-1 font-mono text-xs text-[var(--imd-text-primary)]"
            />
          </label>

          <label className="flex flex-col gap-0.5 text-[11px] text-[var(--imd-text-secondary)]">
            <span>Step</span>
            <input
              type="text"
              inputMode="decimal"
              aria-label="Interval step sumbu Y"
              placeholder="Auto"
              value={stepDraft}
              onChange={(event) => {
                const raw = event.target.value;
                setStepDraft(raw);
                const trimmed = raw.trim();
                if (trimmed === '') {
                  updateAxisScale(activeChart.id, 'y', { step: null });
                  return;
                }
                if (/^\d+[.,]$/.test(trimmed) || trimmed === '0') return;
                const parsed = parseOptionalNumber(trimmed);
                if (parsed !== null && parsed > 0) {
                  updateAxisScale(activeChart.id, 'y', { step: parsed });
                }
              }}
              onBlur={() => {
                const parsed = parseOptionalNumber(stepDraft);
                setStepDraft(parsed !== null && parsed > 0 ? String(parsed) : '');
              }}
              className="rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] px-2 py-1 font-mono text-xs text-[var(--imd-text-primary)]"
            />
          </label>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[var(--imd-text-primary)]">
          <input
            type="checkbox"
            checked={yScale.isLog}
            onChange={(event) => {
              updateAxisScale(activeChart.id, 'y', { isLog: event.target.checked });
              announceStatus(
                event.target.checked
                  ? 'Skala logaritmik sumbu Y diaktifkan'
                  : 'Skala logaritmik sumbu Y dinonaktifkan',
              );
            }}
          />
          <span>Skala Logaritmik Sumbu Y (Log10)</span>
        </label>

        <div className="grid grid-cols-2 gap-1.5 border-t border-[var(--imd-border-subtle)] pt-1.5">
          <label className="flex flex-col gap-0.5 text-[11px] text-[var(--imd-text-secondary)]">
            <span>Label Sumbu X</span>
            <input
              type="text"
              aria-label="Label Sumbu X"
              value={xScale.label}
              onChange={(event) =>
                updateAxisScale(activeChart.id, 'x', { label: event.target.value })
              }
              className="rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] px-2 py-1 text-xs text-[var(--imd-text-primary)]"
            />
          </label>

          <label className="flex flex-col gap-0.5 text-[11px] text-[var(--imd-text-secondary)]">
            <span>Label Sumbu Y</span>
            <input
              type="text"
              aria-label="Label Sumbu Y"
              value={yScale.label}
              onChange={(event) =>
                updateAxisScale(activeChart.id, 'y', { label: event.target.value })
              }
              className="rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] px-2 py-1 text-xs text-[var(--imd-text-primary)]"
            />
          </label>
        </div>

        {activeChart.type === 'combo' ? (
          <div className="flex flex-col gap-1.5 border-t border-[var(--imd-border-subtle)] pt-1.5">
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[var(--imd-text-primary)]">
              <input
                type="checkbox"
                checked={Boolean(activeChart.scales.y2?.enabled)}
                onChange={(event) => {
                  updateSecondaryYAxis(activeChart.id, { enabled: event.target.checked });
                  announceStatus(
                    event.target.checked
                      ? 'Sumbu Y kanan (Dual Axis) diaktifkan'
                      : 'Sumbu Y kanan (Dual Axis) dinonaktifkan',
                  );
                }}
              />
              <span>Sumbu Y Kanan (Dual Axis)</span>
            </label>
            {activeChart.scales.y2?.enabled ? (
              <label className="flex flex-col gap-0.5 text-[11px] text-[var(--imd-text-secondary)]">
                <span>Label Sumbu Y Kanan</span>
                <input
                  type="text"
                  aria-label="Label Sumbu Y Kanan"
                  value={activeChart.scales.y2.label}
                  onChange={(event) =>
                    updateSecondaryYAxis(activeChart.id, { label: event.target.value })
                  }
                  className="rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] px-2 py-1 text-xs text-[var(--imd-text-primary)]"
                />
              </label>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Column 2: Error Bars, Replicate Mode & Linear Regression */}
      <div className="flex flex-col gap-2.5 rounded-lg border border-[var(--imd-border-subtle)] bg-[var(--imd-bg-surface)] p-2.5">
        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--imd-text-primary)]">
            <Activity className="h-3.5 w-3.5 text-[var(--imd-accent)]" aria-hidden="true" />
            Error Bars, Replikasi &amp; Regresi Linear
          </h3>

          <div className="mt-1.5 flex flex-col gap-1.5 text-xs text-[var(--imd-text-primary)]">
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={analysis.showErrorBars}
                onChange={(event) =>
                  updateChartAnalysis(activeChart.id, {
                    showErrorBars: event.target.checked,
                  })
                }
              />
              <span>Tampilkan Error Bars (SD / SEM)</span>
            </label>
            {analysis.showErrorBars && !hasErrorColumn && !(dataset.options.replicateMode && hasDuplicateXRows) ? (
              <p className="pl-5 text-[10.5px] text-amber-700 dark:text-amber-300">
                Belum ada kolom ERR atau baris replikasi X yang sama. Ubah peran kolom menjadi ERR di tab Data atau aktifkan Auto-Hitung Replikasi.
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={dataset.options.replicateMode}
                  onChange={(event) => {
                    setReplicateOptions({ replicateMode: event.target.checked });
                    announceStatus(
                      event.target.checked
                        ? 'Auto-kalkulasi replikasi aktif'
                        : 'Auto-kalkulasi replikasi nonaktif',
                    );
                  }}
                />
                <span>Auto-Hitung Replikasi (Mean ± Galat)</span>
              </label>

              {dataset.options.replicateMode ? (
                <div className="flex items-center gap-1">
                  {(['sd', 'sem'] as ErrorMetric[]).map((metric) => {
                    const active = dataset.options.errorMetric === metric;
                    return (
                      <button
                        key={metric}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setReplicateOptions({ errorMetric: metric })}
                        className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${
                          active
                            ? 'border-[var(--imd-accent)] bg-[var(--imd-bg-active)] text-[var(--imd-accent)]'
                            : 'border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] text-[var(--imd-text-secondary)]'
                        }`}
                      >
                        {metric}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
            {dataset.options.replicateMode && !hasDuplicateXRows ? (
              <p className="pl-5 text-[10.5px] text-amber-700 dark:text-amber-300">
                Dataset ini tidak memiliki baris X berulang. Gunakan dataset dengan label X sama berulang (mis. 3× &quot;Kontrol&quot;) untuk menghitung galat otomatis.
              </p>
            ) : null}
          </div>
        </div>

        <div className="border-t border-[var(--imd-border-subtle)] pt-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[var(--imd-text-primary)]">
            <input
              type="checkbox"
              checked={analysis.regression.enabled}
              onChange={(event) =>
                updateChartAnalysis(activeChart.id, {
                  regression: {
                    ...analysis.regression,
                    enabled: event.target.checked,
                  },
                })
              }
            />
            <span>Garis Tren Regresi Linear</span>
          </label>

          {analysis.regression.enabled && !supportsRegression ? (
            <p className="mt-1 pl-5 text-[10.5px] text-amber-700 dark:text-amber-300">
              Regresi linear tampil pada Bar Vertikal, Grouped Bar, Line, Area, Scatter, dan Combo.
            </p>
          ) : null}

          {analysis.regression.enabled ? (
            <div className="mt-1.5 flex flex-wrap gap-3 pl-5 text-[11px] text-[var(--imd-text-secondary)]">
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={analysis.regression.showEquation}
                  onChange={(event) =>
                    updateChartAnalysis(activeChart.id, {
                      regression: {
                        ...analysis.regression,
                        showEquation: event.target.checked,
                      },
                    })
                  }
                />
                <span>Persamaan (y = mx + c)</span>
              </label>

              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={analysis.regression.showRSquared}
                  onChange={(event) =>
                    updateChartAnalysis(activeChart.id, {
                      regression: {
                        ...analysis.regression,
                        showRSquared: event.target.checked,
                      },
                    })
                  }
                />
                <span>Tampilkan R²</span>
              </label>
            </div>
          ) : null}
        </div>

        <div className="border-t border-[var(--imd-border-subtle)] pt-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[var(--imd-text-primary)]">
              <input
                type="checkbox"
                checked={analysis.summaryBox.enabled}
                onChange={(event) =>
                  updateChartAnalysis(activeChart.id, {
                    summaryBox: {
                      ...analysis.summaryBox,
                      enabled: event.target.checked,
                    },
                  })
                }
              />
              <Sigma className="h-3.5 w-3.5 text-[var(--imd-accent)]" aria-hidden="true" />
              <span>Sematkan Kotak Statistik</span>
            </label>

            {analysis.summaryBox.enabled ? (
              <select
                aria-label="Posisi kotak ringkasan statistik"
                value={analysis.summaryBox.position}
                onChange={(event) =>
                  updateChartAnalysis(activeChart.id, {
                    summaryBox: {
                      ...analysis.summaryBox,
                      position: event.target.value as SummaryBoxPosition,
                    },
                  })
                }
                className="rounded border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] px-1.5 py-0.5 text-[11px] text-[var(--imd-text-primary)]"
              >
                <option value="bottom-right">Kanan-Bawah</option>
                <option value="top-right">Kanan-Atas</option>
                <option value="top-left">Kiri-Atas</option>
                <option value="bottom-left">Kiri-Bawah</option>
              </select>
            ) : null}
          </div>

          {liveSummary ? (
            <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-md bg-[var(--imd-bg-elevated)] px-2 py-1.5 font-mono text-[10.5px] text-[var(--imd-text-secondary)]">
              <span>n={liveSummary.n}</span>
              <span>μ={liveSummary.mean.toFixed(2)}</span>
              <span>Med={liveSummary.median.toFixed(2)}</span>
              <span>SD={liveSummary.sd.toFixed(2)}</span>
              <span>Min={liveSummary.min.toFixed(1)}</span>
              <span>Max={liveSummary.max.toFixed(1)}</span>
            </div>
          ) : null}
        </div>
      </div>

      {/* Column 3: Reference / Threshold Lines */}
      <div className="flex flex-col gap-2 rounded-lg border border-[var(--imd-border-subtle)] bg-[var(--imd-bg-surface)] p-2.5">
        <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--imd-text-primary)]">
          <GitCommitHorizontal className="h-3.5 w-3.5 text-[var(--imd-accent)]" aria-hidden="true" />
          Garis Referensi / Threshold
        </h3>

        <div className="grid grid-cols-12 gap-1.5">
          <select
            aria-label="Sumbu garis referensi"
            value={refAxis}
            onChange={(event) => setRefAxis(event.target.value as 'x' | 'y')}
            className="col-span-3 rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] px-1.5 py-1 text-xs text-[var(--imd-text-primary)]"
          >
            <option value="y">Y</option>
            <option value="x">X</option>
          </select>

          <input
            type="text"
            inputMode="decimal"
            aria-label="Nilai garis referensi"
            placeholder="Nilai"
            value={refValue}
            onChange={(event) => setRefValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') handleAddReferenceLine();
            }}
            className="col-span-4 rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] px-2 py-1 font-mono text-xs text-[var(--imd-text-primary)]"
          />

          <input
            type="text"
            aria-label="Label garis referensi"
            placeholder="Label"
            value={refLabel}
            onChange={(event) => setRefLabel(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') handleAddReferenceLine();
            }}
            className="col-span-5 rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] px-2 py-1 text-xs text-[var(--imd-text-primary)]"
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-[var(--imd-text-secondary)]">
            <input
              type="checkbox"
              checked={refDashed}
              onChange={(event) => setRefDashed(event.target.checked)}
            />
            <span>Garis Putus-putus</span>
          </label>

          <button
            type="button"
            disabled={parseOptionalNumber(refValue) === null}
            onClick={handleAddReferenceLine}
            className="inline-flex items-center gap-1 rounded-md bg-[var(--imd-accent)] px-2.5 py-1 text-xs font-semibold text-[var(--imd-accent-text)] hover:bg-[var(--imd-accent-hover)] disabled:opacity-45"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Tambah Garis
          </button>
        </div>

        {analysis.referenceLines.length > 0 ? (
          <ul className="flex flex-col gap-1 border-t border-[var(--imd-border-subtle)] pt-1.5">
            {analysis.referenceLines.map((line) => (
              <li
                key={line.id}
                className="flex items-center justify-between gap-2 rounded-md border border-[var(--imd-border-subtle)] bg-[var(--imd-bg-elevated)] px-2 py-1 text-[11px]"
              >
                <span className="truncate text-[var(--imd-text-primary)]">
                  <strong className="uppercase">{line.axis}</strong> = {line.value} ·{' '}
                  <span className="text-[var(--imd-text-secondary)]">{line.label}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    removeReferenceLine(activeChart.id, line.id);
                    announceStatus(`Garis referensi ${line.label} dihapus`);
                  }}
                  aria-label={`Hapus garis referensi ${line.label}`}
                  className="inline-flex h-5 w-5 items-center justify-center rounded text-[var(--imd-text-muted)] hover:bg-red-500/15 hover:text-red-500"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[11px] text-[var(--imd-text-muted)]">
            Belum ada garis target. Masukkan angka nilai lalu klik Tambah Garis.
          </p>
        )}
      </div>
    </div>
  );
}
