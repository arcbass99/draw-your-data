import { describe, expect, it } from 'vitest';
import {
  computeXAxisBottomMargin,
  wrapLabelText,
} from '@/engine/typography/axisLabelWrap';

describe('Visual Collision Handling (Axis Rotation & Text Wrap)', () => {
  it('wraps long scientific species or category labels cleanly across multiple lines', () => {
    const lines = wrapLabelText('Arabidopsis thaliana (Kontrol)', 12, 3);
    expect(lines.length).toBeGreaterThanOrEqual(2);
    expect(lines.length).toBeLessThanOrEqual(3);
    expect(lines.every((line) => line.length <= 12)).toBe(true);
  });

  it('keeps short labels on a single line', () => {
    expect(wrapLabelText('Q1', 12, 3)).toEqual(['Q1']);
  });

  it('expands bottom margin dynamically for 45°, 90°, and multi-line wrapped labels', () => {
    const longLabels = ['Arabidopsis thaliana', 'Oryza sativa indica', 'Zea mays'];
    const flatMargin = computeXAxisBottomMargin(['Q1', 'Q2'], 0, false, 120);
    const wrappedMargin = computeXAxisBottomMargin(longLabels, 0, true, 90);
    const deg45Margin = computeXAxisBottomMargin(longLabels, 45, true, 90);
    const deg90Margin = computeXAxisBottomMargin(longLabels, 90, true, 90);

    expect(flatMargin).toBe(62);
    expect(wrappedMargin).toBeGreaterThan(flatMargin);
    expect(deg45Margin).toBeGreaterThan(flatMargin);
    expect(deg90Margin).toBeGreaterThan(deg45Margin);
  });
});
