import type { LegendPosition } from '@/types/project';
import type { SeriesDescriptor } from '@/engine/charts/types';
import { renderRichSvgText } from '@/engine/typography/richTextSvg';

export interface ChartLegendProps {
  series: SeriesDescriptor[];
  position: LegendPosition;
  x: number;
  y: number;
  width: number;
  inkColor: string;
  fontFamily: string;
  fontScale?: number;
  variant?: 'swatch' | 'line';
}

export function ChartLegend({
  series,
  position,
  x,
  y,
  width,
  inkColor,
  fontFamily,
  fontScale = 1,
  variant = 'swatch',
}: ChartLegendProps) {
  if (position === 'none' || series.length <= 1) {
    return null;
  }

  const labelSize = Math.round(13 * fontScale * 10) / 10;
  // Approximate horizontal pill spacing for clean SVG layout without DOM measurement
  const itemWidths = series.map((s) =>
    Math.max(84, s.name.length * (8.2 * fontScale) + 34),
  );
  const totalW = itemWidths.reduce((sum, w) => sum + w, 0);

  let cursorX = x;
  if (position === 'top-right') {
    cursorX = Math.max(x, x + width - totalW);
  } else if (position === 'top' || position === 'bottom') {
    cursorX = Math.max(x, x + (width - totalW) / 2);
  }

  return (
    <g data-chart-legend={position} fontFamily={fontFamily}>
      {series.map((item, idx) => {
        const itemX = cursorX;
        cursorX += itemWidths[idx];
        return (
          <g key={item.id} transform={`translate(${itemX}, ${y})`}>
            {variant === 'line' ? (
              <>
                <line
                  x1={0}
                  y1={6}
                  x2={16}
                  y2={6}
                  stroke={item.color}
                  strokeWidth={2.75}
                  strokeLinecap="round"
                />
                <circle cx={8} cy={6} r={3.25} fill={item.color} />
              </>
            ) : (
              <rect x={0} y={0} width={12} height={12} rx={3} fill={item.color} />
            )}
            <text
              x={variant === 'line' ? 22 : 18}
              y={10.5}
              fill={inkColor}
              fontSize={labelSize}
              fontWeight={500}
            >
              {renderRichSvgText(item.name)}
            </text>
          </g>
        );
      })}
    </g>
  );
}
