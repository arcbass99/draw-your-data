import {
  computeSmartNumericAxis,
  createCategoryBandScale,
} from '@/engine/scaling/smartAxis';
import {
  computeBoxPlotGroups,
  computeSummaryStats,
  extractChartNumericValues,
} from '@/engine/stats/calculations';
import { renderRichSvgText } from '@/engine/typography/richTextSvg';
import {
  AxisTickLabel,
  computeXAxisBottomMargin,
} from '@/engine/typography/axisLabelWrap';
import {
  ReferenceLinesLayer,
  SummaryStatsBox,
} from '@/engine/charts/AnalysisOverlays';
import { getFontScaleMultiplier, type ChartRendererProps } from '@/engine/charts/types';

/**
 * Pure React + D3 Box-and-Whisker Plot renderer.
 * Displays Q1–Q3 IQR box, bold median line, mean diamond, Tukey 1.5×IQR whiskers, and outliers.
 */
export function BoxPlotChart({
  chart,
  dataset,
  bounds,
  palette,
  ink,
  isMultiChart,
}: ChartRendererProps) {
  const groups = computeBoxPlotGroups(dataset, chart);
  const headerH = chart.subtitle ? 64 : 40;
  const leftMargin = 82;
  const rightMargin = 28;
  const labels = groups.map((g) => g.label);
  const approxSlotW =
    Math.max(80, bounds.width - leftMargin - rightMargin) / Math.max(1, groups.length);
  const bottomMargin = computeXAxisBottomMargin(
    labels,
    chart.scales.x.tickRotation,
    chart.scales.x.wrapLabels,
    approxSlotW,
  );

  const plotLeft = bounds.x + leftMargin;
  const plotTop = bounds.y + headerH;
  const plotRight = bounds.x + bounds.width - rightMargin;
  const plotBottom = bounds.y + bounds.height - bottomMargin;
  const plotW = Math.max(80, plotRight - plotLeft);
  const plotH = Math.max(60, plotBottom - plotTop);

  if (groups.length === 0) {
    return (
      <g data-chart-type="box-plot" fontFamily={chart.style.fontFamily}>
        <text
          x={plotLeft + plotW / 2}
          y={plotTop + plotH / 2}
          textAnchor="middle"
          fill={ink.muted}
          fontSize={16}
        >
          Masukkan minimal 2 nilai numerik per kelompok untuk Box Plot
        </text>
      </g>
    );
  }

  const allValues: number[] = [];
  for (const g of groups) {
    allValues.push(g.min, g.max, g.whiskerLow, g.whiskerHigh, ...g.outliers);
  }
  if (chart.scales.y.mode !== 'manual') {
    for (const ref of chart.analysis.referenceLines) {
      if (ref.axis === 'y' && Number.isFinite(ref.value)) {
        allValues.push(ref.value);
      }
    }
  }

  const yAxis = computeSmartNumericAxis({
    values: allValues,
    range: [plotBottom, plotTop],
    mode: chart.scales.y.mode,
    defaultAutoMode: 'auto-fit',
    paddingRatio: chart.scales.y.paddingRatio,
    min: chart.scales.y.min,
    max: chart.scales.y.max,
    step: chart.scales.y.step,
    isLog: chart.scales.y.isLog,
    targetTickCount: isMultiChart ? 4 : 6,
  });

  const groupKeys = groups.map((g) => g.id);
  const xBand = createCategoryBandScale(groupKeys, [plotLeft, plotRight], 0.36, 0.2);
  const boxW = Math.min(72, Math.max(18, xBand.bandwidth() * 0.72));
  const capW = boxW * 0.55;

  const summaryStats = chart.analysis.summaryBox.enabled
    ? computeSummaryStats(extractChartNumericValues(dataset, chart))
    : null;

  const fs = getFontScaleMultiplier(chart.style.fontScale);
  const fontSizeAxis = Math.round((isMultiChart ? 12 : 13.5) * fs * 10) / 10;
  const fontSizeTitle = Math.round((isMultiChart ? 13 : 15) * fs * 10) / 10;

  return (
    <g data-chart-type="box-plot" fontFamily={chart.style.fontFamily}>
      {chart.style.showGrid
        ? yAxis.ticks.map((tick) => {
            const gy = yAxis.scale(tick);
            return (
              <line
                key={`gy-${tick}`}
                x1={plotLeft}
                y1={gy}
                x2={plotRight}
                y2={gy}
                stroke={ink.grid}
                strokeWidth={1}
                strokeDasharray={chart.style.preset === 'academic' ? undefined : '4 4'}
              />
            );
          })
        : null}

      <line x1={plotLeft} y1={plotTop} x2={plotLeft} y2={plotBottom} stroke={ink.axis} strokeWidth={1.5} />
      <line x1={plotLeft} y1={plotBottom} x2={plotRight} y2={plotBottom} stroke={ink.axis} strokeWidth={1.5} />

      {yAxis.ticks.map((tick) => {
        const gy = yAxis.scale(tick);
        return (
          <g key={`yt-${tick}`} data-y-tick={tick}>
            {chart.style.showTickMarks ? (
              <line x1={plotLeft - 6} y1={gy} x2={plotLeft} y2={gy} stroke={ink.axis} strokeWidth={1.5} />
            ) : null}
            <text x={plotLeft - 12} y={gy + 4.5} textAnchor="end" fill={ink.muted} fontSize={fontSizeAxis}>
              {yAxis.formatTick(tick)}
            </text>
          </g>
        );
      })}

      <ReferenceLinesLayer
        lines={chart.analysis.referenceLines}
        yScale={yAxis.scale}
        xIndexToPx={(oneBased) => {
          const idx = Math.round(oneBased) - 1;
          const key = groupKeys[idx];
          if (!key) return undefined;
          const bx = xBand(key);
          return bx !== undefined ? bx + xBand.bandwidth() / 2 : undefined;
        }}
        plotLeft={plotLeft}
        plotRight={plotRight}
        plotTop={plotTop}
        plotBottom={plotBottom}
        ink={ink}
        fontFamily={chart.style.fontFamily}
      />

      {groups.map((g) => {
        const cx = (xBand(g.id) ?? plotLeft) + xBand.bandwidth() / 2;
        const color =
          chart.style.seriesColors?.[g.id] ??
          chart.style.seriesColors?.[g.label] ??
          palette[g.colorIndex % palette.length];
        const safeVal = (v: number) => (yAxis.isLogActive ? Math.max(yAxis.domain[0], v) : v);
        const yWhiskerLow = yAxis.scale(safeVal(g.whiskerLow));
        const yWhiskerHigh = yAxis.scale(safeVal(g.whiskerHigh));
        const yQ1 = yAxis.scale(safeVal(g.q1));
        const yQ3 = yAxis.scale(safeVal(g.q3));
        const yMedian = yAxis.scale(safeVal(g.median));
        const yMean = yAxis.scale(safeVal(g.mean));
        const boxTop = Math.min(yQ1, yQ3);
        const boxH = Math.max(2, Math.abs(yQ1 - yQ3));
        const maxChars = Math.max(8, Math.floor((xBand.step() * 0.92) / 7.8));

        return (
          <g key={g.id} data-boxplot-group={g.label}>
            {/* Whisker vertical stems */}
            <line
              x1={cx}
              y1={yWhiskerHigh}
              x2={cx}
              y2={boxTop}
              stroke={color}
              strokeWidth={1.75}
            />
            <line
              x1={cx}
              y1={boxTop + boxH}
              x2={cx}
              y2={yWhiskerLow}
              stroke={color}
              strokeWidth={1.75}
            />

            {/* Whisker caps */}
            <line
              x1={cx - capW / 2}
              y1={yWhiskerHigh}
              x2={cx + capW / 2}
              y2={yWhiskerHigh}
              stroke={color}
              strokeWidth={1.75}
            />
            <line
              x1={cx - capW / 2}
              y1={yWhiskerLow}
              x2={cx + capW / 2}
              y2={yWhiskerLow}
              stroke={color}
              strokeWidth={1.75}
            />

            {/* IQR Box */}
            <rect
              data-tooltip={`${g.label} (n=${g.n}) · Med=${g.median.toFixed(2)}, Q1=${g.q1.toFixed(2)}, Q3=${g.q3.toFixed(2)}`}
              x={cx - boxW / 2}
              y={boxTop}
              width={boxW}
              height={boxH}
              rx={Math.min(4, chart.style.cornerRadius)}
              fill={color}
              fillOpacity={0.28}
              stroke={color}
              strokeWidth={2}
            />

            {/* Median line */}
            <line
              x1={cx - boxW / 2}
              y1={yMedian}
              x2={cx + boxW / 2}
              y2={yMedian}
              stroke={color}
              strokeWidth={3}
            />

            {/* Mean diamond marker */}
            <polygon
              points={`${cx},${yMean - 4.5} ${cx + 4.5},${yMean} ${cx},${yMean + 4.5} ${cx - 4.5},${yMean}`}
              fill={ink.markerStroke}
              stroke={color}
              strokeWidth={1.75}
            />

            {/* Outliers */}
            {g.outliers.map((outVal, outIdx) => (
              <circle
                key={outIdx}
                cx={cx}
                cy={yAxis.scale(safeVal(outVal))}
                r={3.75}
                fill="none"
                stroke={color}
                strokeWidth={1.75}
              />
            ))}

            {chart.style.dataLabels.enabled ? (
              <text
                x={cx + boxW / 2 + 6}
                y={yMedian + 4}
                textAnchor="start"
                fill={ink.primary}
                fontSize={11.5}
                fontWeight={600}
              >
                {g.median.toFixed(chart.style.dataLabels.decimals)}
              </text>
            ) : null}

            {/* X Tick & Group Label */}
            {chart.style.showTickMarks ? (
              <line x1={cx} y1={plotBottom} x2={cx} y2={plotBottom + 6} stroke={ink.axis} strokeWidth={1.5} />
            ) : null}
            <AxisTickLabel
              x={cx}
              y={plotBottom + (chart.scales.x.tickRotation === 0 ? 22 : 16)}
              label={g.label}
              rotation={chart.scales.x.tickRotation}
              wrapLabels={chart.scales.x.wrapLabels}
              maxCharsPerLine={maxChars}
              fill={ink.muted}
              fontSize={fontSizeAxis}
              fontFamily={chart.style.fontFamily}
            />
          </g>
        );
      })}

      <SummaryStatsBox
        stats={summaryStats}
        enabled={chart.analysis.summaryBox.enabled}
        position={chart.analysis.summaryBox.position}
        plotLeft={plotLeft}
        plotRight={plotRight}
        plotTop={plotTop}
        plotBottom={plotBottom}
        ink={ink}
        fontFamily={chart.style.fontFamily}
      />

      <text
        x={plotLeft + plotW / 2}
        y={bounds.y + bounds.height - 10}
        textAnchor="middle"
        fill={ink.muted}
        fontSize={fontSizeTitle}
        fontWeight={600}
      >
        {renderRichSvgText(chart.scales.x.label)}
      </text>
      <text
        transform={`translate(${bounds.x + 18}, ${plotTop + plotH / 2}) rotate(-90)`}
        textAnchor="middle"
        fill={ink.muted}
        fontSize={fontSizeTitle}
        fontWeight={600}
      >
        {renderRichSvgText(chart.scales.y.label)}
      </text>
    </g>
  );
}
