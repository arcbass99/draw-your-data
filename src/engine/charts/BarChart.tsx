import { scaleBand } from 'd3-scale';
import { stack } from 'd3-shape';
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
  HorizontalErrorBarsLayer,
  ReferenceLinesLayer,
  RegressionLayer,
  SummaryStatsBox,
  type ErrorBarDatum,
  type HorizontalErrorBarDatum,
} from '@/engine/charts/AnalysisOverlays';
import {
  buildRoundedBarPath,
  getFontScaleMultiplier,
  getMappedSeries,
  type ChartRendererProps,
} from '@/engine/charts/types';

function formatDataLabel(value: number, decimals: number): string {
  return value.toFixed(decimals);
}

/**
 * Pure React + D3 modular Bar Chart renderer (SVG only, zero D3 DOM mutation).
 * Supports `bar-vertical`, `bar-horizontal`, `grouped-bar`, and `stacked-bar`.
 */
export function BarChart({
  chart,
  dataset,
  bounds,
  palette,
  ink,
  isMultiChart,
}: ChartRendererProps) {
  const series = getMappedSeries(chart, dataset, palette);
  const xColId = chart.mapping.xColumnId;
  const isHorizontal = chart.type === 'bar-horizontal';
  const isStacked = chart.type === 'stacked-bar';
  const treatNullAsZero = dataset.options.missingValuePolicy === 'zero';
  const showLegend = chart.style.legendPosition !== 'none' && series.length > 1;

  const categories = dataset.rows.map((row, idx) => {
    const raw = xColId ? row[xColId] : null;
    const base =
      raw !== null && raw !== undefined && String(raw).trim() !== ''
        ? String(raw)
        : `#${idx + 1}`;
    // Guarantee unique band keys even if user enters duplicate labels
    return `${base}__${idx}`;
  });
  const displayCategory = (key: string) => key.slice(0, key.lastIndexOf('__'));

  const headerH = (chart.subtitle ? 64 : 40) + (showLegend ? 26 : 0);
  const leftMargin = isHorizontal ? 132 : 82;
  const rightMargin = isHorizontal ? 44 : 28;
  const approxBandSlot =
    Math.max(80, bounds.width - leftMargin - rightMargin) / Math.max(1, categories.length);
  const displayLabels = categories.map(displayCategory);
  const rawHighlight = chart.style.highlightedCategory?.trim() || null;
  const activeHighlight =
    rawHighlight && displayLabels.includes(rawHighlight) ? rawHighlight : null;
  const getHighlightProps = (label: string) => {
    if (!activeHighlight) {
      return { state: undefined as 'focused' | 'dimmed' | undefined, opacity: 1, labelOpacity: 1 };
    }
    const isFocused = label === activeHighlight;
    return {
      state: (isFocused ? 'focused' : 'dimmed') as 'focused' | 'dimmed',
      opacity: isFocused ? 1 : 0.25,
      labelOpacity: isFocused ? 1 : 0.45,
    };
  };
  const bottomMargin = isHorizontal
    ? 62
    : computeXAxisBottomMargin(
        displayLabels,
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

  const resolveVal = (raw: unknown): number | null => {
    if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
    if (treatNullAsZero && (raw === null || raw === undefined || raw === '')) return 0;
    return null;
  };

  // Collect numeric values for Smart Axis domain
  const numericValues: number[] = [];
  if (isStacked) {
    for (const row of dataset.rows) {
      let posTotal = 0;
      let negTotal = 0;
      for (const s of series) {
        const v = resolveVal(row[s.id]);
        if (v !== null) {
          if (v >= 0) posTotal += v;
          else negTotal += v;
        }
      }
      numericValues.push(posTotal);
      if (negTotal < 0) numericValues.push(negTotal);
    }
  } else {
    for (const row of dataset.rows) {
      for (const s of series) {
        const v = resolveVal(row[s.id]);
        if (v !== null) {
          numericValues.push(v);
          if (chart.analysis.showErrorBars) {
            const errCol = findLinkedErrorColumn(dataset, s.id);
            const errVal = errCol ? row[errCol.id] : null;
            if (typeof errVal === 'number' && Number.isFinite(errVal) && errVal > 0) {
              numericValues.push(v - errVal, v + errVal);
            }
          }
        }
      }
    }
  }

  if (chart.scales.y.mode !== 'manual') {
    for (const ref of chart.analysis.referenceLines) {
      if (ref.axis === 'y' && Number.isFinite(ref.value)) {
        numericValues.push(ref.value);
      }
    }
  }

  const summaryStats = chart.analysis.summaryBox.enabled
    ? computeSummaryStats(extractChartNumericValues(dataset, chart))
    : null;

  const fs = getFontScaleMultiplier(chart.style.fontScale);
  const fontSizeAxis = Math.round((isMultiChart ? 12 : 13.5) * fs * 10) / 10;
  const fontSizeTitle = Math.round((isMultiChart ? 13 : 15) * fs * 10) / 10;
  const fontSizeDataLabel = Math.round(12 * fs * 10) / 10;
  const cornerRadius = chart.style.cornerRadius;

  if (isHorizontal) {
    const xAxis = computeSmartNumericAxis({
      values: numericValues,
      range: [plotLeft, plotRight],
      mode: chart.scales.y.mode,
      defaultAutoMode: 'baseline-0',
      paddingRatio: chart.scales.y.paddingRatio,
      min: chart.scales.y.min,
      max: chart.scales.y.max,
      step: chart.scales.y.step,
      isLog: chart.scales.y.isLog,
      targetTickCount: isMultiChart ? 4 : 6,
    });

    const catBand = createCategoryBandScale(categories, [plotTop, plotBottom], 0.24, 0.14);
    const subBand = scaleBand<string>()
      .domain(series.map((s) => s.id))
      .range([0, catBand.bandwidth()])
      .paddingInner(series.length > 1 ? 0.12 : 0);

    const baselineX = xAxis.isLogActive
      ? plotLeft
      : xAxis.scale(Math.max(xAxis.domain[0], Math.min(xAxis.domain[1], 0)));

    const horizErrorBars: HorizontalErrorBarDatum[] = [];
    if (chart.analysis.showErrorBars) {
      dataset.rows.forEach((row, rowIdx) => {
        const groupY = catBand(categories[rowIdx]) ?? plotTop;
        const barH = Math.max(4, subBand.bandwidth());
        series.forEach((s) => {
          const errCol = findLinkedErrorColumn(dataset, s.id);
          if (!errCol) return;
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
          if (xAxis.isLogActive && val <= 0) return;
          const cy = groupY + (subBand(s.id) ?? 0) + barH / 2;
          const low = xAxis.isLogActive ? Math.max(xAxis.domain[0], val - err) : val - err;
          horizErrorBars.push({
            key: `hbar-err-${rowIdx}-${s.id}`,
            yPx: cy,
            xLowPx: xAxis.scale(low),
            xHighPx: xAxis.scale(val + err),
            color: ink.primary,
          });
        });
      });
    }

    return (
      <g data-chart-type="bar-horizontal" fontFamily={chart.style.fontFamily}>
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

        {/* Vertical Gridlines */}
        {chart.style.showGrid
          ? xAxis.ticks.map((tick) => {
              const gx = xAxis.scale(tick);
              return (
                <line
                  key={`gx-${tick}`}
                  x1={gx}
                  y1={plotTop}
                  x2={gx}
                  y2={plotBottom}
                  stroke={ink.grid}
                  strokeWidth={1}
                  strokeDasharray={chart.style.preset === 'academic' ? undefined : '4 4'}
                />
              );
            })
          : null}

        {/* Axes */}
        <line
          x1={baselineX}
          y1={plotTop}
          x2={baselineX}
          y2={plotBottom}
          stroke={ink.axis}
          strokeWidth={1.5}
        />
        <line
          x1={plotLeft}
          y1={plotBottom}
          x2={plotRight}
          y2={plotBottom}
          stroke={ink.axis}
          strokeWidth={1.5}
        />

        {/* Numeric X ticks */}
        {xAxis.ticks.map((tick) => {
          const gx = xAxis.scale(tick);
          return (
            <g key={`xt-${tick}`} data-y-tick={tick}>
              {chart.style.showTickMarks ? (
                <line
                  x1={gx}
                  y1={plotBottom}
                  x2={gx}
                  y2={plotBottom + 6}
                  stroke={ink.axis}
                  strokeWidth={1.5}
                />
              ) : null}
              <text
                x={gx}
                y={plotBottom + 22}
                textAnchor="middle"
                fill={ink.muted}
                fontSize={fontSizeAxis}
              >
                {xAxis.formatTick(tick)}
              </text>
            </g>
          );
        })}

        {/* Category Y labels */}
        {categories.map((catKey) => {
          const cy = (catBand(catKey) ?? 0) + catBand.bandwidth() / 2;
          return (
            <g key={`yc-${catKey}`}>
              {chart.style.showTickMarks ? (
                <line
                  x1={plotLeft - 6}
                  y1={cy}
                  x2={plotLeft}
                  y2={cy}
                  stroke={ink.axis}
                  strokeWidth={1.5}
                />
              ) : null}
              <text
                x={plotLeft - 12}
                y={cy + 4.5}
                textAnchor="end"
                fill={ink.muted}
                fontSize={fontSizeAxis}
              >
                {displayCategory(catKey)}
              </text>
            </g>
          );
        })}

        {/* Horizontal Bars */}
        {dataset.rows.map((row, rowIdx) => {
          const catKey = categories[rowIdx];
          const catLabel = displayCategory(catKey);
          const hl = getHighlightProps(catLabel);
          const groupY = catBand(catKey) ?? plotTop;
          const barH = Math.max(4, subBand.bandwidth());

          return series.map((s) => {
            const val = resolveVal(row[s.id]);
            if (val === null) return null;
            if (xAxis.isLogActive && val <= 0) return null;
            const by = groupY + (subBand(s.id) ?? 0);
            const valX = xAxis.scale(val);
            const leftX = Math.min(baselineX, valX);
            const barW = Math.max(1.5, Math.abs(valX - baselineX));

            return (
              <g key={`${rowIdx}-${s.id}`}>
                <path
                  data-bar-series={s.id}
                  data-highlight-state={hl.state}
                  data-tooltip={`${catLabel} · ${s.name}: ${val}`}
                  d={buildRoundedBarPath(
                    leftX,
                    by,
                    barW,
                    barH,
                    cornerRadius,
                    val >= 0 ? 'right' : 'left',
                  )}
                  fill={s.color}
                  fillOpacity={hl.opacity}
                />
                {chart.style.dataLabels.enabled ? (
                  <text
                    x={val >= 0 ? leftX + barW + 8 : leftX - 8}
                    y={by + barH / 2 + 4}
                    textAnchor={val >= 0 ? 'start' : 'end'}
                    fill={ink.primary}
                    fillOpacity={hl.labelOpacity}
                    fontSize={fontSizeDataLabel}
                    fontWeight={600}
                  >
                    {formatDataLabel(val, chart.style.dataLabels.decimals)}
                  </text>
                ) : null}
              </g>
            );
          });
        })}

        <HorizontalErrorBarsLayer bars={horizErrorBars} />

        <ReferenceLinesLayer
          lines={chart.analysis.referenceLines}
          xScale={xAxis.scale}
          swapAxes
          plotLeft={plotLeft}
          plotRight={plotRight}
          plotTop={plotTop}
          plotBottom={plotBottom}
          ink={ink}
          fontFamily={chart.style.fontFamily}
        />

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
          {renderRichSvgText(chart.scales.y.label)}
        </text>
        <text
          transform={`translate(${bounds.x + 18}, ${plotTop + plotH / 2}) rotate(-90)`}
          textAnchor="middle"
          fill={ink.muted}
          fontSize={fontSizeTitle}
          fontWeight={600}
        >
          {renderRichSvgText(chart.scales.x.label)}
        </text>
      </g>
    );
  }

  // Vertical Bar variants: bar-vertical, grouped-bar, stacked-bar
  const yAxis = computeSmartNumericAxis({
    values: numericValues,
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

  const xBand = createCategoryBandScale(
    categories,
    [plotLeft, plotRight],
    chart.type === 'grouped-bar' ? 0.28 : 0.24,
    0.14,
  );
  const subBand = scaleBand<string>()
    .domain(series.map((s) => s.id))
    .range([0, xBand.bandwidth()])
    .paddingInner(series.length > 1 ? 0.14 : 0);

  const baselineY = yAxis.isLogActive
    ? plotBottom
    : yAxis.scale(Math.max(yAxis.domain[0], Math.min(yAxis.domain[1], 0)));

  const errorBars: ErrorBarDatum[] = [];
  if (chart.analysis.showErrorBars && !isStacked) {
    dataset.rows.forEach((row, rowIdx) => {
      const groupX = xBand(categories[rowIdx]) ?? plotLeft;
      const barW = Math.max(4, subBand.bandwidth());
      series.forEach((s) => {
        const errCol = findLinkedErrorColumn(dataset, s.id);
        if (!errCol) return;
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
        if (yAxis.isLogActive && val <= 0) return;
        const cx = groupX + (subBand(s.id) ?? 0) + barW / 2;
        const low = yAxis.isLogActive ? Math.max(yAxis.domain[0], val - err) : val - err;
        errorBars.push({
          key: `bar-err-${rowIdx}-${s.id}`,
          xPx: cx,
          yLowPx: yAxis.scale(low),
          yHighPx: yAxis.scale(val + err),
          color: ink.primary,
        });
      });
    });
  }

  // D3 stack() layout when chart.type === 'stacked-bar'
  const stackedData = isStacked
    ? stack<Record<string, number>>().keys(series.map((s) => s.id))(
        dataset.rows.map((row) => {
          const entry: Record<string, number> = {};
          for (const s of series) {
            const v = resolveVal(row[s.id]);
            entry[s.id] = v !== null ? Math.max(0, v) : 0;
          }
          return entry;
        }),
      )
    : [];

  // Linear regression trendline on primary series (vertical & grouped bar)
  const primarySeries = series[0];
  const barRegPairs: [number, number][] = [];
  if (chart.analysis.regression.enabled && !isStacked && primarySeries) {
    dataset.rows.forEach((row, idx) => {
      const v = resolveVal(row[primarySeries.id]);
      if (v !== null) barRegPairs.push([idx + 1, v]);
    });
  }
  const barRegression =
    chart.analysis.regression.enabled && !isStacked
      ? computeLinearRegression(barRegPairs)
      : null;
  let barRegCoords: { x1: number; y1: number; x2: number; y2: number } | null = null;
  if (barRegression && !yAxis.isLogActive && barRegPairs.length >= 2) {
    const firstX = barRegPairs[0][0];
    const lastX = barRegPairs[barRegPairs.length - 1][0];
    const x1Cat = categories[firstX - 1];
    const x2Cat = categories[lastX - 1];
    if (x1Cat && x2Cat) {
      barRegCoords = {
        x1: (xBand(x1Cat) ?? plotLeft) + xBand.bandwidth() / 2,
        y1: yAxis.scale(barRegression.predict(firstX)),
        x2: (xBand(x2Cat) ?? plotRight) + xBand.bandwidth() / 2,
        y2: yAxis.scale(barRegression.predict(lastX)),
      };
    }
  }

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
      <line
        x1={plotLeft}
        y1={plotTop}
        x2={plotLeft}
        y2={plotBottom}
        stroke={ink.axis}
        strokeWidth={1.5}
      />
      <line
        x1={plotLeft}
        y1={baselineY}
        x2={plotRight}
        y2={baselineY}
        stroke={ink.axis}
        strokeWidth={1.5}
      />

      {/* Y Ticks */}
      {yAxis.ticks.map((tick) => {
        const gy = yAxis.scale(tick);
        return (
          <g key={`yt-${tick}`} data-y-tick={tick}>
            {chart.style.showTickMarks ? (
              <line
                x1={plotLeft - 6}
                y1={gy}
                x2={plotLeft}
                y2={gy}
                stroke={ink.axis}
                strokeWidth={1.5}
              />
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

      {/* X Category Labels with Collision Handling (rotation 0/45/90 & auto-wrap) */}
      {categories.map((catKey) => {
        const cx = (xBand(catKey) ?? 0) + xBand.bandwidth() / 2;
        const maxChars = Math.max(8, Math.floor((xBand.step() * 0.92) / 7.8));
        return (
          <g key={`xc-${catKey}`}>
            {chart.style.showTickMarks ? (
              <line
                x1={cx}
                y1={plotBottom}
                x2={cx}
                y2={plotBottom + 6}
                stroke={ink.axis}
                strokeWidth={1.5}
              />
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

      {/* Stacked Bars vs Vertical / Grouped Bars */}
      {isStacked
        ? stackedData.map((layer, layerIdx) => {
            const s = series[layerIdx];
            if (!s) return null;
            const isTopLayer = layerIdx === stackedData.length - 1;

            return (
              <g key={s.id} data-stack-series={s.id}>
                {layer.map((point, rowIdx) => {
                  const catKey = categories[rowIdx];
                  const catLabel = displayCategory(catKey);
                  const hl = getHighlightProps(catLabel);
                  const bx = xBand(catKey) ?? plotLeft;
                  const bw = Math.max(4, xBand.bandwidth());
                  const y0 = yAxis.scale(point[0]);
                  const y1 = yAxis.scale(point[1]);
                  const barH = Math.max(0, y0 - y1);
                  if (barH <= 0.2) return null;
                  const segVal = point[1] - point[0];

                  return (
                    <g key={`${rowIdx}-${s.id}`}>
                      <path
                        data-bar-series={s.id}
                        data-highlight-state={hl.state}
                        data-tooltip={`${catLabel} · ${s.name}: ${segVal}`}
                        d={buildRoundedBarPath(
                          bx,
                          y1,
                          bw,
                          barH,
                          isTopLayer ? cornerRadius : 0,
                          'up',
                        )}
                        fill={s.color}
                        fillOpacity={hl.opacity}
                      />
                      {chart.style.dataLabels.enabled && barH >= 18 ? (
                        <text
                          x={bx + bw / 2}
                          y={y1 + barH / 2 + 4}
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fillOpacity={hl.labelOpacity}
                          fontSize={11.5}
                          fontWeight={600}
                        >
                          {formatDataLabel(segVal, chart.style.dataLabels.decimals)}
                        </text>
                      ) : null}
                    </g>
                  );
                })}
              </g>
            );
          })
        : dataset.rows.map((row, rowIdx) => {
            const catKey = categories[rowIdx];
            const catLabel = displayCategory(catKey);
            const hl = getHighlightProps(catLabel);
            const groupX = xBand(catKey) ?? plotLeft;
            const barW = Math.max(4, subBand.bandwidth());

            return series.map((s) => {
              const val = resolveVal(row[s.id]);
              if (val === null) return null;
              if (yAxis.isLogActive && val <= 0) return null;
              const bx = groupX + (subBand(s.id) ?? 0);
              const valY = yAxis.scale(val);
              const topY = Math.min(baselineY, valY);
              const barH = Math.max(1.5, Math.abs(baselineY - valY));

              return (
                <g key={`${rowIdx}-${s.id}`}>
                  <path
                    data-bar-series={s.id}
                    data-highlight-state={hl.state}
                    data-tooltip={`${catLabel} · ${s.name}: ${val}`}
                    d={buildRoundedBarPath(
                      bx,
                      topY,
                      barW,
                      barH,
                      cornerRadius,
                      val >= 0 ? 'up' : 'down',
                    )}
                    fill={s.color}
                    fillOpacity={hl.opacity}
                  />
                  {chart.style.dataLabels.enabled ? (
                    <text
                      x={bx + barW / 2}
                      y={val >= 0 ? topY - 8 : topY + barH + 15}
                      textAnchor="middle"
                      fill={ink.primary}
                      fillOpacity={hl.labelOpacity}
                      fontSize={12}
                      fontWeight={600}
                    >
                      {formatDataLabel(val, chart.style.dataLabels.decimals)}
                    </text>
                  ) : null}
                </g>
              );
            });
          })}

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

      {barRegression && barRegCoords ? (
        <RegressionLayer
          regression={barRegression}
          config={chart.analysis.regression}
          x1Px={barRegCoords.x1}
          y1Px={barRegCoords.y1}
          x2Px={barRegCoords.x2}
          y2Px={barRegCoords.y2}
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
