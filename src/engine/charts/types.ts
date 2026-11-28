import type { ChartConfig, Dataset } from '@/types/project';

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

export function getMappedSeries(
  chart: ChartConfig,
  dataset: Dataset,
  palette: string[],
): SeriesDescriptor[] {
  return chart.mapping.yColumnIds
    .map((id, idx) => {
      const col = dataset.columns.find((c) => c.id === id);
      if (!col) return null;
      return {
        id: col.id,
        name: col.name,
        color: palette[idx % palette.length],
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
