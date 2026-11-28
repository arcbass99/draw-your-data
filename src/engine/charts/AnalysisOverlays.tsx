import type { ScaleContinuousNumeric } from 'd3-scale';
import type {
  ReferenceLine,
  RegressionConfig,
  SummaryBoxPosition,
} from '@/types/project';
import type {
  LinearRegressionResult,
  SummaryStats,
} from '@/engine/stats/calculations';
import type { ChartInkPalette } from '@/engine/charts/types';

export interface ErrorBarDatum {
  key: string;
  xPx: number;
  yLowPx: number;
  yHighPx: number;
  color: string;
}

export function ErrorBarsLayer({
  bars,
  capWidth = 10,
}: {
  bars: ErrorBarDatum[];
  capWidth?: number;
}) {
  if (bars.length === 0) return null;
  const halfCap = capWidth / 2;

  return (
    <g data-analysis-layer="error-bars">
      {bars.map((bar) => (
        <g key={bar.key} stroke={bar.color} strokeWidth={1.75} strokeLinecap="round">
          <line x1={bar.xPx} y1={bar.yLowPx} x2={bar.xPx} y2={bar.yHighPx} />
          <line
            x1={bar.xPx - halfCap}
            y1={bar.yHighPx}
            x2={bar.xPx + halfCap}
            y2={bar.yHighPx}
          />
          <line
            x1={bar.xPx - halfCap}
            y1={bar.yLowPx}
            x2={bar.xPx + halfCap}
            y2={bar.yLowPx}
          />
        </g>
      ))}
    </g>
  );
}

export interface HorizontalErrorBarDatum {
  key: string;
  yPx: number;
  xLowPx: number;
  xHighPx: number;
  color: string;
}

export function HorizontalErrorBarsLayer({
  bars,
  capWidth = 10,
}: {
  bars: HorizontalErrorBarDatum[];
  capWidth?: number;
}) {
  if (bars.length === 0) return null;
  const halfCap = capWidth / 2;

  return (
    <g data-analysis-layer="error-bars">
      {bars.map((bar) => (
        <g key={bar.key} stroke={bar.color} strokeWidth={1.75} strokeLinecap="round">
          <line x1={bar.xLowPx} y1={bar.yPx} x2={bar.xHighPx} y2={bar.yPx} />
          <line
            x1={bar.xHighPx}
            y1={bar.yPx - halfCap}
            x2={bar.xHighPx}
            y2={bar.yPx + halfCap}
          />
          <line
            x1={bar.xLowPx}
            y1={bar.yPx - halfCap}
            x2={bar.xLowPx}
            y2={bar.yPx + halfCap}
          />
        </g>
      ))}
    </g>
  );
}

export function RegressionLayer({
  regression,
  config,
  x1Px,
  y1Px,
  x2Px,
  y2Px,
  plotRight,
  plotTop,
  color,
  ink,
  fontFamily,
}: {
  regression: LinearRegressionResult | null;
  config: RegressionConfig;
  x1Px: number;
  y1Px: number;
  x2Px: number;
  y2Px: number;
  plotRight: number;
  plotTop: number;
  color: string;
  ink: ChartInkPalette;
  fontFamily: string;
}) {
  if (!config.enabled || !regression) return null;

  const badgeParts: string[] = [];
  if (config.showEquation) badgeParts.push(regression.equation);
  if (config.showRSquared) badgeParts.push(regression.rSquaredLabel);
  const badgeText = badgeParts.join('  |  ');

  const badgeW = Math.max(120, badgeText.length * 7.2 + 22);
  const badgeX = plotRight - badgeW - 6;
  const badgeY = plotTop + 6;

  return (
    <g data-analysis-layer="regression" fontFamily={fontFamily}>
      <line
        x1={x1Px}
        y1={y1Px}
        x2={x2Px}
        y2={y2Px}
        stroke={color}
        strokeWidth={2.25}
        strokeDasharray="7 5"
        strokeOpacity={0.9}
      />
      {badgeText ? (
        <g transform={`translate(${badgeX}, ${badgeY})`}>
          <rect
            x={0}
            y={0}
            width={badgeW}
            height={26}
            rx={6}
            fill={ink.markerStroke}
            fillOpacity={0.92}
            stroke={color}
            strokeWidth={1.25}
          />
          <text
            x={badgeW / 2}
            y={17}
            textAnchor="middle"
            fill={ink.primary}
            fontSize={12}
            fontWeight={600}
          >
            {badgeText}
          </text>
        </g>
      ) : null}
    </g>
  );
}

export function ReferenceLinesLayer({
  lines,
  yScale,
  xScale,
  xIndexToPx,
  swapAxes = false,
  plotLeft,
  plotRight,
  plotTop,
  plotBottom,
  fontFamily,
}: {
  lines: ReferenceLine[];
  yScale?: ScaleContinuousNumeric<number, number>;
  xScale?: ScaleContinuousNumeric<number, number>;
  /** Optional 1-based category index resolver for categorical X reference lines */
  xIndexToPx?: (oneBasedIndex: number) => number | undefined;
  /** When true (Horizontal Bar), numeric Y reference lines map onto horizontal xScale */
  swapAxes?: boolean;
  plotLeft: number;
  plotRight: number;
  plotTop: number;
  plotBottom: number;
  ink?: ChartInkPalette;
  fontFamily: string;
}) {
  if (lines.length === 0) return null;

  return (
    <g data-analysis-layer="reference-lines" fontFamily={fontFamily}>
      {lines.map((refLine) => {
        const stroke = refLine.color ?? '#DC2626';

        // Horizontal Bar mode: Y threshold maps to vertical line on horizontal numeric scale
        if (swapAxes && refLine.axis === 'y' && xScale) {
          const [d0, d1] = xScale.domain();
          if (refLine.value < Math.min(d0, d1) || refLine.value > Math.max(d0, d1)) {
            return null;
          }
          const xPx = xScale(refLine.value);
          if (!Number.isFinite(xPx)) return null;
          return (
            <g key={refLine.id} data-reference-line={refLine.id}>
              <line
                x1={xPx}
                y1={plotTop}
                x2={xPx}
                y2={plotBottom}
                stroke={stroke}
                strokeWidth={1.75}
                strokeDasharray={refLine.dashed ? '6 4' : undefined}
              />
              {refLine.label ? (
                <text
                  x={xPx + 6}
                  y={plotTop + 14}
                  textAnchor="start"
                  fill={stroke}
                  fontSize={11.5}
                  fontWeight={700}
                >
                  {refLine.label} ({refLine.value})
                </text>
              ) : null}
            </g>
          );
        }

        if (refLine.axis === 'y' && yScale) {
          const [d0, d1] = yScale.domain();
          if (refLine.value < Math.min(d0, d1) || refLine.value > Math.max(d0, d1)) {
            return null;
          }
          const yPx = yScale(refLine.value);
          if (!Number.isFinite(yPx)) return null;
          return (
            <g key={refLine.id} data-reference-line={refLine.id}>
              <line
                x1={plotLeft}
                y1={yPx}
                x2={plotRight}
                y2={yPx}
                stroke={stroke}
                strokeWidth={1.75}
                strokeDasharray={refLine.dashed ? '6 4' : undefined}
              />
              {refLine.label ? (
                <g transform={`translate(${plotRight - 6}, ${yPx - 7})`}>
                  <text
                    x={0}
                    y={0}
                    textAnchor="end"
                    fill={stroke}
                    fontSize={11.5}
                    fontWeight={700}
                  >
                    {refLine.label} ({refLine.value})
                  </text>
                </g>
              ) : null}
            </g>
          );
        }

        if (refLine.axis === 'x') {
          let xPx: number | undefined;
          if (xScale) {
            const [d0, d1] = xScale.domain();
            if (refLine.value >= Math.min(d0, d1) && refLine.value <= Math.max(d0, d1)) {
              xPx = xScale(refLine.value);
            }
          } else if (xIndexToPx) {
            xPx = xIndexToPx(refLine.value);
          }
          if (xPx === undefined || !Number.isFinite(xPx)) return null;
          return (
            <g key={refLine.id} data-reference-line={refLine.id}>
              <line
                x1={xPx}
                y1={plotTop}
                x2={xPx}
                y2={plotBottom}
                stroke={stroke}
                strokeWidth={1.75}
                strokeDasharray={refLine.dashed ? '6 4' : undefined}
              />
              {refLine.label ? (
                <text
                  x={xPx + 6}
                  y={plotTop + 14}
                  textAnchor="start"
                  fill={stroke}
                  fontSize={11.5}
                  fontWeight={700}
                >
                  {refLine.label} ({refLine.value})
                </text>
              ) : null}
            </g>
          );
        }

        return null;
      })}
    </g>
  );
}

export function SummaryStatsBox({
  stats,
  enabled,
  position,
  plotLeft,
  plotRight,
  plotTop,
  plotBottom,
  ink,
  fontFamily,
}: {
  stats: SummaryStats | null;
  enabled: boolean;
  position: SummaryBoxPosition;
  plotLeft: number;
  plotRight: number;
  plotTop: number;
  plotBottom: number;
  ink: ChartInkPalette;
  fontFamily: string;
}) {
  if (!enabled || !stats) return null;

  const boxW = 166;
  const boxH = 104;
  const pad = 10;

  let x = plotRight - boxW - pad;
  let y = plotBottom - boxH - pad;
  if (position === 'top-left') {
    x = plotLeft + pad;
    y = plotTop + pad;
  } else if (position === 'top-right') {
    x = plotRight - boxW - pad;
    y = plotTop + pad;
  } else if (position === 'bottom-left') {
    x = plotLeft + pad;
    y = plotBottom - boxH - pad;
  }

  const rows: [string, string][] = [
    ['n', String(stats.n)],
    ['Mean', stats.mean.toFixed(2)],
    ['Median', stats.median.toFixed(2)],
    ['SD', stats.sd.toFixed(2)],
    ['Min / Max', `${stats.min.toFixed(1)} / ${stats.max.toFixed(1)}`],
  ];

  return (
    <g
      data-analysis-layer="summary-box"
      transform={`translate(${x}, ${y})`}
      fontFamily={fontFamily}
    >
      <rect
        x={0}
        y={0}
        width={boxW}
        height={boxH}
        rx={8}
        fill={ink.markerStroke}
        fillOpacity={0.94}
        stroke={ink.grid}
        strokeWidth={1.25}
      />
      <text x={10} y={17} fill={ink.primary} fontSize={11} fontWeight={700}>
        Ringkasan Statistik
      </text>
      <line x1={10} y1={23} x2={boxW - 10} y2={23} stroke={ink.grid} strokeWidth={1} />
      {rows.map(([label, val], idx) => (
        <g key={label} transform={`translate(10, ${38 + idx * 14.5})`}>
          <text x={0} y={0} fill={ink.muted} fontSize={10.5} fontWeight={500}>
            {label}
          </text>
          <text
            x={boxW - 20}
            y={0}
            textAnchor="end"
            fill={ink.primary}
            fontSize={10.5}
            fontWeight={600}
          >
            {val}
          </text>
        </g>
      ))}
    </g>
  );
}
