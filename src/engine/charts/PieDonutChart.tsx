import { arc as d3Arc, pie as d3Pie } from 'd3-shape';
import {
  computeSummaryStats,
  extractChartNumericValues,
} from '@/engine/stats/calculations';
import { ChartLegend } from '@/engine/charts/ChartLegend';
import { SummaryStatsBox } from '@/engine/charts/AnalysisOverlays';
import { getFontScaleMultiplier, type ChartRendererProps } from '@/engine/charts/types';

/**
 * Pure React + D3 Pie & Donut Chart renderer (`d3-shape` `pie()` & `arc()`).
 * Includes inline negative-value validation guard and percentage/value labels.
 */
export function PieDonutChart({
  chart,
  dataset,
  bounds,
  palette,
  ink,
}: ChartRendererProps) {
  const xColId = chart.mapping.xColumnId;
  const firstY = chart.mapping.yColumnIds[0];

  let negativeCount = 0;
  const items = dataset.rows
    .map((row, idx) => {
      const raw = row[firstY];
      const val = typeof raw === 'number' && Number.isFinite(raw) ? raw : 0;
      if (val < 0) negativeCount += 1;
      return {
        label: xColId ? String(row[xColId] ?? `#${idx + 1}`) : `#${idx + 1}`,
        value: val,
      };
    })
    .filter((d) => d.value > 0);

  const showLegend = chart.style.legendPosition !== 'none' && items.length > 1;
  const headerH = (chart.subtitle ? 68 : 44) + (showLegend ? 26 : 0);
  const availW = bounds.width - 40;
  const availH = bounds.height - headerH - 24;
  const cx = bounds.x + bounds.width / 2;
  const cy = bounds.y + headerH + availH / 2;
  const radius = Math.max(40, Math.min(availW, availH) * 0.41);
  const innerRadius = chart.type === 'donut' ? radius * 0.56 : 0;

  if (items.length === 0) {
    return (
      <g data-chart-type={chart.type} fontFamily={chart.style.fontFamily}>
        <text
          x={cx}
          y={cy}
          textAnchor="middle"
          fill="#DC2626"
          fontSize={16}
          fontWeight={600}
        >
          {negativeCount > 0
            ? 'Pie / Donut memerlukan nilai positif (> 0).'
            : 'Tidak ada nilai positif untuk ditampilkan.'}
        </text>
      </g>
    );
  }

  const total = items.reduce((sum, item) => sum + item.value, 0) || 1;
  const pieGen = d3Pie<{ label: string; value: number }>()
    .value((d) => d.value)
    .sort(null);
  const arcGen = d3Arc<{ label: string; value: number } & { startAngle: number; endAngle: number }>()
    .innerRadius(innerRadius)
    .outerRadius(radius);

  const arcs = pieGen(items);
  const summaryStats = chart.analysis.summaryBox.enabled
    ? computeSummaryStats(extractChartNumericValues(dataset, chart))
    : null;

  const fs = getFontScaleMultiplier(chart.style.fontScale);
  const sliceColor = (label: string, idx: number) =>
    chart.style.seriesColors?.[label] ?? palette[idx % palette.length];
  const rawHighlight = chart.style.highlightedCategory?.trim() || null;
  const activeHighlight =
    rawHighlight && items.some((it) => it.label === rawHighlight) ? rawHighlight : null;

  const legendSeries = items.map((item, idx) => ({
    id: `slice-${idx}`,
    name: item.label,
    color: sliceColor(item.label, idx),
  }));

  return (
    <g data-chart-type={chart.type} fontFamily={chart.style.fontFamily}>
      <ChartLegend
        series={legendSeries}
        position={chart.style.legendPosition}
        x={bounds.x + 20}
        y={bounds.y + (chart.subtitle ? 58 : 34)}
        width={Math.max(80, bounds.width - 40)}
        inkColor={ink.primary}
        fontFamily={chart.style.fontFamily}
        fontScale={fs}
      />
      <g transform={`translate(${cx}, ${cy})`}>
        {arcs.map((slice, idx) => {
          const arcInput = {
            ...slice.data,
            startAngle: slice.startAngle,
            endAngle: slice.endAngle,
          };
          const d = arcGen(arcInput);
          const [lx, ly] = arcGen.centroid(arcInput);
          const pct = ((slice.data.value / total) * 100).toFixed(chart.style.dataLabels.decimals);
          const valStr = slice.data.value.toFixed(chart.style.dataLabels.decimals);
          const isFocused = activeHighlight ? slice.data.label === activeHighlight : false;
          const hlState = activeHighlight ? (isFocused ? 'focused' : 'dimmed') : undefined;
          const sliceOpacity = activeHighlight ? (isFocused ? 1 : 0.25) : 1;
          const midAngle = (slice.startAngle + slice.endAngle) / 2 - Math.PI / 2;
          const popOffset = isFocused ? 6 : 0;
          const tx = popOffset ? Math.cos(midAngle) * popOffset : 0;
          const ty = popOffset ? Math.sin(midAngle) * popOffset : 0;

          return (
            <g
              key={`${slice.data.label}-${idx}`}
              transform={popOffset ? `translate(${tx.toFixed(1)}, ${ty.toFixed(1)})` : undefined}
            >
              <path
                data-highlight-state={hlState}
                data-tooltip={`${slice.data.label}: ${valStr} (${pct}%)`}
                d={d ?? undefined}
                fill={sliceColor(slice.data.label, idx)}
                fillOpacity={sliceOpacity}
                stroke={ink.markerStroke}
                strokeWidth={2}
              />
              {chart.style.dataLabels.enabled && slice.endAngle - slice.startAngle > 0.24 ? (
                <text
                  x={lx}
                  y={ly + 4}
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fillOpacity={activeHighlight ? (isFocused ? 1 : 0.5) : 1}
                  fontSize={Math.round(12 * fs * 10) / 10}
                  fontWeight={700}
                >
                  {chart.style.dataLabels.showPercentage
                    ? `${pct}%`
                    : `${slice.data.label} (${valStr})`}
                </text>
              ) : null}
            </g>
          );
        })}

        {chart.type === 'donut' ? (
          <g>
            <text
              x={0}
              y={-2}
              textAnchor="middle"
              fill={ink.muted}
              fontSize={12}
              fontWeight={500}
            >
              Total
            </text>
            <text
              x={0}
              y={18}
              textAnchor="middle"
              fill={ink.primary}
              fontSize={18}
              fontWeight={700}
            >
              {total.toFixed(chart.style.dataLabels.decimals)}
            </text>
          </g>
        ) : null}
      </g>

      {negativeCount > 0 ? (
        <text
          x={bounds.x + 12}
          y={bounds.y + bounds.height - 10}
          fill="#DC2626"
          fontSize={11.5}
          fontWeight={600}
        >
          Catatan: {negativeCount} nilai negatif diabaikan pada grafik {chart.type}.
        </text>
      ) : null}

      <SummaryStatsBox
        stats={summaryStats}
        enabled={chart.analysis.summaryBox.enabled}
        position={chart.analysis.summaryBox.position}
        plotLeft={bounds.x + 16}
        plotRight={bounds.x + bounds.width - 16}
        plotTop={bounds.y + headerH}
        plotBottom={bounds.y + bounds.height - 16}
        ink={ink}
        fontFamily={chart.style.fontFamily}
      />
    </g>
  );
}
