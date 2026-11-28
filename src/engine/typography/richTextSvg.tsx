import type { ReactNode } from 'react';

interface TextSegment {
  kind: 'normal' | 'sub' | 'sup';
  value: string;
}

const SCRIPT_PATTERN = /(_\{[^}]+\}|\^\{[^}]+\})/g;

export function parseScientificText(input: string): TextSegment[] {
  if (!input) return [];
  const parts = input.split(SCRIPT_PATTERN).filter(Boolean);
  return parts.map((part): TextSegment => {
    if (part.startsWith('_{') && part.endsWith('}')) {
      return { kind: 'sub', value: part.slice(2, -1) };
    }
    if (part.startsWith('^{') && part.endsWith('}')) {
      return { kind: 'sup', value: part.slice(2, -1) };
    }
    return { kind: 'normal', value: part };
  });
}

/**
 * Renders scientific notation strings (e.g. `CO_{2}`, `cm^{2}`) into pure SVG `<tspan>`
 * nodes, resetting baseline `dy` cleanly on subsequent normal text segments.
 */
export function renderRichSvgText(input: string): ReactNode {
  const segments = parseScientificText(input);
  let pendingBaselineReset = 0;

  return segments.map((seg, index) => {
    if (seg.kind === 'sub') {
      const dy = pendingBaselineReset + 0.28;
      pendingBaselineReset = -0.28;
      return (
        <tspan key={index} dy={`${dy}em`} fontSize="0.72em">
          {seg.value}
        </tspan>
      );
    }

    if (seg.kind === 'sup') {
      const dy = pendingBaselineReset - 0.36;
      pendingBaselineReset = 0.36;
      return (
        <tspan key={index} dy={`${dy}em`} fontSize="0.72em">
          {seg.value}
        </tspan>
      );
    }

    const reset = pendingBaselineReset;
    pendingBaselineReset = 0;
    return (
      <tspan key={index} dy={reset !== 0 ? `${reset}em` : undefined}>
        {seg.value}
      </tspan>
    );
  });
}
