import { area as d3Area, line as d3Line } from 'd3-shape';
import {
  computeSmartNumericAxis,
  computeSmartTimeAxis,
  createCategoryPointScale,
} from '@/engine/scaling/smartAxis';
import { parseDateValue } from '@/engine/stats/sanitizer';
import {
  computeLinearRegression,
  computeSummaryStats,
  extractChartNumericValues,
  findLinkedErrorColumn,
} from '@/engine/stats/calculations';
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

interface SeriesDatum {
  xPx: number;
  yVal: number | null;
  yPx: number | null;
}

/**
 * Pure React + D3 modular Line & Area Chart renderer (SVG only, zero D3 DOM mutation).
 * Uses `d3-scale` (`scaleLinear` / `scaleTime` / `scalePoint`) and `d3-shape` (`line()` / `area()`).
 * Honors Missing Value Policy (`break`, `connect`, `zero`) and Smart Axis Scaling.
 */
export function LineAreaChart({
  chart,
  dataset,
  bounds,
  palette,
  ink,
  isMultiChart,
}: ChartRendererProps) {
  const series = getMappedSeries(chart, dataset, palette);
  const xColId = chart.mapping.xColumnId;
  const xCol = dataset.columns.find((c) => c.id === xColId);
  const isArea = chart.type === 'area';
  const missingPolicy = dataset.options.missingValuePolicy;
  const showLegend = chart.style.legendPosition !== 'none' && series.length > 1;

  const headerH = (chart.subtitle ? 64 : 40) + (showLegend ? 26 : 0);
  const leftMargin = 82;
  const rightMargin = 28;
  const previewXLabels = dataset.rows.map((row, idx) => {
    const raw = xColId ? row[xColId] : null;
    return raw !== null && raw !== undefined ? String(raw) : `#${idx + 1}`;
  });
  const approxXSlot =
    Math.max(80, bounds.width - leftMargin - rightMargin) / Math.max(1, dataset.rows.length);
  const bottomMargin = computeXAxisBottomMargin(
    previewXLabels,
    chart.scales.x.tickRotation,
    chart.scales.x.wrapLabels,
    approxXSlot,
  );

  const plotLeft = bounds.x + leftMargin;
  const plotTop = bounds.y + headerH;
  const plotRight = bounds.x + bounds.width - rightMargin;
  const plotBottom = bounds.y + bounds.height - bottomMargin;
  const plotW = Math.max(80, plotRight - plotLeft);
  const plotH = Math.max(60, plotBottom - plotTop);

  // Collect Y numeric values honoring Missing Value Policy & Error Bars
  const yValues: number[] = [];
  for (const row of dataset.rows) {
    for (const s of series) {
      const raw = row[s.id];
      if (typeof raw === 'number' && Number.isFinite(raw)) {
        yValues.push(raw);
        if (chart.analysis.showErrorBars) {
          const errCol = findLinkedErrorColumn(dataset, s.id);
          const errVal = errCol ? row[errCol.id] : null;
          if (typeof errVal === 'number' && Number.isFinite(errVal) && errVal > 0) {
            yValues.push(raw - errVal, raw + errVal);
          }
        }
      } else if (
        missingPolicy === 'zero' &&
        (raw === null || raw === undefined || raw === '')
      ) {
        yValues.push(0);
      }
    }
  }

  if (chart.scales.y.mode !== 'manual') {
    for (const ref of chart.analysis.referenceLines) {
      if (ref.axis === 'y' && Number.isFinite(ref.value)) {
        yValues.push(ref.value);
      }
    }
  }

  const yAxis = computeSmartNumericAxis({
    values: yValues,
    range: [plotBottom, plotTop],
    mode: chart.scales.y.mode,
    defaultAutoMode: isArea ? 'baseline-0' : 'auto-fit',
    paddingRatio: chart.scales.y.paddingRatio,
    min: chart.scales.y.min,
    max: chart.scales.y.max,
    step: chart.scales.y.step,
    isLog: chart.scales.y.isLog,
    targetTickCount: isMultiChart ? 4 : 6,
  });

  // Determine X axis strategy: Time-Series (date), Numeric Linear (number), or Categorical Point (string)
  const dateParsed =
    xCol?.type === 'date' && xColId
      ? dataset.rows.map((r) => parseDateValue(r[xColId]))
      : [];
  const validDates = dateParsed.filter(
    (d): d is NonNullable<typeof d> => d !== null,
  );
  const useTimeX = xCol?.type === 'date' && validDates.length >= 2;

  const numericXValues =
    !useTimeX && xCol?.type === 'number' && xColId
      ? dataset.rows
          .map((r) => r[xColId])
          .filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
      : [];
  const useNumericX = !useTimeX && xCol?.type === 'number' && numericXValues.length >= 2;

  let xTicks: { x: number; label: string }[] = [];
  let getRowX: (rowIdx: number) => number;
  let numericXScale: ReturnType<typeof computeSmartNumericAxis>['scale'] | undefined;

  if (useTimeX) {
    const isTimeOnly = validDates.every((d) => d.isTimeOnly);
    const timeAxis = computeSmartTimeAxis(
      validDates.map((d) => d.timestamp),
      [plotLeft, plotRight],
      isTimeOnly,
      chart.scales.x.paddingRatio,
      isMultiChart ? 4 : 6,
    );
    xTicks = timeAxis.ticks.map((dt) => ({
      x: timeAxis.scale(dt),
      label: timeAxis.formatTick(dt),
    }));
    getRowX = (idx) => {
      const parsed = dateParsed[idx];
      return parsed ? timeAxis.scale(new Date(parsed.timestamp)) : plotLeft;
    };
  } else if (useNumericX && xColId) {
    const xValsForAxis = [...numericXValues];
    if (chart.scales.x.mode !== 'manual') {
      for (const ref of chart.analysis.referenceLines) {
        if (ref.axis === 'x' && Number.isFinite(ref.value)) {
          xValsForAxis.push(ref.value);
        }
      }
    }
    const xAxis = computeSmartNumericAxis({
      values: xValsForAxis,
      range: [plotLeft, plotRight],
      mode: chart.scales.x.mode,
      defaultAutoMode: 'auto-fit',
      paddingRatio: chart.scales.x.paddingRatio,
      min: chart.scales.x.min,
      max: chart.scales.x.max,
      step: chart.scales.x.step,
      targetTickCount: isMultiChart ? 4 : 6,
    });
    numericXScale = xAxis.scale;
    xTicks = xAxis.ticks.map((tick) => ({
      x: xAxis.scale(tick),
      label: xAxis.formatTick(tick),
    }));
    getRowX = (idx) => {
      const val = dataset.rows[idx]?.[xColId];
      return typeof val === 'number' && Number.isFinite(val)
        ? xAxis.scale(val)
        : plotLeft;
    };
  } else {
    const catKeys = dataset.rows.map((row, idx) => {
      const raw = xColId ? row[xColId] : null;
      const base =
        raw !== null && raw !== undefined && String(raw).trim() !== ''
          ? String(raw)
          : `#${idx + 1}`;
      return `${base}__${idx}`;
    });
    const ptScale = createCategoryPointScale(catKeys, [plotLeft, plotRight], 0.35);
    xTicks = catKeys.map((key) => ({
      x: ptScale(key) ?? plotLeft,
      label: key.slice(0, key.lastIndexOf('__')),
    }));
    getRowX = (idx) => ptScale(catKeys[idx]) ?? plotLeft;
  }

  const areaBaselineY = yAxis.isLogActive
    ? plotBottom
    : yAxis.scale(Math.max(yAxis.domain[0], Math.min(yAxis.domain[1], 0)));
  const fs = getFontScaleMultiplier(chart.style.fontScale);
  const fontSizeAxis = Math.round((isMultiChart ? 12 : 13.5) * fs * 10) / 10;
  const fontSizeTitle = Math.round((isMultiChart ? 13 : 15) * fs * 10) / 10;
  const fontSizeDataLabel = Math.round(12 * fs * 10) / 10;

  // Build Error Bars & Linear Regression overlays
  const errorBars: ErrorBarDatum[] = [];
  if (chart.analysis.showErrorBars) {
    series.forEach((s) => {
      const errCol = findLinkedErrorColumn(dataset, s.id);
      if (!errCol) return;
      dataset.rows.forEach((row, idx) => {
        const val = row[s.id];
        const err = row[errCol.id];
        if (
          typeof val !== 'number' ||
          !Number.isFinite(val) ||
          typeof err !== 'number' ||
          !Number.isFinite(err) ||
          err <= 0
        ) {
          return;
        }
        if (yAxis.isLogActive && val <= 0) return;
        const low = yAxis.isLogActive ? Math.max(yAxis.domain[0], val - err) : val - err;
        errorBars.push({
          key: `line-err-${s.id}-${idx}`,
          xPx: getRowX(idx),
          yLowPx: yAxis.scale(low),
          yHighPx: yAxis.scale(val + err),
          color: s.color,
        });
      });
    });
  }

  const primarySeries = series[0];
  const regressionRows: { x: number; y: number; rowIdx: number }[] = [];
  if (chart.analysis.regression.enabled && primarySeries) {
    dataset.rows.forEach((row, idx) => {
      const valY = row[primarySeries.id];
      if (typeof valY !== 'number' || !Number.isFinite(valY)) return;
      const rawX = xColId ? row[xColId] : idx + 1;
      const numX = typeof rawX === 'number' && Number.isFinite(rawX) ? rawX : idx + 1;
      regressionRows.push({ x: numX, y: valY, rowIdx: idx });
    });
  }
  const regression = chart.analysis.regression.enabled
    ? computeLinearRegression(regressionRows.map((r) => [r.x, r.y]))
    : null;

  let regCoords: { x1: number; y1: number; x2: number; y2: number } | null = null;
  if (regression && !yAxis.isLogActive && regressionRows.length >= 2) {
    const sorted = [...regressionRows].sort((a, b) => a.x - b.x);
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    regCoords = {
      x1: numericXScale ? numericXScale(first.x) : getRowX(first.rowIdx),
      y1: yAxis.scale(regression.predict(first.x)),
      x2: numericXScale ? numericXScale(last.x) : getRowX(last.rowIdx),
      y2: yAxis.scale(regression.predict(last.x)),
    };
  }

  const summaryStats = chart.analysis.summaryBox.enabled
    ? computeSummaryStats(extractChartNumericValues(dataset, chart))
    : null;

  const lineGenerator = d3Line<SeriesDatum>()
    .defined((d) => d.yPx !== null)
    .x((d) => d.xPx)
    .y((d) => d.yPx ?? plotBottom);

  const areaGenerator = d3Area<SeriesDatum>()
    .defined((d) => d.yPx !== null)
    .x((d) => d.xPx)
    .y0(areaBaselineY)
    .y1((d) => d.yPx ?? areaBaselineY);

  return (
    <g data-chart-type={chart.type} fontFamily={chart.style.fontFamily}>
      <ChartLegend
        series={series}
        position={chart.style.legendPosition}
        x={plotLeft}
        y={bounds.y + (chart.subtitle ? 58 : 34)}
        width={plotW}
        inkColor={ink.primary}
        fontFamily={chart.style.fontFamily}
        fontScale={fs}
        variant="line"
      />

      {/* Horizontal Gridlines */}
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

      {/* Axes */}
      <line x1={plotLeft} y1={plotTop} x2={plotLeft} y2={plotBottom} stroke={ink.axis} strokeWidth={1.5} />
      <line x1={plotLeft} y1={plotBottom} x2={plotRight} y2={plotBottom} stroke={ink.axis} strokeWidth={1.5} />

      {/* Y Ticks */}
      {yAxis.ticks.map((tick) => {
        const gy = yAxis.scale(tick);
        return (
          <g key={`yt-${tick}`} data-y-tick={tick}>
            {chart.style.showTickMarks ? (
              <line x1={plotLeft - 6} y1={gy} x2={plotLeft} y2={gy} stroke={ink.axis} strokeWidth={1.5} />
            ) : null}
            <text
              x={plotLeft - 12}
              y={gy + 4.5}
              textAnchor="end"
              fill={ink.muted}
              fontSize={fontSizeAxis}
            >
              {yAxis.formatTick(tick)}
            </text>
          </g>
        );
      })}

      {/* X Ticks with Collision Handling (rotation 0/45/90 & auto-wrap) */}
      {xTicks.map((tick, idx) => {
        const maxChars = Math.max(8, Math.floor((plotW / Math.max(1, xTicks.length)) / 7.8));
        return (
          <g key={`xt-${idx}-${tick.label}`}>
            {chart.style.showTickMarks ? (
              <line x1={tick.x} y1={plotBottom} x2={tick.x} y2={plotBottom + 6} stroke={ink.axis} strokeWidth={1.5} />
            ) : null}
            <AxisTickLabel
              x={tick.x}
              y={plotBottom + (chart.scales.x.tickRotation === 0 ? 22 : 16)}
              label={tick.label}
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

      {/* Series Paths & Markers */}
      {series.map((s) => {
        const rawPoints: SeriesDatum[] = dataset.rows.map((row, idx) => {
          const rawVal = row[s.id];
          const isMissing = rawVal === null || rawVal === undefined || rawVal === '';
          let numericVal: number | null = null;
          if (typeof rawVal === 'number' && Number.isFinite(rawVal)) {
            numericVal = rawVal;
          } else if (isMissing && missingPolicy === 'zero') {
            numericVal = 0;
          }

          return {
            xPx: getRowX(idx),
            yVal: yAxis.isLogActive && numericVal !== null && numericVal <= 0 ? null : numericVal,
            yPx:
              numericVal !== null && (!yAxis.isLogActive || numericVal > 0)
                ? yAxis.scale(numericVal)
                : null,
          };
        });

        // For `break`, split into explicit contiguous segments so each segment renders cleanly
        const segments: SeriesDatum[][] = [];
        if (missingPolicy === 'connect') {
          const connected = rawPoints.filter((pt) => pt.yPx !== null);
          if (connected.length > 0) segments.push(connected);
        } else {
          let current: SeriesDatum[] = [];
          for (const pt of rawPoints) {
            if (pt.yPx === null) {
              if (current.length > 0) {
                segments.push(current);
                current = [];
              }
            } else {
              current.push(pt);
            }
          }
          if (current.length > 0) segments.push(current);
        }

        const visiblePoints = rawPoints.filter((pt) => pt.yPx !== null && pt.yVal !== null);

        return (
          <g key={s.id} data-series-id={s.id}>
            {segments.map((seg, segIdx) => {
              const lineD = lineGenerator(seg);
              const areaD = isArea ? areaGenerator(seg) : null;
              return (
                <g key={segIdx}>
                  {areaD ? <path d={areaD} fill={s.color} fillOpacity={0.18} /> : null}
                  {lineD && seg.length >= 2 ? (
                    <path
                      data-line-segment={segIdx}
                      d={lineD}
                      fill="none"
                      stroke={s.color}
                      strokeWidth={2.75}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ) : null}
                </g>
              );
            })}

            {visiblePoints.map((pt, i) => (
              <g key={i}>
                <circle
                  data-tooltip={`${s.name}: ${pt.yVal}`}
                  cx={pt.xPx}
                  cy={pt.yPx!}
                  r={4.75}
                  fill={s.color}
                  stroke={ink.markerStroke}
                  strokeWidth={1.75}
                />
                {chart.style.dataLabels.enabled ? (
                  <text
                    x={pt.xPx}
                    y={pt.yPx! - 12}
                    textAnchor="middle"
                    fill={ink.primary}
                    fontSize={fontSizeDataLabel}
                    fontWeight={600}
                  >
                    {pt.yVal!.toFixed(chart.style.dataLabels.decimals)}
                  </text>
                ) : null}
              </g>
            ))}
          </g>
        );
      })}

      <ErrorBarsLayer bars={errorBars} />

      <ReferenceLinesLayer
        lines={chart.analysis.referenceLines}
        yScale={yAxis.scale}
        xScale={numericXScale}
        xIndexToPx={(oneBased) => {
          const idx = Math.round(oneBased) - 1;
          if (idx < 0 || idx >= dataset.rows.length) return undefined;
          return getRowX(idx);
        }}
        plotLeft={plotLeft}
        plotRight={plotRight}
        plotTop={plotTop}
        plotBottom={plotBottom}
        ink={ink}
        fontFamily={chart.style.fontFamily}
      />

      {regression && regCoords ? (
        <RegressionLayer
          regression={regression}
          config={chart.analysis.regression}
          x1Px={regCoords.x1}
          y1Px={regCoords.y1}
          x2Px={regCoords.x2}
          y2Px={regCoords.y2}
          plotRight={plotRight}
          plotTop={plotTop}
          color={primarySeries?.color ?? '#2563EB'}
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

      {/* Axis Titles */}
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
