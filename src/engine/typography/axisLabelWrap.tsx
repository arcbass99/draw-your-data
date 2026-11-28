import type { TickRotation } from '@/types/project';

/**
 * Splits a long category label into wrapped lines on word boundaries so adjacent
 * SVG axis ticks never collide.
 */
export function wrapLabelText(
  label: string,
  maxCharsPerLine: number,
  maxLines = 3,
): string[] {
  const clean = label.trim();
  if (!clean) return [''];
  const limit = Math.max(6, Math.floor(maxCharsPerLine));
  if (clean.length <= limit) return [clean];

  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      if (word.length > limit) {
        current = `${word.slice(0, limit - 1)}…`;
      } else {
        current = word;
      }
      continue;
    }

    if (`${current} ${word}`.length <= limit) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      if (lines.length >= maxLines) {
        const lastIdx = lines.length - 1;
        if (!lines[lastIdx].endsWith('…')) {
          lines[lastIdx] = `${lines[lastIdx].slice(0, Math.max(1, limit - 1))}…`;
        }
        return lines;
      }
      current = word.length > limit ? `${word.slice(0, limit - 1)}…` : word;
    }
  }

  if (current) {
    lines.push(current);
  }

  return lines.slice(0, maxLines);
}

/**
 * Dynamically calculates safe bottom plot margin so rotated (45° / 90°) or wrapped
 * X-axis tick labels never collide with the X-axis title or clip off the bottom edge.
 */
export function computeXAxisBottomMargin(
  labels: string[],
  rotation: TickRotation,
  wrapLabels: boolean,
  approxSlotWidth: number,
): number {
  const longestLen = labels.reduce((max, lbl) => Math.max(max, lbl.trim().length), 0);
  if (rotation === 90) {
    return Math.min(165, Math.max(76, Math.round(Math.min(longestLen, 20) * 6.8 + 46)));
  }
  if (rotation === 45) {
    return Math.min(145, Math.max(74, Math.round(Math.min(longestLen, 22) * 5.1 + 46)));
  }
  if (wrapLabels) {
    const maxChars = Math.max(8, Math.floor(approxSlotWidth / 7.8));
    const maxLineCount = labels.reduce(
      (max, lbl) => Math.max(max, wrapLabelText(lbl, maxChars, 3).length),
      1,
    );
    return 62 + Math.max(0, maxLineCount - 1) * 16;
  }
  return 62;
}

export interface AxisTickLabelProps {
  x: number;
  y: number;
  label: string;
  rotation: TickRotation;
  wrapLabels: boolean;
  maxCharsPerLine: number;
  fill: string;
  fontSize: number;
  fontFamily: string;
}

/**
 * Pure SVG X-axis tick label supporting 0°, 45°, 90° rotation and multi-line `<tspan>` wrapping.
 */
export function AxisTickLabel({
  x,
  y,
  label,
  rotation,
  wrapLabels,
  maxCharsPerLine,
  fill,
  fontSize,
  fontFamily,
}: AxisTickLabelProps) {
  if (rotation === 45) {
    const truncated = label.length > 24 ? `${label.slice(0, 23)}…` : label;
    return (
      <text
        x={x}
        y={y}
        transform={`rotate(-45, ${x}, ${y})`}
        textAnchor="end"
        fill={fill}
        fontSize={fontSize}
        fontFamily={fontFamily}
        data-tick-rotation="45"
      >
        {truncated}
      </text>
    );
  }

  if (rotation === 90) {
    const truncated = label.length > 22 ? `${label.slice(0, 21)}…` : label;
    return (
      <text
        x={x}
        y={y}
        transform={`rotate(-90, ${x}, ${y})`}
        textAnchor="end"
        dy="0.35em"
        fill={fill}
        fontSize={fontSize}
        fontFamily={fontFamily}
        data-tick-rotation="90"
      >
        {truncated}
      </text>
    );
  }

  const lines = wrapLabels ? wrapLabelText(label, maxCharsPerLine, 3) : [label];
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      fill={fill}
      fontSize={fontSize}
      fontFamily={fontFamily}
      data-tick-rotation="0"
    >
      {lines.map((line, idx) => (
        <tspan key={idx} x={x} dy={idx === 0 ? 0 : '1.18em'}>
          {line}
        </tspan>
      ))}
    </text>
  );
}
