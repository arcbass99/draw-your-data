import { beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { App } from '@/app/App';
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
});
