import type { ChartConfig, Dataset } from '@/types/project';

export type SignificanceStars = '***' | '**' | '*' | 'ns';
export type StatisticalTestKind = 'pearson' | 'welch-t' | 'one-way-anova';

export interface StatisticalTestResult {
  kind: StatisticalTestKind;
  statisticName: 'r' | 't' | 'F';
  statistic: number;
  dfText: string;
  pValue: number;
  pFormatted: string;
  stars: SignificanceStars;
  groupCount: number;
  totalN: number;
  summaryLine: string;
}

const LANCZOS_COEFFS = [
  676.5203681218851,
  -1259.1392167224028,
  771.3234287776531,
  -176.6150291621406,
  12.507343278686905,
  -0.13857109526572012,
  9.984369578019572e-6,
  1.5056327351493116e-7,
];

function logGamma(z: number): number {
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  const shifted = z - 1;
  let x = 0.9999999999998099;
  for (let i = 0; i < LANCZOS_COEFFS.length; i += 1) {
    x += LANCZOS_COEFFS[i] / (shifted + i + 1);
  }
  const t = shifted + LANCZOS_COEFFS.length - 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (shifted + 0.5) * Math.log(t) - t + Math.log(x);
}

function betacf(a: number, b: number, x: number): number {
  const maxIter = 200;
  const eps = 3e-12;
  const fpMin = 1e-30;

  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;

  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < fpMin) d = fpMin;
  d = 1 / d;
  let h = d;

  for (let m = 1; m <= maxIter; m += 1) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < fpMin) d = fpMin;
    c = 1 + aa / c;
    if (Math.abs(c) < fpMin) c = fpMin;
    d = 1 / d;
    h *= d * c;

    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < fpMin) d = fpMin;
    c = 1 + aa / c;
    if (Math.abs(c) < fpMin) c = fpMin;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < eps) break;
  }

  return h;
}

/**
 * Regularized incomplete beta function I_x(a, b) using Lanczos logGamma
 * and modified Lentz continued fraction.
 */
export function regularizedIncompleteBeta(x: number, a: number, b: number): number {
  if (!Number.isFinite(x) || !Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) {
    return 1;
  }
  if (x <= 0) return 0;
  if (x >= 1) return 1;

  const bt = Math.exp(
    logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x),
  );
  if (x < (a + 1) / (a + b + 2)) {
    return Math.max(0, Math.min(1, (bt * betacf(a, b, x)) / a));
  }
  return Math.max(0, Math.min(1, 1 - (bt * betacf(b, a, 1 - x)) / b));
}

function studentTPValue(tAbs: number, df: number): number {
  if (!Number.isFinite(tAbs) || !Number.isFinite(df) || df <= 0) return 1;
  if (tAbs === 0) return 1;
  const x = df / (df + tAbs * tAbs);
  return Math.max(0, Math.min(1, regularizedIncompleteBeta(x, df / 2, 0.5)));
}

function fDistPValue(fVal: number, df1: number, df2: number): number {
  if (!Number.isFinite(fVal) || !Number.isFinite(df1) || !Number.isFinite(df2) || df1 <= 0 || df2 <= 0) {
    return 1;
  }
  if (fVal <= 0) return 1;
  const x = df2 / (df2 + df1 * fVal);
  return Math.max(0, Math.min(1, regularizedIncompleteBeta(x, df2 / 2, df1 / 2)));
}

export function pValueToStars(p: number): SignificanceStars {
  if (!Number.isFinite(p)) return 'ns';
  if (p < 0.001) return '***';
  if (p < 0.01) return '**';
  if (p < 0.05) return '*';
  return 'ns';
}

export function formatPValue(p: number): string {
  if (!Number.isFinite(p)) return '1.000';
  if (p < 0.001) return '< 0.001';
  if (p < 0.01) return p.toFixed(4);
  return p.toFixed(3);
}

function sampleMean(vals: number[]): number {
  let sum = 0;
  for (let i = 0; i < vals.length; i += 1) sum += vals[i];
  return sum / vals.length;
}

function sampleVariance(vals: number[], meanVal: number): number {
  let sq = 0;
  for (let i = 0; i < vals.length; i += 1) {
    const d = vals[i] - meanVal;
    sq += d * d;
  }
  return sq / (vals.length - 1);
}

/**
 * Pearson product-moment correlation (r) with exact two-tailed Student-t p-value.
 */
export function computePearsonCorrelation(
  pairs: [number, number][],
): StatisticalTestResult | null {
  const valid = pairs.filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));
  const n = valid.length;
  if (n < 3) return null;

  let maxAbsX = 0;
  let maxAbsY = 0;
  for (const [x, y] of valid) {
    const ax = Math.abs(x);
    const ay = Math.abs(y);
    if (ax > maxAbsX) maxAbsX = ax;
    if (ay > maxAbsY) maxAbsY = ay;
  }
  if (maxAbsX === 0 || maxAbsY === 0) return null;

  let sumX = 0;
  let sumY = 0;
  for (const [x, y] of valid) {
    sumX += x / maxAbsX;
    sumY += y / maxAbsY;
  }
  const meanX = sumX / n;
  const meanY = sumY / n;

  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (const [x, y] of valid) {
    const dx = x / maxAbsX - meanX;
    const dy = y / maxAbsY - meanY;
    sxx += dx * dx;
    syy += dy * dy;
    sxy += dx * dy;
  }

  if (sxx <= 1e-24 || syy <= 1e-24) return null;

  const r = Math.max(-1, Math.min(1, sxy / Math.sqrt(sxx * syy)));
  const df = n - 2;
  const oneMinusR2 = 1 - r * r;
  const pValue =
    oneMinusR2 <= 1e-12
      ? 0
      : studentTPValue(Math.abs(r) * Math.sqrt(df / oneMinusR2), df);

  const pFormatted = formatPValue(pValue);
  const stars = pValueToStars(pValue);
  return {
    kind: 'pearson',
    statisticName: 'r',
    statistic: r,
    dfText: String(df),
    pValue,
    pFormatted,
    stars,
    groupCount: 1,
    totalN: n,
    summaryLine: `r = ${r.toFixed(3)}, p ${pFormatted.startsWith('<') ? pFormatted : `= ${pFormatted}`}`,
  };
}

/**
 * Welch's unequal-variance two-sample t-test (two-tailed).
 */
export function computeWelchTTest(
  groupA: number[],
  groupB: number[],
): StatisticalTestResult | null {
  const a = groupA.filter((v) => typeof v === 'number' && Number.isFinite(v));
  const b = groupB.filter((v) => typeof v === 'number' && Number.isFinite(v));
  if (a.length < 2 || b.length < 2) return null;

  let maxAbs = 0;
  for (const v of a) {
    const av = Math.abs(v);
    if (av > maxAbs) maxAbs = av;
  }
  for (const v of b) {
    const av = Math.abs(v);
    if (av > maxAbs) maxAbs = av;
  }
  if (maxAbs === 0) return null;

  // Normalize by maxAbs so t-statistic & Welch df are scale-invariant (1e-100 to 1e+200)
  const na = a.map((v) => v / maxAbs);
  const nb = b.map((v) => v / maxAbs);

  const meanA = sampleMean(na);
  const meanB = sampleMean(nb);
  const varA = sampleVariance(na, meanA);
  const varB = sampleVariance(nb, meanB);
  const se2 = varA / na.length + varB / nb.length;

  if (se2 <= 1e-24) {
    // Both groups are constant: if identical means -> null; if distinct -> zero-error separation
    if (Math.abs(meanA - meanB) <= 1e-12) return null;
    const dfVal = na.length + nb.length - 2;
    return {
      kind: 'welch-t',
      statisticName: 't',
      statistic: meanA > meanB ? 999 : -999,
      dfText: dfVal.toFixed(1),
      pValue: 0,
      pFormatted: '< 0.001',
      stars: '***',
      groupCount: 2,
      totalN: na.length + nb.length,
      summaryLine: `|t(${dfVal.toFixed(1)})| > 99, p < 0.001`,
    };
  }

  const tStat = (meanA - meanB) / Math.sqrt(se2);
  const termA = varA / na.length;
  const termB = varB / nb.length;
  const dfDenom =
    (termA * termA) / (na.length - 1) + (termB * termB) / (nb.length - 1);
  const df = dfDenom > 0 ? (se2 * se2) / dfDenom : na.length + nb.length - 2;

  const pValue = studentTPValue(Math.abs(tStat), df);
  const pFormatted = formatPValue(pValue);
  const stars = pValueToStars(pValue);
  const dfText = df.toFixed(1);

  return {
    kind: 'welch-t',
    statisticName: 't',
    statistic: tStat,
    dfText,
    pValue,
    pFormatted,
    stars,
    groupCount: 2,
    totalN: a.length + b.length,
    summaryLine: `t(${dfText}) = ${tStat.toFixed(2)}, p ${pFormatted.startsWith('<') ? pFormatted : `= ${pFormatted}`}`,
  };
}

/**
 * One-Way ANOVA (F-test) across k >= 3 numeric groups.
 */
export function computeOneWayAnova(
  groups: { label: string; values: number[] }[],
): StatisticalTestResult | null {
  const cleaned = groups
    .map((g) => ({
      label: g.label,
      values: g.values.filter((v) => typeof v === 'number' && Number.isFinite(v)),
    }))
    .filter((g) => g.values.length > 0);

  const k = cleaned.length;
  if (k < 3) return null;

  const totalN = cleaned.reduce((sum, g) => sum + g.values.length, 0);
  if (totalN <= k) return null;

  let maxAbs = 0;
  for (const g of cleaned) {
    for (const v of g.values) {
      const av = Math.abs(v);
      if (av > maxAbs) maxAbs = av;
    }
  }
  if (maxAbs === 0) return null;

  const normalized = cleaned.map((g) => ({
    label: g.label,
    values: g.values.map((v) => v / maxAbs),
  }));

  let grandSum = 0;
  for (const g of normalized) {
    for (const v of g.values) grandSum += v;
  }
  const grandMean = grandSum / totalN;

  let ssBetween = 0;
  let ssWithin = 0;
  for (const g of normalized) {
    const gMean = sampleMean(g.values);
    ssBetween += g.values.length * (gMean - grandMean) * (gMean - grandMean);
    for (const v of g.values) {
      const diff = v - gMean;
      ssWithin += diff * diff;
    }
  }

  const dfBetween = k - 1;
  const dfWithin = totalN - k;
  const msBetween = ssBetween / dfBetween;
  const msWithin = ssWithin / dfWithin;
  const dfText = `${dfBetween}, ${dfWithin}`;

  if (msWithin <= 1e-24) {
    if (msBetween <= 1e-24) return null;
    return {
      kind: 'one-way-anova',
      statisticName: 'F',
      statistic: 999,
      dfText,
      pValue: 0,
      pFormatted: '< 0.001',
      stars: '***',
      groupCount: k,
      totalN,
      summaryLine: `F(${dfText}) > 999, p < 0.001`,
    };
  }

  const fStat = msBetween / msWithin;
  const pValue = fDistPValue(fStat, dfBetween, dfWithin);
  const pFormatted = formatPValue(pValue);
  const stars = pValueToStars(pValue);

  return {
    kind: 'one-way-anova',
    statisticName: 'F',
    statistic: fStat,
    dfText,
    pValue,
    pFormatted,
    stars,
    groupCount: k,
    totalN,
    summaryLine: `F(${dfText}) = ${fStat.toFixed(2)}, p ${pFormatted.startsWith('<') ? pFormatted : `= ${pFormatted}`}`,
  };
}

/**
 * Automatically selects and computes the most meaningful client-side statistical test
 * for the active chart and raw dataset:
 * 1) Long-format repeated-X groups -> Welch's t-test (2 groups) or One-Way ANOVA (3+ groups)
 * 2) Single-series numeric X-Y on Scatter/Line/Area -> Pearson Correlation
 * 3) Wide-format multi-Y series -> Welch's t-test (2 series) or One-Way ANOVA (3+ series)
 */
export function computeQuickInference(
  rawDataset: Dataset,
  chart: ChartConfig,
): StatisticalTestResult | null {
  const xColId = chart.mapping.xColumnId;
  const yColIds = chart.mapping.yColumnIds.filter((id) =>
    rawDataset.columns.some((c) => c.id === id),
  );
  if (yColIds.length === 0 || rawDataset.rows.length === 0) return null;

  // 1) Check repeated-X long-format biological/experimental replicate groups
  if (xColId) {
    const groupOrder: string[] = [];
    const buckets = new Map<string, number[]>();
    const primaryY = yColIds[0];

    for (const row of rawDataset.rows) {
      const rawX = row[xColId];
      const key = rawX !== null && rawX !== undefined ? String(rawX).trim() : '';
      const val = row[primaryY];
      if (!key || typeof val !== 'number' || !Number.isFinite(val)) continue;
      let list = buckets.get(key);
      if (!list) {
        list = [];
        buckets.set(key, list);
        groupOrder.push(key);
      }
      list.push(val);
    }

    const hasReplicates = Array.from(buckets.values()).some((vals) => vals.length >= 2);
    if (hasReplicates) {
      const groups = groupOrder.map((label) => ({
        label,
        values: buckets.get(label) ?? [],
      }));
      if (groups.length >= 3) {
        return computeOneWayAnova(groups);
      }
      if (groups.length === 2) {
        return computeWelchTTest(groups[0].values, groups[1].values);
      }
    }
  }

  // 2) Single Y-series with numeric X on continuous charts -> Pearson correlation
  if (
    xColId &&
    yColIds.length === 1 &&
    (chart.type === 'scatter' || chart.type === 'line' || chart.type === 'area')
  ) {
    const pairs: [number, number][] = [];
    const primaryY = yColIds[0];
    for (const row of rawDataset.rows) {
      const xVal = row[xColId];
      const yVal = row[primaryY];
      if (
        typeof xVal === 'number' &&
        Number.isFinite(xVal) &&
        typeof yVal === 'number' &&
        Number.isFinite(yVal)
      ) {
        pairs.push([xVal, yVal]);
      }
    }
    const corr = computePearsonCorrelation(pairs);
    if (corr) return corr;
  }

  // 3) Wide-format multi-Y series comparison
  if (yColIds.length >= 2) {
    const groups = yColIds.map((colId, idx) => {
      const col = rawDataset.columns.find((c) => c.id === colId);
      const values = rawDataset.rows
        .map((r) => r[colId])
        .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
      return { label: col?.name ?? `Series ${idx + 1}`, values };
    });

    if (groups.length >= 3) {
      return computeOneWayAnova(groups);
    }
    if (groups.length === 2) {
      return computeWelchTTest(groups[0].values, groups[1].values);
    }
  }

  // 4) Fallback: numeric X-Y correlation if available
  if (xColId) {
    const pairs: [number, number][] = [];
    const primaryY = yColIds[0];
    for (const row of rawDataset.rows) {
      const xVal = row[xColId];
      const yVal = row[primaryY];
      if (
        typeof xVal === 'number' &&
        Number.isFinite(xVal) &&
        typeof yVal === 'number' &&
        Number.isFinite(yVal)
      ) {
        pairs.push([xVal, yVal]);
      }
    }
    return computePearsonCorrelation(pairs);
  }

  return null;
}
