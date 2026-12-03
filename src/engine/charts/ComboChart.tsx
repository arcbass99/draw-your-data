import { line as d3Line } from 'd3-shape';
import {
  computeSmartNumericAxis,
  createCategoryBandScale,
} from '@/engine/scaling/smartAxis';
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
  buildRoundedBarPath,
  getFontScaleMultiplier,
  getMappedSeries,
  type ChartRendererProps,
} from '@/engine/charts/types';

/**
 * Pure React + D3 Combo Chart (Bar + Line) renderer.
 * Renders the primary Y series as vertical bars and subsequent Y series as crisp lines with markers.
 */
export function ComboChart({
  chart,
  dataset,
  bounds,
  palette,
  ink,
  isMultiChart,
}: ChartRendererProps) {
  const series = getMappedSeries(chart, dataset, palette);
  const xColId = chart.mapping.xColumnId;
  const barSeries = series[0];
  const lineSeriesList = series.length > 1 ? series.slice(1) : series;
  const hasDualY = Boolean(chart.scales.y2?.enabled && series.length > 1);
  const showLegend = chart.style.legendPosition !== 'none' && series.length > 1;

  const categories = dataset.rows.map((row, idx) => {
    const raw = xColId ? row[xColId] : null;
    const base =
      raw !== null && raw !== undefined && String(raw).trim() !== ''
        ? String(raw)
        : `#${idx + 1}`;
    return `${base}__${idx}`;
  });
  const displayCategory = (key: string) => key.slice(0, key.lastIndexOf('__'));

  const headerH = (chart.subtitle ? 64 : 40) + (showLegend ? 26 : 0);
  const leftMargin = 82;
  const rightMargin = hasDualY ? 82 : 28;
  const approxBandSlot =
    Math.max(80, bounds.width - leftMargin - rightMargin) / Math.max(1, categories.length);
  const bottomMargin = computeXAxisBottomMargin(
    categories.map(displayCategory),
    chart.scales.x.tickRotation,
    chart.scales.x.wrapLabels,
    approxBandSlot,
  );

  const plotLeft = bounds.x + leftMargin;
  const plotTop = bounds.y + headerH;
  const plotRight = bounds.x + bounds.width - rightMargin;
  const plotBottom = bounds.y + bounds.height - bottomMargin;
  const plotW = Math.max(80, plotRight - plotLeft);
  const plotH = Math.max(60, plotBottom - plotTop);

  const missingPolicy = dataset.options.missingValuePolicy;
  const resolveVal = (raw: unknown): number | null => {
    if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
    if (missingPolicy === 'zero' && (raw === null || raw === undefined || raw === '')) return 0;
    return null;
  };

  const leftSeriesSource = hasDualY && barSeries ? [barSeries] : series;
  const leftValues: number[] = [];
  for (const row of dataset.rows) {
    for (const s of leftSeriesSource) {
      const val = resolveVal(row[s.id]);
      if (val !== null) {
        leftValues.push(val);
        if (chart.analysis.showErrorBars) {
          const errCol = findLinkedErrorColumn(dataset, s.id);
          const errVal = errCol ? row[errCol.id] : null;
          if (typeof errVal === 'number' && Number.isFinite(errVal) && errVal > 0) {
            leftValues.push(val - errVal, val + errVal);
          }
        }
      }
    }
  }
  if (chart.scales.y.mode !== 'manual') {
    for (const ref of chart.analysis.referenceLines) {
      if (ref.axis === 'y' && Number.isFinite(ref.value)) {
        leftValues.push(ref.value);
      }
    }
  }

  const rightValues: number[] = [];
  if (hasDualY) {
    for (const row of dataset.rows) {
      for (const s of lineSeriesList) {
        const val = resolveVal(row[s.id]);
        if (val !== null) {
          rightValues.push(val);
        }
      }
    }
  }

  const yAxis = computeSmartNumericAxis({
    values: leftValues,
    range: [plotBottom, plotTop],
    mode: chart.scales.y.mode,
    defaultAutoMode: 'baseline-0',
    paddingRatio: chart.scales.y.paddingRatio,
    min: chart.scales.y.min,
    max: chart.scales.y.max,
    step: chart.scales.y.step,
    isLog: chart.scales.y.isLog,
    targetTickCount: isMultiChart ? 4 : 6,
  });

  const y2Axis = hasDualY
    ? computeSmartNumericAxis({
        values: rightValues,
        range: [plotBottom, plotTop],
        mode: 'auto-fit',
        defaultAutoMode: 'auto-fit',
        paddingRatio: 0.08,
        min: null,
        max: null,
        step: null,
        isLog: false,
        targetTickCount: isMultiChart ? 4 : 6,
      })
    : null;

  const lineAxis = y2Axis ?? yAxis;
  const y2AccentColor = lineSeriesList[0]?.color ?? ink.muted;
  const y2Label =
    chart.scales.y2?.label.trim() || lineSeriesList[0]?.name || 'Sumbu Y2';

  const xBand = createCategoryBandScale(categories, [plotLeft, plotRight], 0.34, 0.16);
  const baselineY = yAxis.isLogActive
    ? plotBottom
    : yAxis.scale(Math.max(yAxis.domain[0], Math.min(yAxis.domain[1], 0)));

  const errorBars: ErrorBarDatum[] = [];
  if (chart.analysis.showErrorBars) {
    series.forEach((s, sIdx) => {
      const errCol = findLinkedErrorColumn(dataset, s.id);
      if (!errCol) return;
      const targetAxis = hasDualY && sIdx > 0 ? lineAxis : yAxis;
      dataset.rows.forEach((row, idx) => {
        const val = resolveVal(row[s.id]);
        const err = row[errCol.id];
        if (
          val === null ||
          typeof err !== 'number' ||
          !Number.isFinite(err) ||
          err <= 0
        ) {
          return;
        }
        if (targetAxis.isLogActive && val <= 0) return;
        const cx = (xBand(categories[idx]) ?? plotLeft) + xBand.bandwidth() / 2;
        const low = targetAxis.isLogActive ? Math.max(targetAxis.domain[0], val - err) : val - err;
        errorBars.push({
          key: `combo-err-${s.id}-${idx}`,
          xPx: cx,
          yLowPx: targetAxis.scale(low),
          yHighPx: targetAxis.scale(val + err),
          color: sIdx === 0 ? ink.primary : s.color,
        });
      });
    });
  }

  const comboRegSeries = barSeries;
  const comboRegPairs: [number, number][] = [];
  if (chart.analysis.regression.enabled && comboRegSeries) {
    dataset.rows.forEach((row, idx) => {
      const val = resolveVal(row[comboRegSeries.id]);
      if (val !== null) comboRegPairs.push([idx + 1, val]);
    });
  }
  const comboRegression = chart.analysis.regression.enabled
    ? computeLinearRegression(comboRegPairs)
    : null;
  let comboRegCoords: { x1: number; y1: number; x2: number; y2: number } | null = null;
  if (comboRegression && !yAxis.isLogActive && comboRegPairs.length >= 2) {
    const firstX = comboRegPairs[0][0];
    const lastX = comboRegPairs[comboRegPairs.length - 1][0];
    const c1 = categories[firstX - 1];
    const c2 = categories[lastX - 1];
    if (c1 && c2) {
      comboRegCoords = {
        x1: (xBand(c1) ?? plotLeft) + xBand.bandwidth() / 2,
        y1: yAxis.scale(comboRegression.predict(firstX)),
        x2: (xBand(c2) ?? plotRight) + xBand.bandwidth() / 2,
        y2: yAxis.scale(comboRegression.predict(lastX)),
      };
    }
  }

  const lineGen = d3Line<{ x: number; y: number }>()
    .x((d) => d.x)
    .y((d) => d.y);

  const summaryStats = chart.analysis.summaryBox.enabled
    ? computeSummaryStats(extractChartNumericValues(dataset, chart))
    : null;

  const fs = getFontScaleMultiplier(chart.style.fontScale);
  const fontSizeAxis = Math.round((isMultiChart ? 12 : 13.5) * fs * 10) / 10;
  const fontSizeTitle = Math.round((isMultiChart ? 13 : 15) * fs * 10) / 10;
  const fontSizeDataLabel = Math.round(12 * fs * 10) / 10;

  return (
    <g data-chart-type="combo" fontFamily={chart.style.fontFamily}>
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
      <line x1={plotLeft} y1={baselineY} x2={plotRight} y2={baselineY} stroke={ink.axis} strokeWidth={1.5} />
      {y2Axis ? (
        <line
          x1={plotRight}
          y1={plotTop}
          x2={plotRight}
          y2={plotBottom}
          stroke={y2AccentColor}
          strokeWidth={1.5}
        />
      ) : null}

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

      {y2Axis
        ? y2Axis.ticks.map((tick) => {
            const gy = y2Axis.scale(tick);
            return (
              <g key={`y2t-${tick}`} data-y2-tick={tick}>
                {chart.style.showTickMarks ? (
                  <line
                    x1={plotRight}
                    y1={gy}
                    x2={plotRight + 6}
                    y2={gy}
                    stroke={y2AccentColor}
                    strokeWidth={1.5}
                  />
                ) : null}
                <text
                  x={plotRight + 12}
                  y={gy + 4.5}
                  textAnchor="start"
                  fill={y2AccentColor}
                  fontSize={fontSizeAxis}
                >
                  {y2Axis.formatTick(tick)}
                </text>
              </g>
            );
          })
        : null}

      {categories.map((catKey) => {
        const cx = (xBand(catKey) ?? 0) + xBand.bandwidth() / 2;
        const maxChars = Math.max(8, Math.floor((xBand.step() * 0.92) / 7.8));
        return (
          <g key={`xc-${catKey}`}>
            {chart.style.showTickMarks ? (
              <line x1={cx} y1={plotBottom} x2={cx} y2={plotBottom + 6} stroke={ink.axis} strokeWidth={1.5} />
            ) : null}
            <AxisTickLabel
              x={cx}
              y={plotBottom + (chart.scales.x.tickRotation === 0 ? 22 : 16)}
              label={displayCategory(catKey)}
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

      {/* Bar layer (primary series) */}
      {barSeries
        ? (() => {
            const rawHighlight = chart.style.highlightedCategory?.trim() || null;
            const allLabels = categories.map(displayCategory);
            const activeHighlight =
              rawHighlight && allLabels.includes(rawHighlight) ? rawHighlight : null;
            return dataset.rows.map((row, idx) => {
              const val = resolveVal(row[barSeries.id]);
              if (val === null) return null;
              if (yAxis.isLogActive && val <= 0) return null;
              const catLabel = displayCategory(categories[idx]);
              const isFocused = activeHighlight ? catLabel === activeHighlight : false;
              const hlState = activeHighlight ? (isFocused ? 'focused' : 'dimmed') : undefined;
              const fillOpacity = activeHighlight ? (isFocused ? 0.92 : 0.25) : 0.78;
              const bx = xBand(categories[idx]) ?? plotLeft;
              const bw = Math.max(8, xBand.bandwidth());
              const valY = yAxis.scale(val);
              const topY = Math.min(baselineY, valY);
              const barH = Math.max(1.5, Math.abs(baselineY - valY));

              return (
                <path
                  key={`bar-${idx}`}
                  data-combo-bar={barSeries.id}
                  data-highlight-state={hlState}
                  data-tooltip={`${catLabel} · ${barSeries.name}: ${val}`}
                  d={buildRoundedBarPath(
                    bx,
                    topY,
                    bw,
                    barH,
                    chart.style.cornerRadius,
                    val >= 0 ? 'up' : 'down',
                  )}
                  fill={barSeries.color}
                  fillOpacity={fillOpacity}
                />
              );
            });
          })()
        : null}

      <ErrorBarsLayer bars={errorBars} />

      <ReferenceLinesLayer
        lines={chart.analysis.referenceLines}
        yScale={yAxis.scale}
        xIndexToPx={(oneBased) => {
          const key = categories[Math.round(oneBased) - 1];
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

      {comboRegression && comboRegCoords ? (
        <RegressionLayer
          regression={comboRegression}
          config={chart.analysis.regression}
          x1Px={comboRegCoords.x1}
          y1Px={comboRegCoords.y1}
          x2Px={comboRegCoords.x2}
          y2Px={comboRegCoords.y2}
          plotRight={plotRight}
          plotTop={plotTop}
          color={barSeries?.color ?? '#2563EB'}
          ink={ink}
          fontFamily={chart.style.fontFamily}
        />
      ) : null}

      {/* Line overlay layer (secondary series) */}
      {lineSeriesList.map((s) => {
        const rawPts = dataset.rows.map((row, idx) => {
          const val = resolveVal(row[s.id]);
          if (val === null) return null;
          if (lineAxis.isLogActive && val <= 0) return null;
          return {
            x: (xBand(categories[idx]) ?? plotLeft) + xBand.bandwidth() / 2,
            y: lineAxis.scale(val),
            val,
            catLabel: displayCategory(categories[idx]),
          };
        });

        type ComboPt = { x: number; y: number; val: number; catLabel: string };
        const segments: ComboPt[][] = [];
        if (missingPolicy === 'connect') {
          const connected = rawPts.filter((p): p is ComboPt => p !== null);
          if (connected.length > 0) segments.push(connected);
        } else {
          let current: ComboPt[] = [];
          for (const pt of rawPts) {
            if (pt === null) {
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

        const pts = rawPts.filter((pt): pt is ComboPt => pt !== null);
        return (
          <g key={s.id} data-combo-line={s.id}>
            {segments.map((seg, segIdx) => {
              const pathD = seg.length >= 2 ? lineGen(seg) : null;
              return pathD ? (
                <path
                  key={segIdx}
                  d={pathD}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : null;
            })}
            {pts.map((pt, i) => (
              <g key={i}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={5}
                  fill={s.color}
                  stroke={ink.markerStroke}
                  strokeWidth={2}
                  data-tooltip={`${pt.catLabel} · ${s.name}: ${pt.val}`}
                />
                {chart.style.dataLabels.enabled ? (
                  <text
                    x={pt.x}
                    y={pt.y - 12}
                    textAnchor="middle"
                    fill={ink.primary}
                    fontSize={fontSizeDataLabel}
                    fontWeight={600}
                  >
                    {pt.val.toFixed(chart.style.dataLabels.decimals)}
                  </text>
                ) : null}
              </g>
            ))}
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
      {y2Axis ? (
        <text
          transform={`translate(${bounds.x + bounds.width - 18}, ${plotTop + plotH / 2}) rotate(90)`}
          textAnchor="middle"
          fill={y2AccentColor}
          fontSize={fontSizeTitle}
          fontWeight={600}
        >
          {renderRichSvgText(y2Label)}
        </text>
      ) : null}
    </g>
  );
}
