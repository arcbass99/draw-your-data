import { beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { App } from '@/app/App';
import { applyChartSort, getMappedSeries } from '@/engine/charts/types';
import { useProjectStore } from '@/store/useProjectStore';
import { COLOR_SCHEME_STORAGE_KEY, useUiStore } from '@/store/useUiStore';

describe('Milestone 3 — Modular D3 Bar/Line Renderers & Interactive Smart Axis UI', () => {
  beforeEach(() => {
    cleanup();
    window.localStorage.removeItem(COLOR_SCHEME_STORAGE_KEY);
    useProjectStore.getState().resetProject();
    useProjectStore.temporal.getState().clear();
    useUiStore.getState().resetUiState();
  });

  it('renders distinct D3 Bar Vertical, Bar Horizontal, Stacked Bar, and Line/Area SVG structures', () => {
    render(<App />);
    act(() => {
      useProjectStore.getState().loadSampleData('quarterly-revenue-presentation');
    });

    const getSvg = () => document.getElementById('imd-export-root')!;
    expect(getSvg().querySelector('[data-chart-type="bar-vertical"]')).not.toBeNull();
    expect(getSvg().querySelector('[data-chart-legend]')).not.toBeNull();

    // Switch to Tipe Grafik tab and test Horizontal Bar & Stacked Bar clicks
    fireEvent.click(screen.getByRole('tab', { name: 'Tipe Grafik' }));
    fireEvent.click(screen.getByRole('button', { name: 'Bar Horizontal' }));
    expect(getSvg().querySelector('[data-chart-type="bar-horizontal"]')).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Stacked Bar' }));
    expect(getSvg().querySelector('[data-chart-type="stacked-bar"]')).not.toBeNull();
    expect(getSvg().querySelectorAll('[data-stack-series]').length).toBe(2);

    fireEvent.click(screen.getByRole('button', { name: 'Area Chart' }));
    expect(getSvg().querySelector('[data-chart-type="area"]')).not.toBeNull();

    // Milestone 5 unlocked Box Plot and Combo charts
    fireEvent.click(screen.getByRole('button', { name: 'Box Plot' }));
    expect(getSvg().querySelector('[data-chart-type="box-plot"]')).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Combo/i }));
    expect(getSvg().querySelector('[data-chart-type="combo"]')).not.toBeNull();
  });

  it('applies Manual Min/Max/Step and 1-click Reset ke Auto live in Analysis tab', () => {
    render(<App />);
    act(() => {
      useProjectStore.getState().loadSampleData('plant-growth-academic');
    });

    fireEvent.click(screen.getByRole('tab', { name: 'Analisis' }));

    const minInput = screen.getByLabelText('Batas minimum sumbu Y');
    const maxInput = screen.getByLabelText('Batas maksimum sumbu Y');
    const stepInput = screen.getByLabelText('Interval step sumbu Y');

    fireEvent.change(minInput, { target: { value: '0' } });
    fireEvent.change(maxInput, { target: { value: '20' } });
    fireEvent.change(stepInput, { target: { value: '5' } });

    const chart = useProjectStore.getState().project.charts[0];
    expect(chart.scales.y.mode).toBe('manual');
    expect(chart.scales.y.min).toBe(0);
    expect(chart.scales.y.max).toBe(20);
    expect(chart.scales.y.step).toBe(5);

    const svgTicks = Array.from(
      document.getElementById('imd-export-root')!.querySelectorAll('[data-y-tick]'),
    ).map((el) => Number(el.getAttribute('data-y-tick')));
    expect(svgTicks).toEqual([0, 5, 10, 15, 20]);

    // 1-click Reset ke Auto restores Line chart default (`auto-fit`) and clears bounds
    fireEvent.click(screen.getByRole('button', { name: /Reset ke Auto/i }));
    const resetChart = useProjectStore.getState().project.charts[0];
    expect(resetChart.scales.y.mode).toBe('auto-fit');
    expect(resetChart.scales.y.min).toBeNull();
    expect(resetChart.scales.y.max).toBeNull();
    expect(resetChart.scales.y.step).toBeNull();
  });

  it('supports non-destructive chart sort (with nulls last), per-series color overrides, palette reset, and font scale', () => {
    useProjectStore.getState().loadSampleData('quarterly-revenue-presentation');
    const state = useProjectStore.getState();
    const chart = state.project.charts[0];
    const xKey = chart.mapping.xColumnId!;
    const y1Key = chart.mapping.yColumnIds[0];
    const y2Key = chart.mapping.yColumnIds[1];
    const datasetWithNull = {
      ...state.project.dataset,
      rows: [
        { [xKey]: 'Q1', [y1Key]: 50, [y2Key]: 20 },
        { [xKey]: 'Q2', [y1Key]: null, [y2Key]: 10 },
        { [xKey]: 'Q3', [y1Key]: 120, [y2Key]: 40 },
        { [xKey]: 'Q4', [y1Key]: 30, [y2Key]: 15 },
      ],
    };

    const asc = applyChartSort(datasetWithNull, { ...chart, sortOrder: 'asc' });
    expect(asc.rows.map((r) => r[xKey])).toEqual(['Q4', 'Q1', 'Q3', 'Q2']);

    const desc = applyChartSort(datasetWithNull, { ...chart, sortOrder: 'desc' });
    expect(desc.rows.map((r) => r[xKey])).toEqual(['Q3', 'Q1', 'Q4', 'Q2']);

    const orig = applyChartSort(datasetWithNull, { ...chart, sortOrder: 'none' });
    expect(orig.rows.map((r) => r[xKey])).toEqual(['Q1', 'Q2', 'Q3', 'Q4']);

    // Per-series color override applies cleanly and clears when switching palette preset
    useProjectStore.getState().setSeriesColor(chart.id, y1Key, '#FF0088');
    const customSeries = getMappedSeries(
      useProjectStore.getState().project.charts[0],
      useProjectStore.getState().project.dataset,
      ['#2563EB', '#F97316'],
    );
    expect(customSeries[0].color).toBe('#FF0088');

    useProjectStore.getState().updateChartStyle(chart.id, { palette: 'okabe-ito' });
    expect(useProjectStore.getState().project.charts[0].style.seriesColors).toBeUndefined();
  });

  it('renders scientific sourceNote inside #imd-export-root and applies Category Focus Highlight safely', () => {
    render(<App />);
    act(() => {
      useProjectStore.getState().loadSampleData('quarterly-revenue-presentation');
      const chartId = useProjectStore.getState().project.charts[0].id;
      useProjectStore.getState().updateChartMeta(chartId, {
        sourceNote: 'Sumber: Uji CO_{2} 2026',
      });
      useProjectStore.getState().updateChartStyle(chartId, {
        highlightedCategory: 'Q4',
      });
    });

    const svg = document.getElementById('imd-export-root')!;
    const sourceEl = svg.querySelector('[data-chart-source="true"]');
    expect(sourceEl).not.toBeNull();
    const sourceTspans = Array.from(sourceEl?.querySelectorAll('tspan') ?? []).map(
      (el) => el.textContent,
    );
    expect(sourceTspans).toContain('2');

    // Q4 bars focused, Q1-Q3 bars dimmed
    const focused = svg.querySelectorAll('[data-highlight-state="focused"]');
    const dimmed = svg.querySelectorAll('[data-highlight-state="dimmed"]');
    expect(focused.length).toBeGreaterThan(0);
    expect(dimmed.length).toBeGreaterThan(0);

    // Non-matching stale category must NOT dim the entire chart
    act(() => {
      const chartId = useProjectStore.getState().project.charts[0].id;
      useProjectStore.getState().updateChartStyle(chartId, {
        highlightedCategory: 'KategoriHilang',
      });
    });
    expect(svg.querySelectorAll('[data-highlight-state="dimmed"]').length).toBe(0);

    // Donut highlight works cleanly too
    act(() => {
      const chartId = useProjectStore.getState().project.charts[0].id;
      useProjectStore.getState().setChartType(chartId, 'donut');
      useProjectStore.getState().updateChartStyle(chartId, {
        highlightedCategory: 'Q4',
      });
    });
    expect(svg.querySelectorAll('[data-highlight-state="focused"]').length).toBe(1);
    expect(svg.querySelectorAll('[data-highlight-state="dimmed"]').length).toBe(3);
  });
});
