import { describe, expect, it } from 'vitest';
import {
  computeOneWayAnova,
  computePearsonCorrelation,
  computeQuickInference,
  computeWelchTTest,
  formatPValue,
  pValueToStars,
} from '@/engine/stats/inference';
import { SAMPLE_DATASETS } from '@/presets/sampleData';
import { createDefaultChart } from '@/store/useProjectStore';

describe('v0.4 Client-Side Statistical Inference Engine', () => {
  it('formats p-values and maps significance stars accurately', () => {
    expect(pValueToStars(0.0002)).toBe('***');
    expect(pValueToStars(0.005)).toBe('**');
    expect(pValueToStars(0.03)).toBe('*');
    expect(pValueToStars(0.12)).toBe('ns');
    expect(formatPValue(0.0001)).toBe('< 0.001');
    expect(formatPValue(0.0423)).toBe('0.042');
  });

  it('computes Pearson correlation r and two-tailed p-value safely, including edge cases', () => {
    const perfect = computePearsonCorrelation([
      [1, 2],
      [2, 4],
      [3, 6],
      [4, 8],
      [5, 10],
    ]);
    expect(perfect).not.toBeNull();
    expect(perfect!.kind).toBe('pearson');
    expect(perfect!.statistic).toBeCloseTo(1, 5);
    expect(perfect!.pValue).toBeLessThan(0.001);
    expect(perfect!.stars).toBe('***');

    // Weak non-significant relationship
    const weak = computePearsonCorrelation([
      [1, 5],
      [2, 2],
      [3, 6],
      [4, 3],
      [5, 5],
    ]);
    expect(weak).not.toBeNull();
    expect(weak!.pValue).toBeGreaterThan(0.05);
    expect(weak!.stars).toBe('ns');

    // Degenerate / underpowered cases must never return NaN
    expect(computePearsonCorrelation([[1, 2], [2, 4]])).toBeNull();
    expect(
      computePearsonCorrelation([
        [1, 5],
        [2, 5],
        [3, 5],
      ]),
    ).toBeNull();
  });

  it('computes Welch two-sample t-test accurately and handles constant/underpowered arrays', () => {
    const sig = computeWelchTTest([10, 11, 12, 13], [20, 21, 22, 23]);
    expect(sig).not.toBeNull();
    expect(sig!.kind).toBe('welch-t');
    expect(Math.abs(sig!.statistic)).toBeCloseTo(10.954, 2);
    expect(sig!.pValue).toBeLessThan(0.001);
    expect(sig!.stars).toBe('***');

    const ns = computeWelchTTest([10, 12, 14, 16], [11, 13, 13, 15]);
    expect(ns).not.toBeNull();
    expect(ns!.pValue).toBeGreaterThan(0.5);
    expect(ns!.stars).toBe('ns');

    // Underpowered (< 2 observations)
    expect(computeWelchTTest([10], [20, 21])).toBeNull();

    // Zero-variance unequal groups -> never NaN/Infinity
    const constDiff = computeWelchTTest([5, 5, 5], [10, 10, 10]);
    if (constDiff) {
      expect(Number.isFinite(constDiff.pValue)).toBe(true);
      expect(constDiff.stars).toBe('***');
    }
    const constSame = computeWelchTTest([5, 5, 5], [5, 5, 5]);
    expect(constSame).toBeNull();
  });

  it('computes One-Way ANOVA F-statistic and exact p-value on replicate groups', () => {
    const sig = computeOneWayAnova([
      { label: 'Kontrol', values: [21.4, 24.0, 22.8, 25.6] },
      { label: 'Dosis 10 mg', values: [44.2, 48.5, 46.1, 51.0] },
      { label: 'Dosis 25 mg', values: [68.4, 72.1, 70.5, 75.8] },
      { label: 'Dosis 50 mg', values: [82.0, 86.4, 84.9, 91.2] },
    ]);
    expect(sig).not.toBeNull();
    expect(sig!.kind).toBe('one-way-anova');
    expect(sig!.dfText).toBe('3, 12');
    expect(sig!.statistic).toBeGreaterThan(200);
    expect(sig!.pValue).toBeLessThan(0.001);
    expect(sig!.stars).toBe('***');

    const ns = computeOneWayAnova([
      { label: 'A', values: [10, 12, 14] },
      { label: 'B', values: [11, 12, 13] },
      { label: 'C', values: [10, 13, 13] },
    ]);
    expect(ns).not.toBeNull();
    expect(ns!.pValue).toBeGreaterThan(0.5);
    expect(ns!.stars).toBe('ns');

    // Fewer than 3 groups or N <= k -> null
    expect(
      computeOneWayAnova([
        { label: 'A', values: [1, 2] },
        { label: 'B', values: [3, 4] },
      ]),
    ).toBeNull();
    expect(
      computeOneWayAnova([
        { label: 'A', values: [1] },
        { label: 'B', values: [2] },
        { label: 'C', values: [3] },
      ]),
    ).toBeNull();
  });

  it('dispatches One-Way ANOVA, Welch t-test, and Pearson automatically via computeQuickInference', () => {
    const repSample = SAMPLE_DATASETS.find((s) => s.id === 'replicate-drug-response')!;
    const repChart = createDefaultChart(0, repSample.chartPatch);
    const anovaResult = computeQuickInference(repSample.dataset, repChart);
    expect(anovaResult?.kind).toBe('one-way-anova');
    expect(anovaResult?.stars).toBe('***');

    // Two-group wide dataset -> Welch's t-test
    const plantSample = SAMPLE_DATASETS.find((s) => s.id === 'plant-growth-academic')!;
    const barChart = createDefaultChart(0, { ...plantSample.chartPatch, type: 'grouped-bar' });
    const tResult = computeQuickInference(plantSample.dataset, barChart);
    expect(tResult?.kind).toBe('welch-t');
    expect(Number.isFinite(tResult!.pValue)).toBe(true);

    // Single-series numeric X-Y scatter -> Pearson correlation
    const scatterChart = createDefaultChart(0, {
      ...plantSample.chartPatch,
      type: 'scatter',
      mapping: { xColumnId: 'col_x', yColumnIds: ['col_y1'] },
    });
    const pearsonResult = computeQuickInference(plantSample.dataset, scatterChart);
    expect(pearsonResult?.kind).toBe('pearson');
    expect(pearsonResult!.statistic).toBeGreaterThan(0.99);
    expect(pearsonResult!.stars).toBe('***');
  });

  it('remains scale-invariant on small-magnitude nanomolar data without false p < 0.001', () => {
    // Nanomolar biological measurements (1e-8 scale) that are NOT significantly different
    const tNano = computeWelchTTest([1e-8, 2e-8, 3e-8], [1.5e-8, 2.5e-8, 3.5e-8]);
    expect(tNano).not.toBeNull();
    expect(tNano!.pValue).toBeGreaterThan(0.5);
    expect(tNano!.stars).toBe('ns');

    const anovaNano = computeOneWayAnova([
      { label: 'A', values: [1e-8, 2e-8, 3e-8] },
      { label: 'B', values: [1.5e-8, 2.5e-8, 3.5e-8] },
      { label: 'C', values: [1.2e-8, 2.2e-8, 3.2e-8] },
    ]);
    expect(anovaNano).not.toBeNull();
    expect(anovaNano!.pValue).toBeGreaterThan(0.5);
    expect(anovaNano!.stars).toBe('ns');

    const pearsonNano = computePearsonCorrelation([
      [1e-9, 2e-9],
      [2e-9, 4e-9],
      [3e-9, 6e-9],
      [4e-9, 8e-9],
    ]);
    expect(pearsonNano).not.toBeNull();
    expect(pearsonNano!.statistic).toBeCloseTo(1, 5);
    expect(pearsonNano!.stars).toBe('***');
  });
});
