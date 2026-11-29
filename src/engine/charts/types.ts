import type { ChartConfig, ChartFontScale, Dataset } from '@/types/project';

export interface SlotBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ChartInkPalette {
  primary: string;
  muted: string;
  grid: string;
  axis: string;
  markerStroke: string;
}

export interface ChartRendererProps {
  chart: ChartConfig;
  dataset: Dataset;
  bounds: SlotBounds;
  palette: string[];
  ink: ChartInkPalette;
  isMultiChart: boolean;
}

export interface SeriesDescriptor {
  id: string;
  name: string;
  color: string;
}

export function getFontScaleMultiplier(scale?: ChartFontScale): number {
  if (scale === 'sm') return 0.88;
  if (scale === 'lg') return 1.15;
  return 1;
}

/**
 * Non-destructive chart-level row sort by primary Y series.
 * Missing/non-numeric rows always stay at the end; `'none'` preserves exact original order.
 */
export function applyChartSort(dataset: Dataset, chart: ChartConfig): Dataset {
  const order = chart.sortOrder ?? 'none';
  const primaryY = chart.mapping.yColumnIds[0];
  if (order === 'none' || !primaryY || dataset.rows.length <= 1) {
    return dataset;
  }

  const indexed = dataset.rows.map((row, idx) => ({ row, idx }));
  indexed.sort((a, b) => {
    const va = a.row[primaryY];
    const vb = b.row[primaryY];
    const aNum = typeof va === 'number' && Number.isFinite(va) ? va : null;
    const bNum = typeof vb === 'number' && Number.isFinite(vb) ? vb : null;
    if (aNum === null && bNum === null) return a.idx - b.idx;
    if (aNum === null) return 1;
    if (bNum === null) return -1;
    if (aNum === bNum) return a.idx - b.idx;
    return order === 'asc' ? aNum - bNum : bNum - aNum;
  });

  return {
    ...dataset,
    rows: indexed.map((entry) => entry.row),
  };
}

export function getMappedSeries(
  chart: ChartConfig,
  dataset: Dataset,
  palette: string[],
): SeriesDescriptor[] {
  const overrides = chart.style.seriesColors;
  return chart.mapping.yColumnIds
    .map((id, idx) => {
      const col = dataset.columns.find((c) => c.id === id);
      if (!col) return null;
      return {
        id: col.id,
        name: col.name,
        color: overrides?.[col.id] ?? palette[idx % palette.length],
      };
    })
    .filter((s): s is SeriesDescriptor => s !== null);
}

/**
 * Generates an SVG path for a bar with rounded outer corners only (flat on baseline).
 */
export function buildRoundedBarPath(
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  orientation: 'up' | 'down' | 'right' | 'left',
): string {
  const w = Math.max(0, width);
  const h = Math.max(0, height);
  const r = Math.min(Math.max(0, radius), w / 2, h / 2);

  if (r <= 0.1) {
    return `M ${x} ${y} H ${x + w} V ${y + h} H ${x} Z`;
  }

  if (orientation === 'up') {
    return [
      `M ${x} ${y + h}`,
      `V ${y + r}`,
      `Q ${x} ${y} ${x + r} ${y}`,
      `H ${x + w - r}`,
      `Q ${x + w} ${y} ${x + w} ${y + r}`,
      `V ${y + h}`,
      'Z',
    ].join(' ');
  }

  if (orientation === 'down') {
    return [
      `M ${x} ${y}`,
      `H ${x + w}`,
      `V ${y + h - r}`,
      `Q ${x + w} ${y + h} ${x + w - r} ${y + h}`,
      `H ${x + r}`,
      `Q ${x} ${y + h} ${x} ${y + h - r}`,
      'Z',
    ].join(' ');
  }

  if (orientation === 'right') {
    return [
      `M ${x} ${y}`,
      `H ${x + w - r}`,
      `Q ${x + w} ${y} ${x + w} ${y + r}`,
      `V ${y + h - r}`,
      `Q ${x + w} ${y + h} ${x + w - r} ${y + h}`,
      `H ${x}`,
      'Z',
    ].join(' ');
  }

  // left
  return [
    `M ${x + w} ${y}`,
    `H ${x + r}`,
    `Q ${x} ${y} ${x} ${y + r}`,
    `V ${y + h - r}`,
    `Q ${x} ${y + h} ${x + r} ${y + h}`,
    `H ${x + w}`,
    'Z',
  ].join(' ');
}
