import { describe, expect, it } from 'vitest';
import {
  computeBoxPlotGroups,
  computeLinearRegression,
  computeSummaryStats,
  resolveEffectiveDataset,
} from '@/engine/stats/calculations';
import { computeSmartNumericAxis } from '@/engine/scaling/smartAxis';
import { parseTabularString } from '@/engine/stats/sanitizer';
import { createDefaultChart } from '@/store/useProjectStore';

describe('Milestone 5 — Statistics, Replicate Auto-Calc, Box Plot & Log Scale', () => {
  it('computes accurate descriptive summary stats (n, mean, median, SD, SEM, quartiles)', () => {
    const stats = computeSummaryStats([2, 4, 4, 4, 5, 5, 7, 9]);
    expect(stats).not.toBeNull();
    expect(stats!.n).toBe(8);
    expect(stats!.mean).toBeCloseTo(5, 5);
    expect(stats!.median).toBeCloseTo(4.5, 5);
    expect(stats!.min).toBe(2);
    expect(stats!.max).toBe(9);
    expect(stats!.sd).toBeGreaterThan(2);
    expect(stats!.sem).toBeCloseTo(stats!.sd / Math.sqrt(8), 5);
  });

  it('computes exact Linear Regression equation and R² = 1.000 on linear data', () => {
    const reg = computeLinearRegression([
      [1, 3],
      [2, 5],
      [3, 7],
      [4, 9],
    ]);
    expect(reg).not.toBeNull();
    expect(reg!.slope).toBeCloseTo(2, 5);
    expect(reg!.intercept).toBeCloseTo(1, 5);
    expect(reg!.rSquared).toBeCloseTo(1, 5);
    expect(reg!.equation).toContain('2.00x');
    expect(reg!.rSquaredLabel).toBe('R² = 1.000');
  });

  it('aggregates replicate measurements into Mean + SD / SEM virtual dataset', () => {
    const raw = parseTabularString(
      'Grup,Nilai\nKontrol,10\nKontrol,12\nKontrol,14\nUji,20\nUji,24\nUji,22',
      { replicateMode: true, errorMetric: 'sd' },
    )!;
    const effective = resolveEffectiveDataset(raw);

    expect(effective.rows).toHaveLength(2);
    expect(effective.rows[0].col_x).toBe('Kontrol');
    expect(effective.rows[0].col_y1).toBe(12);
    expect(effective.rows[0]['__rep_err_col_y1']).toBeCloseTo(2, 3);

    const semDataset = resolveEffectiveDataset({
      ...raw,
      options: { ...raw.options, errorMetric: 'sem' },
    });
    expect(semDataset.rows[0]['__rep_err_col_y1']).toBeCloseTo(2 / Math.sqrt(3), 3);
  });

  it('computes Box Plot groups and Tukey outliers from grouped replicate observations', () => {
    const raw = parseTabularString(
      'Grup,Hasil\nA,10\nA,11\nA,12\nA,13\nA,40\nB,20\nB,22\nB,24\nB,26',
    )!;
    const chart = createDefaultChart(0, {
      type: 'box-plot',
      mapping: { xColumnId: 'col_x', yColumnIds: ['col_y1'] },
    });

    const groups = computeBoxPlotGroups(raw, chart);
    expect(groups).toHaveLength(2);
    expect(groups[0].label).toBe('A');
    expect(groups[0].outliers).toEqual([40]);
    expect(groups[1].median).toBeCloseTo(23, 5);
  });

  it('supports base-10 Logarithmic Scale in computeSmartNumericAxis', () => {
    const logAxis = computeSmartNumericAxis({
      values: [1, 12, 150, 1200],
      range: [400, 0],
      mode: 'auto-fit',
      isLog: true,
    });

    expect(logAxis.isLogActive).toBe(true);
    expect(logAxis.domain[0]).toBe(1);
    expect(logAxis.domain[1]).toBe(10000);
    expect(logAxis.ticks).toEqual([1, 10, 100, 1000, 10000]);
  });
});
