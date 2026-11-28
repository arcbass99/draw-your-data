import {
  linearRegression,
  linearRegressionLine,
  max as ssMax,
  mean as ssMean,
  median as ssMedian,
  min as ssMin,
  quantileSorted,
  rSquared,
  sampleStandardDeviation,
} from 'simple-statistics';
import type {
  ChartConfig,
  Dataset,
  DatasetColumn,
  DatasetRow,
} from '@/types/project';

export interface SummaryStats {
  n: number;
  mean: number;
  median: number;
  sd: number;
  sem: number;
  min: number;
  max: number;
  q1: number;
  q3: number;
  iqr: number;
}

export interface LinearRegressionResult {
  slope: number;
  intercept: number;
  rSquared: number;
  equation: string;
  rSquaredLabel: string;
  predict: (x: number) => number;
}

export interface BoxPlotGroupStats {
  id: string;
  label: string;
  colorIndex: number;
  n: number;
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  whiskerLow: number;
  whiskerHigh: number;
  outliers: number[];
  mean: number;
}

function fmtCoeff(val: number): string {
  const abs = Math.abs(val);
  if (abs === 0) return '0';
  if (abs >= 100) return val.toFixed(1);
  if (abs >= 1) return val.toFixed(2);
  return val.toFixed(3);
}

/**
 * Computes publication-ready descriptive statistics (`Mean`, `Median`, `SD`, `SEM`, `Min`, `Max`, `Q1`, `Q3`, `n`).
 */
export function computeSummaryStats(values: number[]): SummaryStats | null {
  const finite = values.filter((v) => typeof v === 'number' && Number.isFinite(v));
  if (finite.length === 0) return null;

  const sorted = [...finite].sort((a, b) => a - b);
  const n = sorted.length;
  const meanVal = ssMean(sorted);
  const medianVal = ssMedian(sorted);
  const sdVal = n >= 2 ? sampleStandardDeviation(sorted) : 0;
  const semVal = n >= 2 ? sdVal / Math.sqrt(n) : 0;
  const minVal = ssMin(sorted);
  const maxVal = ssMax(sorted);
  const q1Val = quantileSorted(sorted, 0.25);
  const q3Val = quantileSorted(sorted, 0.75);

  return {
    n,
    mean: meanVal,
    median: medianVal,
    sd: sdVal,
    sem: semVal,
    min: minVal,
    max: maxVal,
    q1: q1Val,
    q3: q3Val,
    iqr: q3Val - q1Val,
  };
}

/**
 * Computes Ordinary Least Squares Linear Regression (`y = mx + c`) and coefficient of determination (`R²`).
 */
export function computeLinearRegression(
  points: [number, number][],
): LinearRegressionResult | null {
  const valid = points.filter(
    ([x, y]) => Number.isFinite(x) && Number.isFinite(y),
  );
  if (valid.length < 2) return null;

  // Regression slope is undefined if all X coordinates are identical
  const firstX = valid[0][0];
  if (valid.every(([x]) => x === firstX)) {
    return null;
  }

  const model = linearRegression(valid);
  const predict = linearRegressionLine(model);
  const r2Raw = rSquared(valid, predict);
  const r2 = Number.isFinite(r2Raw) ? Math.max(0, Math.min(1, r2Raw)) : 1;

  const slopeStr = fmtCoeff(model.m);
  const absIntercept = fmtCoeff(Math.abs(model.b));
  const sign = model.b >= 0 ? '+' : '−';
  const equation = `y = ${slopeStr}x ${sign} ${absIntercept}`;
  const rSquaredLabel = `R² = ${r2.toFixed(3)}`;

  return {
    slope: model.m,
    intercept: model.b,
    rSquared: r2,
    equation,
    rSquaredLabel,
    predict,
  };
}

/**
 * Replicate Auto-Calculation:
 * When `dataset.options.replicateMode` is enabled, groups raw repeated measurements by X
 * and synthesizes Mean + Error (SD or SEM) columns without modifying raw user rows.
 */
export function resolveEffectiveDataset(dataset: Dataset): Dataset {
  if (!dataset.options.replicateMode || dataset.rows.length === 0) {
    return dataset;
  }

  const xCol = dataset.columns.find((c) => c.role === 'x') ?? dataset.columns[0];
  if (!xCol) return dataset;

  const yCols = dataset.columns.filter((c) => c.role === 'y' && c.id !== xCol.id);
  if (yCols.length === 0) return dataset;

  const groupOrder: string[] = [];
  const groups = new Map<string, { rawX: DatasetRow[string]; rows: DatasetRow[] }>();

  for (const row of dataset.rows) {
    const rawX = row[xCol.id];
    const key = rawX === null || rawX === undefined ? '' : String(rawX).trim();
    if (key === '') continue;
    let bucket = groups.get(key);
    if (!bucket) {
      bucket = { rawX, rows: [] };
      groups.set(key, bucket);
      groupOrder.push(key);
    }
    bucket.rows.push(row);
  }

  if (groupOrder.length === 0) return dataset;
  // Do not wipe out existing manual ERR columns if there are no repeated X rows to aggregate
  const hasAnyReplicateGroup = Array.from(groups.values()).some((b) => b.rows.length >= 2);
  if (!hasAnyReplicateGroup) return dataset;

  const metric = dataset.options.errorMetric;
  const nextColumns: DatasetColumn[] = [{ ...xCol }];
  for (const yCol of yCols) {
    nextColumns.push({ ...yCol, type: 'number' });
    nextColumns.push({
      id: `__rep_err_${yCol.id}`,
      name: `${metric.toUpperCase()} ${yCol.name}`,
      type: 'number',
      role: 'error',
      linkedTo: yCol.id,
    });
  }

  const nextRows: DatasetRow[] = groupOrder.map((key) => {
    const bucket = groups.get(key)!;
    const aggRow: DatasetRow = { [xCol.id]: bucket.rawX };

    for (const yCol of yCols) {
      const nums = bucket.rows
        .map((r) => r[yCol.id])
        .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
      const stats = computeSummaryStats(nums);
      if (stats) {
        aggRow[yCol.id] = Number(stats.mean.toFixed(4));
        aggRow[`__rep_err_${yCol.id}`] = Number(
          (metric === 'sem' ? stats.sem : stats.sd).toFixed(4),
        );
      } else {
        aggRow[yCol.id] = null;
        aggRow[`__rep_err_${yCol.id}`] = null;
      }
    }

    return aggRow;
  });

  return {
    columns: nextColumns,
    rows: nextRows,
    options: dataset.options,
  };
}

/**
 * Finds the linked error column (`role === 'error'` and `linkedTo === yColumnId`) if present.
 */
export function findLinkedErrorColumn(
  dataset: Dataset,
  yColumnId: string,
): DatasetColumn | undefined {
  return dataset.columns.find(
    (col) => col.role === 'error' && col.linkedTo === yColumnId,
  );
}

/**
 * Extracts all numeric values plotted by the active chart for the Auto-Summary Statistics Box.
 */
export function extractChartNumericValues(
  dataset: Dataset,
  chart: ChartConfig,
): number[] {
  const values: number[] = [];
  for (const row of dataset.rows) {
    for (const yColId of chart.mapping.yColumnIds) {
      const val = row[yColId];
      if (typeof val === 'number' && Number.isFinite(val)) {
        values.push(val);
      }
    }
  }
  return values;
}

/**
 * Computes Tukey Box-and-Whisker groups intelligently from either:
 * 1) Long-format grouped replicates (repeated X values -> groups first Y column by X category), OR
 * 2) Wide-format multi-column treatments (each mapped Y column becomes one box-and-whisker group).
 */
export function computeBoxPlotGroups(
  dataset: Dataset,
  chart: ChartConfig,
): BoxPlotGroupStats[] {
  const xColId = chart.mapping.xColumnId;
  const yColIds = chart.mapping.yColumnIds.filter((id) =>
    dataset.columns.some((c) => c.id === id),
  );
  if (yColIds.length === 0 || dataset.rows.length === 0) return [];

  // Check whether X column contains repeated group labels (long-format replicates)
  const xCounts = new Map<string, number>();
  if (xColId) {
    for (const row of dataset.rows) {
      const raw = row[xColId];
      if (raw !== null && raw !== undefined && String(raw).trim() !== '') {
        const key = String(raw).trim();
        xCounts.set(key, (xCounts.get(key) ?? 0) + 1);
      }
    }
  }
  const hasRepeatedXGroups = Array.from(xCounts.values()).some((count) => count >= 2);

  const buildGroup = (
    id: string,
    label: string,
    colorIndex: number,
    values: number[],
  ): BoxPlotGroupStats | null => {
    const stats = computeSummaryStats(values);
    if (!stats) return null;
    const sorted = values
      .filter((v) => typeof v === 'number' && Number.isFinite(v))
      .sort((a, b) => a - b);

    const lowFence = stats.q1 - 1.5 * stats.iqr;
    const highFence = stats.q3 + 1.5 * stats.iqr;
    const inliers = sorted.filter((v) => v >= lowFence && v <= highFence);
    const outliers = sorted.filter((v) => v < lowFence || v > highFence);

    return {
      id,
      label,
      colorIndex,
      n: stats.n,
      min: stats.min,
      q1: stats.q1,
      median: stats.median,
      q3: stats.q3,
      max: stats.max,
      whiskerLow: inliers.length > 0 ? inliers[0] : stats.min,
      whiskerHigh: inliers.length > 0 ? inliers[inliers.length - 1] : stats.max,
      outliers,
      mean: stats.mean,
    };
  };

  if (hasRepeatedXGroups && xColId) {
    const primaryY = yColIds[0];
    const order: string[] = [];
    const map = new Map<string, number[]>();

    for (const row of dataset.rows) {
      const key =
        row[xColId] !== null && row[xColId] !== undefined
          ? String(row[xColId]).trim()
          : '';
      const val = row[primaryY];
      if (!key || typeof val !== 'number' || !Number.isFinite(val)) continue;
      let list = map.get(key);
      if (!list) {
        list = [];
        map.set(key, list);
        order.push(key);
      }
      list.push(val);
    }

    return order
      .map((label, idx) => buildGroup(`box_${idx}`, label, idx, map.get(label) ?? []))
      .filter((g): g is BoxPlotGroupStats => g !== null);
  }

  // Wide format: each Y column is a distinct distribution group
  return yColIds
    .map((colId, idx) => {
      const col = dataset.columns.find((c) => c.id === colId);
      const vals = dataset.rows
        .map((r) => r[colId])
        .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
      return buildGroup(colId, col?.name ?? `Seri ${idx + 1}`, idx, vals);
    })
    .filter((g): g is BoxPlotGroupStats => g !== null);
}
