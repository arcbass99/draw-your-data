import { COLOR_PALETTES } from '@/presets/palettes';
import {
  isDarkHexColor,
  type CanvasLayoutMode,
  type ChartConfig,
  type Dataset,
  type ProjectSchema,
} from '@/types/project';
import { renderRichSvgText } from '@/engine/typography/richTextSvg';
import { resolveEffectiveDataset } from '@/engine/stats/calculations';
import {
  BarChart,
  BoxPlotChart,
  ComboChart,
  LineAreaChart,
  PieDonutChart,
  ScatterChart,
  applyChartSort,
  getFontScaleMultiplier,
  type ChartInkPalette,
  type SlotBounds,
} from '@/engine/charts';
import { AnnotationLayer } from '@/components/stage/AnnotationLayer';

function computeSlotBounds(
  layoutMode: CanvasLayoutMode,
  width: number,
  height: number,
  padding: { top: number; right: number; bottom: number; left: number },
): SlotBounds[] {
  const innerX = padding.left;
  const innerY = padding.top;
  const innerW = Math.max(100, width - padding.left - padding.right);
  const innerH = Math.max(100, height - padding.top - padding.bottom);
  const gap = 36;

  if (layoutMode === '1x2') {
    const colW = (innerW - gap) / 2;
    // Keep side-by-side slots naturally landscape (~5:4 / 4:3) instead of tall narrow portrait
    const balancedH = Math.min(innerH, Math.round(colW * 0.84));
    const offsetY = innerY + Math.round((innerH - balancedH) / 2);
    return [
      { x: innerX, y: offsetY, width: colW, height: balancedH },
      { x: innerX + colW + gap, y: offsetY, width: colW, height: balancedH },
    ];
  }

  if (layoutMode === '2x2') {
    const colW = (innerW - gap) / 2;
    const rowH = (innerH - gap) / 2;
    return [
      { x: innerX, y: innerY, width: colW, height: rowH },
      { x: innerX + colW + gap, y: innerY, width: colW, height: rowH },
      { x: innerX, y: innerY + rowH + gap, width: colW, height: rowH },
      { x: innerX + colW + gap, y: innerY + rowH + gap, width: colW, height: rowH },
    ];
  }

  return [{ x: innerX, y: innerY, width: innerW, height: innerH }];
}

function hasAnyNumericData(dataset: Dataset, yColIds: string[]): boolean {
  const treatNullAsZero = dataset.options.missingValuePolicy === 'zero';
  for (const row of dataset.rows) {
    for (const colId of yColIds) {
      const val = row[colId];
      if (typeof val === 'number' && Number.isFinite(val)) return true;
      if (treatNullAsZero && (val === null || val === undefined || val === '')) return true;
    }
  }
  return false;
}

interface SlotContainerProps {
  chart: ChartConfig;
  rawDataset: Dataset;
  effectiveDataset: Dataset;
  bounds: SlotBounds;
  isSelected: boolean;
  isMultiChart: boolean;
  ink: ChartInkPalette;
  onSelectChart: (chartId: string) => void;
}

function ChartSlot({
  chart,
  rawDataset,
  effectiveDataset,
  bounds,
  isSelected,
  isMultiChart,
  ink,
  onSelectChart,
}: SlotContainerProps) {
  const palette = COLOR_PALETTES[chart.style.palette]?.colors ?? ['#2563EB', '#F97316'];
  // BoxPlot needs the raw individual observations to compute true quartiles & outliers
  const baseDataset = chart.type === 'box-plot' ? rawDataset : effectiveDataset;
  const activeDataset =
    chart.type === 'box-plot' ? baseDataset : applyChartSort(baseDataset, chart);
  const fontScale = getFontScaleMultiplier(chart.style.fontScale);
  const hasPlotData =
    activeDataset.rows.length > 0 && hasAnyNumericData(activeDataset, chart.mapping.yColumnIds);

  const isBar =
    chart.type === 'bar-vertical' ||
    chart.type === 'bar-horizontal' ||
    chart.type === 'grouped-bar' ||
    chart.type === 'stacked-bar';
  const isLineOrArea = chart.type === 'line' || chart.type === 'area';
  const isCircular = chart.type === 'pie' || chart.type === 'donut';
  const sourceNote = chart.sourceNote?.trim() ?? '';
  const chartBounds: SlotBounds = sourceNote
    ? { ...bounds, height: Math.max(100, bounds.height - 22) }
    : bounds;

  return (
    <g
      data-chart-slot={chart.slotIndex}
      onClick={() => onSelectChart(chart.id)}
      style={{ cursor: isMultiChart ? 'pointer' : 'default' }}
    >
      {isMultiChart ? (
        <rect
          data-editor-only={isSelected ? 'true' : undefined}
          x={bounds.x - 10}
          y={bounds.y - 10}
          width={bounds.width + 20}
          height={bounds.height + 20}
          rx={12}
          fill="none"
          stroke={isSelected ? '#2563EB' : ink.grid}
          strokeWidth={isSelected ? 2.5 : 1.25}
          strokeDasharray={isSelected ? undefined : '6 4'}
        />
      ) : null}

      {/* Title & Subtitle with Pure SVG <tspan> scientific notation */}
      <text
        x={bounds.x + 8}
        y={bounds.y + 24}
        fill={ink.primary}
        fontSize={Math.round((isMultiChart ? 21 : 26) * fontScale * 10) / 10}
        fontWeight={700}
        fontFamily={chart.style.fontFamily}
      >
        {renderRichSvgText(chart.title || 'Judul Grafik')}
      </text>
      {chart.subtitle ? (
        <text
          x={bounds.x + 8}
          y={bounds.y + 48}
          fill={ink.muted}
          fontSize={Math.round((isMultiChart ? 13.5 : 15) * fontScale * 10) / 10}
          fontWeight={400}
          fontFamily={chart.style.fontFamily}
        >
          {renderRichSvgText(chart.subtitle)}
        </text>
      ) : null}

      {!hasPlotData ? (
        <g>
          <rect
            x={bounds.x + 64}
            y={bounds.y + 72}
            width={Math.max(80, bounds.width - 96)}
            height={Math.max(60, bounds.height - 120)}
            rx={12}
            fill="none"
            stroke={ink.grid}
            strokeWidth={1.5}
            strokeDasharray="8 6"
          />
          <text
            x={bounds.x + bounds.width / 2}
            y={bounds.y + bounds.height / 2}
            textAnchor="middle"
            fill={ink.muted}
            fontSize={17}
            fontWeight={500}
            fontFamily={chart.style.fontFamily}
          >
            Masukkan angka pada tab Data untuk melihat grafik
          </text>
        </g>
      ) : isBar ? (
        <BarChart
          chart={chart}
          dataset={activeDataset}
          bounds={chartBounds}
          palette={palette}
          ink={ink}
          isMultiChart={isMultiChart}
        />
      ) : isLineOrArea ? (
        <LineAreaChart
          chart={chart}
          dataset={activeDataset}
          bounds={chartBounds}
          palette={palette}
          ink={ink}
          isMultiChart={isMultiChart}
        />
      ) : isCircular ? (
        <PieDonutChart
          chart={chart}
          dataset={activeDataset}
          bounds={chartBounds}
          palette={palette}
          ink={ink}
          isMultiChart={isMultiChart}
        />
      ) : chart.type === 'box-plot' ? (
        <BoxPlotChart
          chart={chart}
          dataset={activeDataset}
          bounds={chartBounds}
          palette={palette}
          ink={ink}
          isMultiChart={isMultiChart}
        />
      ) : chart.type === 'combo' ? (
        <ComboChart
          chart={chart}
          dataset={activeDataset}
          bounds={chartBounds}
          palette={palette}
          ink={ink}
          isMultiChart={isMultiChart}
        />
      ) : (
        <ScatterChart
          chart={chart}
          dataset={activeDataset}
          bounds={chartBounds}
          palette={palette}
          ink={ink}
          isMultiChart={isMultiChart}
        />
      )}

      {sourceNote ? (
        <text
          data-chart-source="true"
          x={bounds.x + 8}
          y={bounds.y + bounds.height - 4}
          fill={ink.muted}
          fontSize={Math.round(11.5 * fontScale * 10) / 10}
          fontStyle="italic"
          fontFamily={chart.style.fontFamily}
        >
          {renderRichSvgText(sourceNote)}
        </text>
      ) : null}
    </g>
  );
}

export interface ChartRootProps {
  project: ProjectSchema;
  activeChartId: string | null;
  onSelectChart: (chartId: string) => void;
}

/**
 * Unified exportable root SVG container (`#imd-export-root`).
 * Guarantees 1:1 visual parity across live preview, PNG, SVG, and PDF exports.
 */
export function ChartRoot({ project, activeChartId, onSelectChart }: ChartRootProps) {
  const { canvas, charts, dataset, annotations } = project;
  const effectiveDataset = resolveEffectiveDataset(dataset);
  const isDarkCanvas =
    canvas.background.type === 'solid' && isDarkHexColor(canvas.background.color);

  const ink: ChartInkPalette = {
    primary: isDarkCanvas ? '#F8FAFC' : '#0F172A',
    muted: isDarkCanvas ? '#94A3B8' : '#475569',
    grid: isDarkCanvas ? '#334155' : '#E2E8F0',
    axis: isDarkCanvas ? '#64748B' : '#475569',
    markerStroke: isDarkCanvas ? '#0F172A' : '#FFFFFF',
  };

  const slotBounds = computeSlotBounds(
    canvas.layoutMode,
    canvas.width,
    canvas.height,
    canvas.padding,
  );
  const isMultiChart = canvas.layoutMode !== 'single';

  return (
    <svg
      id="imd-export-root"
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${canvas.width} ${canvas.height}`}
      className="block h-full w-full select-none"
      role="img"
      aria-label={`Kanvas grafik ${project.meta.name}`}
    >
      {canvas.background.type === 'solid' ? (
        <rect
          id="imd-canvas-bg"
          x={0}
          y={0}
          width={canvas.width}
          height={canvas.height}
          fill={canvas.background.color}
        />
      ) : null}

      {slotBounds.map((bounds, idx) => {
        const chart = charts[idx];
        if (!chart) return null;
        return (
          <ChartSlot
            key={chart.id}
            chart={chart}
            rawDataset={dataset}
            effectiveDataset={effectiveDataset}
            bounds={bounds}
            isSelected={chart.id === activeChartId}
            isMultiChart={isMultiChart}
            ink={ink}
            onSelectChart={onSelectChart}
          />
        );
      })}

      <AnnotationLayer annotations={annotations} inkColor={ink.primary} />
    </svg>
  );
}
