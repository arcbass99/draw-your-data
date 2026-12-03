import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  FlaskConical,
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
import { computeQuickInference } from '@/engine/stats/inference';
import { useProjectStore } from '@/store/useProjectStore';
import { useUiStore } from '@/store/useUiStore';
import { useT } from '@/i18n/translations';

function parseOptionalNumber(raw: string): number | null {
  const trimmed = raw.trim().replace(',', '.');
  if (trimmed === '') return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

const SCALE_MODES: { mode: AxisScaleMode; label: string; hintId: string; hintEn: string }[] = [
  { mode: 'auto-fit', label: 'Auto-Fit', hintId: 'Padding 5-10% + angka bulat rapi', hintEn: '5-10% padding with clean rounded ticks' },
  { mode: 'baseline-0', label: 'Baseline 0', hintId: 'Kunci titik awal pada 0', hintEn: 'Lock baseline at 0' },
  { mode: 'manual', label: 'Manual', hintId: 'Atur Min / Max / Step sendiri', hintEn: 'Set Min / Max / Step manually' },
];

export function AnalysisTab() {
  const { t, locale } = useT();
  const dataset = useProjectStore((s) => s.project.dataset);
  const charts = useProjectStore((s) => s.project.charts);
  const canvasWidth = useProjectStore((s) => s.project.canvas.width);
  const canvasHeight = useProjectStore((s) => s.project.canvas.height);
  const updateAxisScale = useProjectStore((s) => s.updateAxisScale);
  const updateSecondaryYAxis = useProjectStore((s) => s.updateSecondaryYAxis);
  const resetAxisScale = useProjectStore((s) => s.resetAxisScale);
  const setReplicateOptions = useProjectStore((s) => s.setReplicateOptions);
  const updateChartAnalysis = useProjectStore((s) => s.updateChartAnalysis);
  const addReferenceLine = useProjectStore((s) => s.addReferenceLine);
  const removeReferenceLine = useProjectStore((s) => s.removeReferenceLine);
  const addAnnotation = useProjectStore((s) => s.addAnnotation);

  const activeChartId = useUiStore((s) => s.activeChartId);
  const setAnnotationMode = useUiStore((s) => s.setAnnotationMode);
  const setSelectedAnnotationId = useUiStore((s) => s.setSelectedAnnotationId);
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

  const quickTest = useMemo(() => {
    if (!activeChart) return null;
    return computeQuickInference(dataset, activeChart);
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
            {t.axisScaleHeading}
          </h3>
          <button
            type="button"
            onClick={() => {
              resetAxisScale(activeChart.id, 'y');
              setMinDraft('');
              setMaxDraft('');
              setStepDraft('');
              announceStatus(
                locale === 'en'
                  ? 'Axis scale reset to automatic'
                  : 'Skala sumbu dikembalikan ke mode otomatis',
              );
            }}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            {t.resetAutoBtn}
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1">
          {SCALE_MODES.map(({ mode, label, hintId, hintEn }) => {
            const active = yScale.mode === mode;
            return (
              <button
                key={mode}
                type="button"
                aria-pressed={active}
                title={locale === 'en' ? hintEn : hintId}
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
                  announceStatus(
                    locale === 'en'
                      ? `Axis scale mode changed to ${label}`
                      : `Mode skala sumbu diubah ke ${label}`,
                  );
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
                  ? locale === 'en'
                    ? 'Y-axis logarithmic scale enabled'
                    : 'Skala logaritmik sumbu Y diaktifkan'
                  : locale === 'en'
                    ? 'Y-axis logarithmic scale disabled'
                    : 'Skala logaritmik sumbu Y dinonaktifkan',
              );
            }}
          />
          <span>{t.logScaleLabel}</span>
        </label>

        <div className="grid grid-cols-2 gap-1.5 border-t border-[var(--imd-border-subtle)] pt-1.5">
          <label className="flex flex-col gap-0.5 text-[11px] text-[var(--imd-text-secondary)]">
            <span>{t.xAxisLabelField}</span>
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
            <span>{t.yAxisLabelField}</span>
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
                      ? locale === 'en'
                        ? 'Right Y-axis (Dual Axis) enabled'
                        : 'Sumbu Y kanan (Dual Axis) diaktifkan'
                      : locale === 'en'
                        ? 'Right Y-axis (Dual Axis) disabled'
                        : 'Sumbu Y kanan (Dual Axis) dinonaktifkan',
                  );
                }}
              />
              <span>{t.dualYLabel}</span>
            </label>
            {activeChart.scales.y2?.enabled ? (
              <label className="flex flex-col gap-0.5 text-[11px] text-[var(--imd-text-secondary)]">
                <span>{t.y2AxisLabelField}</span>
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
            {t.errorRegHeading}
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
              <span>{t.showErrorBarsLabel}</span>
            </label>
            {analysis.showErrorBars && !hasErrorColumn && !(dataset.options.replicateMode && hasDuplicateXRows) ? (
              <p className="pl-5 text-[10.5px] text-amber-700 dark:text-amber-300">
                {locale === 'en'
                  ? 'No ERR column or repeated X rows found. Change a column role to ERR in the Data tab or enable Auto-Calc Replicates.'
                  : 'Belum ada kolom ERR atau baris replikasi X yang sama. Ubah peran kolom menjadi ERR di tab Data atau aktifkan Auto-Hitung Replikasi.'}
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
                        ? locale === 'en'
                          ? 'Auto replicate calculation enabled'
                          : 'Auto-kalkulasi replikasi aktif'
                        : locale === 'en'
                          ? 'Auto replicate calculation disabled'
                          : 'Auto-kalkulasi replikasi nonaktif',
                    );
                  }}
                />
                <span>{t.replicateModeLabel}</span>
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
                {locale === 'en'
                  ? 'This dataset has no repeated X rows. Use repeated X labels (e.g. 3x "Control") to compute error bars automatically.'
                  : 'Dataset ini tidak memiliki baris X berulang. Gunakan dataset dengan label X sama berulang (mis. 3× "Kontrol") untuk menghitung galat otomatis.'}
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
            <span>{t.linearRegLabel}</span>
          </label>

          {analysis.regression.enabled && !supportsRegression ? (
            <p className="mt-1 pl-5 text-[10.5px] text-amber-700 dark:text-amber-300">
              {locale === 'en'
                ? 'Linear regression is supported on Vertical Bar, Grouped Bar, Line, Area, Scatter, and Combo charts.'
                : 'Regresi linear tampil pada Bar Vertikal, Grouped Bar, Line, Area, Scatter, dan Combo.'}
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
                <span>{t.equationLabel}</span>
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
                <span>{t.rSquaredLabel}</span>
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
              <span>{t.summaryBoxLabel}</span>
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
                <option value="bottom-right">{t.posBottomRight}</option>
                <option value="top-right">{t.posTopRight}</option>
                <option value="top-left">{t.posTopLeft}</option>
                <option value="bottom-left">{t.posBottomLeft}</option>
              </select>
            ) : null}
          </div>

          {liveSummary ? (
            <div className="imd-tabular-nums mt-1.5 grid grid-cols-3 gap-1 rounded-md bg-[var(--imd-bg-elevated)] px-2 py-1.5 font-mono text-[10.5px] text-[var(--imd-text-secondary)]">
              <span>n={liveSummary.n}</span>
              <span>μ={liveSummary.mean.toFixed(2)}</span>
              <span>Med={liveSummary.median.toFixed(2)}</span>
              <span>SD={liveSummary.sd.toFixed(2)}</span>
              <span>Min={liveSummary.min.toFixed(1)}</span>
              <span>Max={liveSummary.max.toFixed(1)}</span>
            </div>
          ) : null}
        </div>

        {/* Client-Side Quick Statistical Inference (Welch's t-test, One-Way ANOVA, Pearson) */}
        <div
          data-quick-inference="true"
          className="border-t border-[var(--imd-border-subtle)] pt-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--imd-text-primary)]">
              <FlaskConical className="h-3.5 w-3.5 text-[var(--imd-accent)]" aria-hidden="true" />
              <span>{t.quickStatsHeading}</span>
            </span>
            {quickTest ? (
              <div className="flex items-center gap-1">
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                    quickTest.stars === 'ns'
                      ? 'bg-[var(--imd-bg-hover)] text-[var(--imd-text-muted)]'
                      : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  {quickTest.stars}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const id = `ann_sig_${Math.random().toString(36).slice(2, 7)}`;
                    addAnnotation({
                      id,
                      type: 'significance-bracket',
                      x1: Math.round(canvasWidth * 0.35),
                      x2: Math.round(canvasWidth * 0.65),
                      y: Math.round(canvasHeight * 0.22),
                      tickHeight: 16,
                      label: quickTest.stars,
                    });
                    setAnnotationMode(true);
                    setSelectedAnnotationId(id);
                    announceStatus(
                      locale === 'en'
                        ? `Significance bracket (${quickTest.stars}) added to canvas`
                        : `Bracket signifikansi (${quickTest.stars}) ditambahkan ke kanvas`,
                    );
                  }}
                  className="rounded border border-[var(--imd-accent)]/40 bg-[var(--imd-bg-active)] px-1.5 py-0.5 text-[10.5px] font-semibold text-[var(--imd-accent)] hover:bg-[var(--imd-accent)] hover:text-[var(--imd-accent-text)]"
                >
                  {t.addBracketBtn}
                </button>
              </div>
            ) : null}
          </div>

          {quickTest ? (
            <div className="imd-tabular-nums mt-1.5 rounded-md bg-[var(--imd-bg-elevated)] px-2 py-1.5 text-[11px]">
              <div className="font-semibold text-[var(--imd-text-primary)]">
                {quickTest.kind === 'one-way-anova'
                  ? 'One-Way ANOVA'
                  : quickTest.kind === 'welch-t'
                    ? "Welch's t-test"
                    : locale === 'en'
                      ? 'Pearson Correlation'
                      : 'Korelasi Pearson'}
              </div>
              <div className="mt-0.5 font-mono text-[10.5px] text-[var(--imd-text-secondary)]">
                {quickTest.summaryLine} (N={quickTest.totalN})
              </div>
            </div>
          ) : (
            <p className="mt-1 text-[10.5px] text-[var(--imd-text-muted)]">{t.quickStatsHint}</p>
          )}
        </div>
      </div>

      {/* Column 3: Reference / Threshold Lines */}
      <div className="flex flex-col gap-2 rounded-lg border border-[var(--imd-border-subtle)] bg-[var(--imd-bg-surface)] p-2.5">
        <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--imd-text-primary)]">
          <GitCommitHorizontal className="h-3.5 w-3.5 text-[var(--imd-accent)]" aria-hidden="true" />
          {t.refLinesHeading}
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
            placeholder={t.refValuePlaceholder}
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
            placeholder={t.refLabelPlaceholder}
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
            <span>{t.refDashedLabel}</span>
          </label>

          <button
            type="button"
            disabled={parseOptionalNumber(refValue) === null}
            onClick={handleAddReferenceLine}
            className="inline-flex items-center gap-1 rounded-md bg-[var(--imd-accent)] px-2.5 py-1 text-xs font-semibold text-[var(--imd-accent-text)] hover:bg-[var(--imd-accent-hover)] disabled:opacity-45"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {t.addRefLineBtn}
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
                    announceStatus(
                      locale === 'en'
                        ? `Reference line ${line.label} removed`
                        : `Garis referensi ${line.label} dihapus`,
                    );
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
          <p className="text-[11px] text-[var(--imd-text-muted)]">{t.noRefLinesHint}</p>
        )}
      </div>
    </div>
  );
}
