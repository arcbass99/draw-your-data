import { computeSmartNumericAxis } from '@/engine/scaling/smartAxis';
import {
  computeLinearRegression,
  computeSummaryStats,
  extractChartNumericValues,
  findLinkedErrorColumn,
} from '@/engine/stats/calculations';
import { SVG_POINT_SOFT_LIMIT } from '@/engine/stats/validation';
import { renderRichSvgText } from '@/engine/typography/richTextSvg';
import {
  AxisTickLabel,
  computeXAxisBottomMargin,
} from '@/engine/typography/axisLabelWrap';
import { ChartLegend } from '@/engine/charts/ChartLegend';
import {
  ErrorBarsLayer,
  ReferenceLinesLayer,
  RegressionLayer,
  SummaryStatsBox,
  type ErrorBarDatum,
} from '@/engine/charts/AnalysisOverlays';
import {
  getFontScaleMultiplier,
  getMappedSeries,
  type ChartRendererProps,
} from '@/engine/charts/types';

/**
 * Pure React + D3 Scatter / Dot Plot renderer with:
 * - Soft-limit SVG performance guardrail (> 2,000 points)
 * - Error Bars (SD/SEM)
 * - Linear Regression (y = mx + c, R²)
 * - Log Scale, Reference Lines, and Auto-Summary Box
 */
export function ScatterChart({
  chart,
  dataset,
  bounds,
  palette,
  ink,
  isMultiChart,
}: ChartRendererProps) {
  const series = getMappedSeries(chart, dataset, palette);
  const xColId = chart.mapping.xColumnId;
  const showLegend = chart.style.legendPosition !== 'none' && series.length > 1;

  const headerH = (chart.subtitle ? 64 : 40) + (showLegend ? 26 : 0);
  const leftMargin = 82;
  const rightMargin = 28;
  const bottomMargin = computeXAxisBottomMargin(
    ['0', '100'],
    chart.scales.x.tickRotation,
    false,
    80,
  );

  const plotLeft = bounds.x + leftMargin;
  const plotTop = bounds.y + headerH;
  const plotRight = bounds.x + bounds.width - rightMargin;
  const plotBottom = bounds.y + bounds.height - bottomMargin;
  const plotW = Math.max(80, plotRight - plotLeft);
  const plotH = Math.max(60, plotBottom - plotTop);

  const xValues: number[] = [];
  const yValues: number[] = [];
  const primaryPairs: [number, number][] = [];

  // Enforce SVG soft-limit performance guardrail cleanly
  const maxRowsPerSeries = Math.max(
    1,
    Math.floor(SVG_POINT_SOFT_LIMIT / Math.max(1, series.length)),
  );
  const isTruncated = dataset.rows.length * series.length > SVG_POINT_SOFT_LIMIT;
  const rowsToPlot = isTruncated
    ? dataset.rows.slice(0, maxRowsPerSeries)
    : dataset.rows;

  rowsToPlot.forEach((row, idx) => {
    const rawX = xColId ? row[xColId] : idx + 1;
    const valX = typeof rawX === 'number' && Number.isFinite(rawX) ? rawX : idx + 1;
    xValues.push(valX);

    series.forEach((s, sIdx) => {
      const valY = row[s.id];
      if (typeof valY !== 'number' || !Number.isFinite(valY)) return;
      yValues.push(valY);

      if (chart.analysis.showErrorBars) {
        const errCol = findLinkedErrorColumn(dataset, s.id);
        const errVal = errCol ? row[errCol.id] : null;
        if (typeof errVal === 'number' && Number.isFinite(errVal) && errVal > 0) {
          yValues.push(valY - errVal, valY + errVal);
        }
      }

      if (sIdx === 0) {
        primaryPairs.push([valX, valY]);
      }
    });
  });

  if (chart.scales.y.mode !== 'manual') {
    for (const ref of chart.analysis.referenceLines) {
      if (ref.axis === 'y' && Number.isFinite(ref.value)) {
        yValues.push(ref.value);
      }
    }
  }
  if (chart.scales.x.mode !== 'manual') {
    for (const ref of chart.analysis.referenceLines) {
      if (ref.axis === 'x' && Number.isFinite(ref.value)) {
        xValues.push(ref.value);
      }
    }
  }

  const xAxis = computeSmartNumericAxis({
    values: xValues,
    range: [plotLeft, plotRight],
    mode: chart.scales.x.mode,
    defaultAutoMode: 'auto-fit',
    paddingRatio: chart.scales.x.paddingRatio,
    min: chart.scales.x.min,
    max: chart.scales.x.max,
    step: chart.scales.x.step,
    isLog: chart.scales.x.isLog,
    targetTickCount: isMultiChart ? 4 : 6,
  });

  const yAxis = computeSmartNumericAxis({
    values: yValues,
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

  const errorBars: ErrorBarDatum[] = [];
  if (chart.analysis.showErrorBars) {
    series.forEach((s) => {
      const errCol = findLinkedErrorColumn(dataset, s.id);
      if (!errCol) return;
      rowsToPlot.forEach((row, idx) => {
        const valY = row[s.id];
        const errVal = row[errCol.id];
        if (
          typeof valY !== 'number' ||
          !Number.isFinite(valY) ||
          typeof errVal !== 'number' ||
          !Number.isFinite(errVal) ||
          errVal <= 0
        ) {
          return;
        }
        if (yAxis.isLogActive && valY <= 0) return;
        const rawX = xColId ? row[xColId] : idx + 1;
        const valX = typeof rawX === 'number' && Number.isFinite(rawX) ? rawX : idx + 1;
        const lowVal = yAxis.isLogActive ? Math.max(yAxis.domain[0], valY - errVal) : valY - errVal;
        const highVal = valY + errVal;
        errorBars.push({
          key: `err-${s.id}-${idx}`,
          xPx: xAxis.scale(valX),
          yLowPx: yAxis.scale(lowVal),
          yHighPx: yAxis.scale(highVal),
          color: s.color,
        });
      });
    });
  }

  const regression = chart.analysis.regression.enabled
    ? computeLinearRegression(primaryPairs)
    : null;
  const regX1 = xAxis.domain[0];
  const regX2 = xAxis.domain[1];
  const regY1 = regression ? regression.predict(regX1) : 0;
  const regY2 = regression ? regression.predict(regX2) : 0;

  const summaryStats = chart.analysis.summaryBox.enabled
    ? computeSummaryStats(extractChartNumericValues(dataset, chart))
    : null;

  const fs = getFontScaleMultiplier(chart.style.fontScale);
  const fontSizeAxis = Math.round((isMultiChart ? 12 : 13.5) * fs * 10) / 10;
  const fontSizeTitle = Math.round((isMultiChart ? 13 : 15) * fs * 10) / 10;
  const fontSizeDataLabel = Math.round(11.5 * fs * 10) / 10;

  return (
    <g data-chart-type="scatter" fontFamily={chart.style.fontFamily}>
      <ChartLegend
        series={series}
        position={chart.style.legendPosition}
        x={plotLeft}
        y={bounds.y + (chart.subtitle ? 58 : 34)}
        width={plotW}
        inkColor={ink.primary}
        fontFamily={chart.style.fontFamily}
        fontScale={fs}
      />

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

      {xAxis.ticks.map((tick, idx) => {
        const gx = xAxis.scale(tick);
        return (
          <g key={`xt-${idx}-${tick}`}>
            {chart.style.showTickMarks ? (
              <line x1={gx} y1={plotBottom} x2={gx} y2={plotBottom + 6} stroke={ink.axis} strokeWidth={1.5} />
            ) : null}
            <AxisTickLabel
              x={gx}
              y={plotBottom + (chart.scales.x.tickRotation === 0 ? 22 : 16)}
              label={xAxis.formatTick(tick)}
              rotation={chart.scales.x.tickRotation}
              wrapLabels={false}
              maxCharsPerLine={14}
              fill={ink.muted}
              fontSize={fontSizeAxis}
              fontFamily={chart.style.fontFamily}
            />
          </g>
        );
      })}

      <ReferenceLinesLayer
        lines={chart.analysis.referenceLines}
        yScale={yAxis.scale}
        xScale={xAxis.scale}
        plotLeft={plotLeft}
        plotRight={plotRight}
        plotTop={plotTop}
        plotBottom={plotBottom}
        ink={ink}
        fontFamily={chart.style.fontFamily}
      />

      <ErrorBarsLayer bars={errorBars} />

      {series.map((s) => (
        <g key={s.id} data-series-id={s.id}>
          {rowsToPlot.map((row, idx) => {
            const valY = row[s.id];
            if (typeof valY !== 'number' || !Number.isFinite(valY)) return null;
            if (yAxis.isLogActive && valY <= 0) return null;
            const rawX = xColId ? row[xColId] : idx + 1;
            const valX = typeof rawX === 'number' && Number.isFinite(rawX) ? rawX : idx + 1;
            if (xAxis.isLogActive && valX <= 0) return null;
            const cx = xAxis.scale(valX);
            const cy = yAxis.scale(valY);
            return (
              <g key={idx}>
                <circle
                  data-tooltip={`${s.name} · X=${valX}, Y=${valY}`}
                  cx={cx}
                  cy={cy}
                  r={6}
                  fill={s.color}
                  fillOpacity={0.86}
                  stroke={ink.markerStroke}
                  strokeWidth={1.5}
                />
                {chart.style.dataLabels.enabled && !isTruncated ? (
                  <text
                    x={cx}
                    y={cy - 11}
                    textAnchor="middle"
                    fill={ink.primary}
                    fontSize={fontSizeDataLabel}
                    fontWeight={600}
                  >
                    {valY.toFixed(chart.style.dataLabels.decimals)}
                  </text>
                ) : null}
              </g>
            );
          })}
        </g>
      ))}

      {regression && !yAxis.isLogActive ? (
        <RegressionLayer
          regression={regression}
          config={chart.analysis.regression}
          x1Px={xAxis.scale(regX1)}
          y1Px={yAxis.scale(regY1)}
          x2Px={xAxis.scale(regX2)}
          y2Px={yAxis.scale(regY2)}
          plotRight={plotRight}
          plotTop={plotTop}
          color={series[0]?.color ?? '#2563EB'}
          ink={ink}
          fontFamily={chart.style.fontFamily}
        />
      ) : null}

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

      {isTruncated ? (
        <text
          x={plotLeft + 8}
          y={plotTop + 16}
          fill="#D97706"
          fontSize={11.5}
          fontWeight={600}
        >
          Menampilkan {rowsToPlot.length * series.length} dari {dataset.rows.length * series.length} titik (batas aman SVG)
        </text>
      ) : null}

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
