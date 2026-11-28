import { extent, tickStep } from 'd3-array';
import {
  scaleBand,
  scaleLinear,
  scaleLog,
  scalePoint,
  scaleTime,
  type ScaleBand,
  type ScaleContinuousNumeric,
  type ScalePoint,
  type ScaleTime,
} from 'd3-scale';
import { timeDay, timeHour, timeMonth, timeYear } from 'd3-time';
import type { AxisScaleMode } from '@/types/project';

export interface SmartNumericAxisOptions {
  values: number[];
  range: [number, number];
  mode: AxisScaleMode;
  defaultAutoMode?: 'auto-fit' | 'baseline-0';
  paddingRatio?: number;
  min?: number | null;
  max?: number | null;
  step?: number | null;
  isLog?: boolean;
  targetTickCount?: number;
}

export interface SmartNumericAxisResult {
  domain: [number, number];
  ticks: number[];
  scale: ScaleContinuousNumeric<number, number>;
  isLogActive: boolean;
  formatTick: (value: number) => string;
}

export interface SmartTimeAxisResult {
  domain: [Date, Date];
  ticks: Date[];
  scale: ScaleTime<number, number>;
  formatTick: (value: Date) => string;
}

const MAX_MANUAL_TICKS = 60;

function roundFloat(value: number): number {
  const rounded = Number(value.toPrecision(12));
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function formatAxisNumber(value: number): string {
  const clean = roundFloat(value);
  if (Math.abs(clean) >= 1_000_000) {
    return `${roundFloat(clean / 1_000_000)}M`;
  }
  if (Math.abs(clean) >= 10_000 && Number.isInteger(clean)) {
    return clean.toLocaleString('en-US');
  }
  if (Number.isInteger(clean)) {
    return String(clean);
  }
  return String(Number(clean.toFixed(4)));
}

function generateStepTicks(min: number, max: number, step: number): number[] {
  if (!(step > 0) || !Number.isFinite(step) || max <= min) {
    return [roundFloat(min), roundFloat(max)];
  }

  const estimatedCount = Math.floor((max - min) / step) + 1;
  const effectiveStep =
    estimatedCount > MAX_MANUAL_TICKS
      ? tickStep(min, max, 8) || (max - min) / 8
      : step;

  const ticks: number[] = [];
  const epsilon = effectiveStep * 1e-6;
  for (let i = 0; i <= MAX_MANUAL_TICKS; i += 1) {
    const val = roundFloat(min + i * effectiveStep);
    if (val > max + epsilon) break;
    ticks.push(val);
  }
  return ticks.length > 0 ? ticks : [roundFloat(min), roundFloat(max)];
}

/**
 * Smart Axis Scaling System (D3 math only, zero DOM mutation):
 * - `auto-fit`: reads data min/max, ensures 5%-10% edge breathing room, snaps bounds to clean nice numbers (e.g. 12-87 -> 10-90).
 * - `baseline-0`: locks axis origin to 0 (default for Bar & Area) while rounding outer bound cleanly.
 * - `manual`: respects custom Min, Max, and optional Step interval with safe tick cap.
 * - `isLog`: switches cleanly to base-10 `scaleLog()` for strictly positive exponential datasets.
 */
export function computeSmartNumericAxis({
  values,
  range,
  mode,
  defaultAutoMode = 'auto-fit',
  paddingRatio = 0.08,
  min = null,
  max = null,
  step = null,
  isLog = false,
  targetTickCount = 6,
}: SmartNumericAxisOptions): SmartNumericAxisResult {
  const finiteValues = values.filter((v) => typeof v === 'number' && Number.isFinite(v));

  // Logarithmic Scale Branch (base 10)
  if (isLog) {
    const positive = finiteValues.filter((v) => v > 0);
    if (positive.length > 0) {
      const [extMin, extMax] = extent(positive);
      const rawMin = extMin ?? 1;
      const rawMax = extMax ?? 100;

      const expMin = Math.floor(Math.log10(rawMin));
      const expMax = Math.ceil(Math.log10(rawMax));
      let dMin = Math.pow(10, expMin);
      let dMax = Math.pow(10, expMax === expMin ? expMin + 1 : expMax);

      if (mode === 'manual') {
        if (min !== null && min > 0) dMin = min;
        if (max !== null && max > dMin) dMax = max;
      }

      const logScale = scaleLog().base(10).domain([dMin, dMax]).range(range).clamp(true);
      const minPow = Math.floor(Math.log10(dMin));
      const maxPow = Math.ceil(Math.log10(dMax));
      const powTicks: number[] = [];
      for (let p = minPow; p <= maxPow; p += 1) {
        const val = roundFloat(Math.pow(10, p));
        if (val >= dMin * (1 - 1e-9) && val <= dMax * (1 + 1e-9)) {
          powTicks.push(val);
        }
      }
      const ticks = powTicks.length >= 2 ? powTicks : logScale.ticks(targetTickCount).map(roundFloat);

      return {
        domain: [roundFloat(dMin), roundFloat(dMax)],
        ticks,
        scale: logScale,
        isLogActive: true,
        formatTick: formatAxisNumber,
      };
    }
  }

  const clampedPad = Math.min(0.15, Math.max(0.05, paddingRatio));

  let autoMin = 0;
  let autoMax = 10;

  if (finiteValues.length > 0) {
    const [extMin, extMax] = extent(finiteValues);
    const rawMin = extMin ?? 0;
    const rawMax = extMax ?? 10;
    const effectiveAutoMode = mode === 'manual' ? defaultAutoMode : mode;

    if (effectiveAutoMode === 'baseline-0') {
      const lockedMin = Math.min(0, rawMin);
      const lockedMax = Math.max(0, rawMax);
      const span = lockedMax - lockedMin || Math.abs(lockedMax || lockedMin) || 10;
      const paddedMin = lockedMin < 0 ? lockedMin - span * clampedPad : 0;
      const paddedMax = lockedMax > 0 ? lockedMax + span * clampedPad : lockedMin < 0 ? 0 : 10;

      const niceScale = scaleLinear().domain([paddedMin, paddedMax]).nice(targetTickCount);
      const [nMin, nMax] = niceScale.domain();
      autoMin = lockedMin === 0 ? 0 : roundFloat(nMin);
      autoMax = lockedMax === 0 && lockedMin < 0 ? 0 : roundFloat(nMax);
    } else {
      if (rawMin === rawMax) {
        const delta = rawMin === 0 ? 5 : Math.abs(rawMin) * 0.15;
        const niceScale = scaleLinear()
          .domain([rawMin - delta, rawMax + delta])
          .nice(targetTickCount);
        const [nMin, nMax] = niceScale.domain();
        autoMin = roundFloat(nMin);
        autoMax = roundFloat(nMax);
      } else {
        const span = rawMax - rawMin;
        const niceStep = tickStep(rawMin, rawMax, targetTickCount) || span / targetTickCount;
        let snappedMin = Math.floor(rawMin / niceStep) * niceStep;
        let snappedMax = Math.ceil(rawMax / niceStep) * niceStep;

        const minEdgeBuffer = span * 0.025;
        if (rawMin - snappedMin < minEdgeBuffer) {
          snappedMin -= niceStep;
        }
        if (snappedMax - rawMax < minEdgeBuffer) {
          snappedMax += niceStep;
        }

        if (rawMin > 0 && snappedMin < 0) {
          snappedMin = 0;
        }

        autoMin = roundFloat(snappedMin);
        autoMax = roundFloat(snappedMax);
      }
    }
  }

  let domainMin = autoMin;
  let domainMax = autoMax;

  if (mode === 'manual') {
    if (min !== null && Number.isFinite(min)) domainMin = min;
    if (max !== null && Number.isFinite(max)) domainMax = max;
    if (domainMax <= domainMin) {
      domainMax = domainMin + (step && step > 0 ? step : 1);
    }
  }

  const scale = scaleLinear().domain([domainMin, domainMax]).range(range);
  const ticks =
    mode === 'manual' && step !== null && step > 0
      ? generateStepTicks(domainMin, domainMax, step)
      : scale.ticks(targetTickCount).map(roundFloat);

  return {
    domain: [domainMin, domainMax],
    ticks,
    scale,
    isLogActive: false,
    formatTick: formatAxisNumber,
  };
}

/**
 * Chronological Time-Series X-axis powered by `d3-scale` (`scaleTime`) and `d3-time`.
 */
export function computeSmartTimeAxis(
  timestamps: number[],
  range: [number, number],
  isTimeOnly = false,
  paddingRatio = 0.05,
  targetTickCount = 5,
): SmartTimeAxisResult {
  const valid = timestamps.filter((t) => Number.isFinite(t));
  const [extMin, extMax] = extent(valid);
  const minTs = extMin ?? Date.now();
  const maxTs = extMax ?? minTs + 86_400_000;
  const span = Math.max(1, maxTs - minTs);
  const pad = span * Math.min(0.12, Math.max(0.02, paddingRatio));

  const domain: [Date, Date] = [new Date(minTs - pad), new Date(maxTs + pad)];
  const scale = scaleTime().domain(domain).range(range);

  const dayMs = 86_400_000;
  let interval = null;
  if (isTimeOnly || span < dayMs * 2) {
    interval = timeHour.every(
      Math.max(1, Math.round(span / (3_600_000 * targetTickCount))),
    );
  } else if (span <= dayMs * 45) {
    interval = timeDay.every(
      Math.max(1, Math.round(span / (dayMs * targetTickCount))),
    );
  } else if (span <= dayMs * 540) {
    interval = timeMonth.every(
      Math.max(1, Math.round(span / (dayMs * 30 * targetTickCount))),
    );
  } else {
    interval = timeYear.every(1);
  }

  let ticks: Date[] = interval ? scale.ticks(interval) : scale.ticks(targetTickCount);
  if (ticks.length < 2) {
    ticks = scale.ticks(targetTickCount);
  }

  const formatTick = (date: Date): string => {
    if (isTimeOnly) {
      return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
    }
    if (span <= dayMs * 90) {
      return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
    }
    if (span <= dayMs * 730) {
      return date.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' });
    }
    return String(date.getFullYear());
  };

  return { domain, ticks, scale, formatTick };
}

export function createCategoryBandScale(
  categories: string[],
  range: [number, number],
  paddingInner = 0.24,
  paddingOuter = 0.14,
): ScaleBand<string> {
  return scaleBand<string>()
    .domain(categories)
    .range(range)
    .paddingInner(paddingInner)
    .paddingOuter(paddingOuter);
}

export function createCategoryPointScale(
  categories: string[],
  range: [number, number],
  padding = 0.35,
): ScalePoint<string> {
  return scalePoint<string>().domain(categories).range(range).padding(padding);
}
