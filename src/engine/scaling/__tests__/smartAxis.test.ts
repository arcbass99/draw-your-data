import { describe, expect, it } from 'vitest';
import {
  computeSmartNumericAxis,
  computeSmartTimeAxis,
  formatAxisNumber,
} from '@/engine/scaling/smartAxis';

describe('Smart Axis Scaling System (D3 math)', () => {
  it('scales Auto-Fit data range 12–87 cleanly to nice bounds 10–90', () => {
    const axis = computeSmartNumericAxis({
      values: [12, 34, 65, 87],
      range: [500, 0],
      mode: 'auto-fit',
      paddingRatio: 0.08,
    });

    expect(axis.domain).toEqual([10, 90]);
    expect(axis.ticks[0]).toBeGreaterThanOrEqual(10);
    expect(axis.ticks[axis.ticks.length - 1]).toBeLessThanOrEqual(90);
    expect(axis.scale(10)).toBe(500);
    expect(axis.scale(90)).toBe(0);
  });

  it('adds breathing padding when Auto-Fit values sit directly on nice tick boundaries', () => {
    const axis = computeSmartNumericAxis({
      values: [10, 50, 90],
      range: [400, 0],
      mode: 'auto-fit',
    });

    expect(axis.domain[0]).toBeLessThan(10);
    expect(axis.domain[1]).toBeGreaterThan(90);
  });

  it('locks origin to 0 in Baseline 0 mode for positive bar/area datasets', () => {
    const axis = computeSmartNumericAxis({
      values: [42.5, 58.2, 64.8, 81.4],
      range: [400, 0],
      mode: 'baseline-0',
      paddingRatio: 0.08,
    });

    expect(axis.domain[0]).toBe(0);
    expect(axis.domain[1]).toBeGreaterThan(81.4);
  });

  it('supports Manual Min, Max, and explicit Step interval with safe tick cap', () => {
    const axis = computeSmartNumericAxis({
      values: [12, 87],
      range: [400, 0],
      mode: 'manual',
      min: 0,
      max: 100,
      step: 25,
    });

    expect(axis.domain).toEqual([0, 100]);
    expect(axis.ticks).toEqual([0, 25, 50, 75, 100]);

    // Guardrail against tiny step freezing SVG DOM
    const hugeStepGuard = computeSmartNumericAxis({
      values: [0, 1000],
      range: [400, 0],
      mode: 'manual',
      min: 0,
      max: 1000,
      step: 0.001,
    });
    expect(hugeStepGuard.ticks.length).toBeLessThanOrEqual(61);
  });

  it('computes chronological Time-Series axis using d3-scale scaleTime', () => {
    const t1 = new Date(2026, 10, 1).getTime();
    const t2 = new Date(2026, 10, 5).getTime();
    const t3 = new Date(2026, 10, 15).getTime();

    const timeAxis = computeSmartTimeAxis([t1, t2, t3], [0, 800], false);
    expect(timeAxis.scale(new Date(t2))).toBeGreaterThan(timeAxis.scale(new Date(t1)));
    expect(timeAxis.scale(new Date(t3))).toBeGreaterThan(timeAxis.scale(new Date(t2)));
    // Chronological proportion: gap (5->15 = 10d) must be larger than gap (1->5 = 4d)
    const gap1 = timeAxis.scale(new Date(t2)) - timeAxis.scale(new Date(t1));
    const gap2 = timeAxis.scale(new Date(t3)) - timeAxis.scale(new Date(t2));
    expect(gap2).toBeGreaterThan(gap1 * 2);
  });

  it('formats floating-point axis ticks cleanly without IEEE-754 drift', () => {
    expect(formatAxisNumber(0.30000000000000004)).toBe('0.3');
    expect(formatAxisNumber(20)).toBe('20');
    expect(formatAxisNumber(2_500_000)).toBe('2.5M');
  });
});
