import { beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { App } from '@/app/App';
import { useProjectStore } from '@/store/useProjectStore';
import { COLOR_SCHEME_STORAGE_KEY, useUiStore } from '@/store/useUiStore';

describe('Milestone 5 — Analytics Controls, Overlays & Developer Credit Stamp', () => {
  beforeEach(() => {
    cleanup();
    window.localStorage.removeItem(COLOR_SCHEME_STORAGE_KEY);
    useProjectStore.getState().resetProject();
    useProjectStore.temporal.getState().clear();
    useUiStore.getState().resetUiState();
  });

  it('renders the clickable "by Nafis" developer credit linking to https://im-nafis.vercel.app/', () => {
    render(<App />);
    const creditLink = screen.getByRole('link', { name: 'Nafis' }) as HTMLAnchorElement;
    expect(creditLink.href).toBe('https://im-nafis.vercel.app/');
    expect(creditLink.target).toBe('_blank');
    expect(creditLink.rel).toContain('noopener');
  });

  it('renders Error Bars, Linear Regression, Reference Line, Log Scale, and Summary Box inside #imd-export-root', () => {
    render(<App />);
    act(() => {
      useProjectStore.getState().loadSampleData('plant-growth-academic');
    });

    fireEvent.click(screen.getByRole('tab', { name: 'Analisis' }));

    // Enable Error Bars, Linear Regression, Summary Box
    fireEvent.click(screen.getByLabelText(/Tampilkan Error Bars/i));
    fireEvent.click(screen.getByLabelText(/Garis Tren Regresi Linear/i));
    fireEvent.click(screen.getByLabelText(/Sematkan Kotak Statistik/i));

    // Add a Reference Line at Y = 10
    fireEvent.change(screen.getByLabelText('Nilai garis referensi'), {
      target: { value: '10' },
    });
    fireEvent.change(screen.getByLabelText('Label garis referensi'), {
      target: { value: 'Ambang' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Tambah Garis/i }));

    const svg = document.getElementById('imd-export-root')!;
    expect(svg.querySelector('[data-analysis-layer="error-bars"]')).not.toBeNull();
    expect(svg.querySelector('[data-analysis-layer="regression"]')).not.toBeNull();
    expect(svg.querySelector('[data-analysis-layer="summary-box"]')).not.toBeNull();
    expect(svg.querySelector('[data-analysis-layer="reference-lines"]')).not.toBeNull();

    // Toggle Log10 scale
    fireEvent.click(screen.getByLabelText(/Skala Logaritmik Sumbu Y/i));
    expect(useProjectStore.getState().project.charts[0].scales.y.isLog).toBe(true);
  });

  it('supports negative/decimal axis bounds, X/Y ref lines above range, Bar/Horizontal/Combo overlays, Pie legend, and decimal cell typing', () => {
    render(<App />);
    act(() => {
      useProjectStore.getState().loadSampleData('plant-growth-academic');
    });

    // 1. Typing decimal value step-by-step in DataTab cell must NOT eat the decimal dot
    const cellInput = screen.getByLabelText('Baris 1 kolom Kontrol (cm)') as HTMLInputElement;
    fireEvent.focus(cellInput);
    fireEvent.change(cellInput, { target: { value: '12.' } });
    expect(cellInput.value).toBe('12.');
    fireEvent.change(cellInput, { target: { value: '12.5' } });
    fireEvent.blur(cellInput);
    expect(useProjectStore.getState().project.dataset.rows[0].col_y1).toBe(12.5);

    // 2. Single-chart (1x1) mode exposes Series Y checkboxes in Tipe Grafik
    fireEvent.click(screen.getByRole('tab', { name: 'Tipe Grafik' }));
    expect(screen.getByText('Seri Y Aktif:')).toBeTruthy();

    // Switch to Bar Vertikal -> Regression & X/Y Reference Lines above data range MUST render
    fireEvent.click(screen.getByRole('button', { name: 'Bar Vertikal' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Analisis' }));
    fireEvent.click(screen.getByLabelText(/Garis Tren Regresi Linear/i));
    fireEvent.click(screen.getByLabelText(/Sematkan Kotak Statistik/i));

    // Add Y = 30 (above data max 18.6) -> auto-axis expands to keep it visible
    fireEvent.change(screen.getByLabelText('Nilai garis referensi'), { target: { value: '30' } });
    fireEvent.click(screen.getByRole('button', { name: /Tambah Garis/i }));

    // Add X = 2 reference line -> renders on categorical Bar chart
    fireEvent.change(screen.getByLabelText('Sumbu garis referensi'), { target: { value: 'x' } });
    fireEvent.change(screen.getByLabelText('Nilai garis referensi'), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: /Tambah Garis/i }));

    const svg = document.getElementById('imd-export-root')!;
    expect(svg.querySelector('[data-analysis-layer="regression"]')).not.toBeNull();
    expect(svg.querySelectorAll('[data-reference-line]').length).toBe(2);

    // Typing negative Min & decimal Step must NOT eat '-' or '.'
    const minInput = screen.getByLabelText('Batas minimum sumbu Y') as HTMLInputElement;
    fireEvent.change(minInput, { target: { value: '-' } });
    expect(minInput.value).toBe('-');
    fireEvent.change(minInput, { target: { value: '-5' } });
    expect(useProjectStore.getState().project.charts[0].scales.y.min).toBe(-5);

    const stepInput = screen.getByLabelText('Interval step sumbu Y') as HTMLInputElement;
    fireEvent.change(stepInput, { target: { value: '2.' } });
    expect(stepInput.value).toBe('2.');
    fireEvent.change(stepInput, { target: { value: '2.5' } });
    expect(useProjectStore.getState().project.charts[0].scales.y.step).toBe(2.5);

    // 3. Switch to Bar Horizontal -> Reference Lines, Error Bars, Summary Box & Log10 work
    fireEvent.click(screen.getByRole('button', { name: /Reset ke Auto/i }));
    fireEvent.click(screen.getByLabelText(/Tampilkan Error Bars/i));
    fireEvent.click(screen.getByRole('tab', { name: 'Tipe Grafik' }));
    fireEvent.click(screen.getByRole('button', { name: 'Bar Horizontal' }));
    expect(svg.querySelector('[data-analysis-layer="error-bars"]')).not.toBeNull();
    expect(svg.querySelector('[data-analysis-layer="reference-lines"]')).not.toBeNull();
    expect(svg.querySelector('[data-analysis-layer="summary-box"]')).not.toBeNull();

    // 4. Switch to Pie Chart -> Legend renders & responds to Gaya -> Legenda
    fireEvent.click(screen.getByRole('button', { name: 'Pie Chart' }));
    expect(svg.querySelector('[data-chart-legend]')).not.toBeNull();
    fireEvent.click(screen.getByRole('tab', { name: 'Gaya' }));
    fireEvent.change(screen.getByLabelText('Posisi legenda'), { target: { value: 'none' } });
    expect(svg.querySelector('[data-chart-legend]')).toBeNull();
  });

  it('displays Quick Statistical Test (One-Way ANOVA p < 0.001) and places Significance Bracket via 1-click button and AnnotationToolbar chips', () => {
    render(<App />);
    act(() => {
      useProjectStore.getState().loadSampleData('replicate-drug-response');
    });

    fireEvent.click(screen.getByRole('tab', { name: 'Analisis' }));
    const statsCard = document.querySelector('[data-quick-inference="true"]');
    expect(statsCard).not.toBeNull();
    expect(statsCard?.textContent).toContain('One-Way ANOVA');
    expect(statsCard?.textContent).toContain('< 0.001');
    expect(statsCard?.textContent).toContain('***');

    // 1-click "+ Bracket" drops a significance-bracket annotation onto canvas & opens AnnotationToolbar
    // Switch canvas to dark first to prove bracket inherits high-contrast light ink (#F8FAFC)
    act(() => {
      useProjectStore.getState().setCanvasBackground({ type: 'solid', color: '#0F172A' });
    });
    fireEvent.click(screen.getByRole('button', { name: /\+ Bracket/i }));
    const svg = document.getElementById('imd-export-root')!;
    const bracket = svg.querySelector('[data-annotation-type="significance-bracket"]');
    expect(bracket).not.toBeNull();
    expect(bracket?.textContent).toContain('***');
    expect(bracket?.querySelector('path[data-bracket-path="true"]')?.getAttribute('stroke')).toBe(
      '#F8FAFC',
    );

    // Quick preset chips in AnnotationToolbar update label cleanly
    fireEvent.click(screen.getByRole('button', { name: 'ns' }));
    expect(
      svg.querySelector('[data-annotation-type="significance-bracket"]')?.textContent,
    ).toContain('ns');
  });
});
