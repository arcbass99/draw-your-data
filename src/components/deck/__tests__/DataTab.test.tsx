import { beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { App } from '@/app/App';
import { useProjectStore } from '@/store/useProjectStore';
import { COLOR_SCHEME_STORAGE_KEY, useUiStore } from '@/store/useUiStore';
import { parseTabularString } from '@/engine/stats/sanitizer';

describe('Milestone 2 — DataTab Keyboard Grid, Unit Stripper, Transpose & Missing Value Policy', () => {
  beforeEach(() => {
    cleanup();
    window.localStorage.removeItem(COLOR_SCHEME_STORAGE_KEY);
    useProjectStore.getState().resetProject();
    useProjectStore.temporal.getState().clear();
    useUiStore.getState().resetUiState();
  });

  it('supports Enter, Tab, and Arrow keyboard navigation and appends a row on Enter at bottom row', () => {
    render(<App />);
    act(() => {
      useProjectStore.getState().loadSampleData('quarterly-revenue-presentation');
    });

    const cellR1C1 = screen.getByLabelText('Baris 1 kolom Kuartal') as HTMLInputElement;
    const cellR1C2 = screen.getByLabelText('Baris 1 kolom Pendapatan (Jt)') as HTMLInputElement;
    const cellR2C1 = screen.getByLabelText('Baris 2 kolom Kuartal') as HTMLInputElement;

    cellR1C1.focus();
    fireEvent.keyDown(cellR1C1, { key: 'Tab' });
    expect(document.activeElement).toBe(cellR1C2);

    fireEvent.keyDown(cellR1C2, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(cellR1C1);

    fireEvent.keyDown(cellR1C1, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(cellR2C1);

    // Pressing Enter on the last row appends a new row automatically
    const lastRowCell = screen.getByLabelText('Baris 4 kolom Kuartal') as HTMLInputElement;
    lastRowCell.focus();
    fireEvent.keyDown(lastRowCell, { key: 'Enter' });
    expect(useProjectStore.getState().project.dataset.rows).toHaveLength(5);
  });

  it('handles direct multi-cell TSV clipboard paste inside a grid cell and 1-click unit stripping with Undo', () => {
    render(<App />);
    act(() => {
      useProjectStore.getState().startFromScratch();
    });

    const firstCell = screen.getByLabelText('Baris 1 kolom Kategori / X');
    fireEvent.paste(firstCell, {
      clipboardData: {
        getData: () => 'Sampel\tBerat\tKadar\nS1\t25 mg\t80%\nS2\t40 mg\t92%',
      },
    });

    // Unit stripper pill should appear with 4 detected dirty cells
    const stripBtn = screen.getByRole('button', { name: /Bersihkan Satuan \(4\)/i });
    fireEvent.click(stripBtn);

    expect(useProjectStore.getState().project.dataset.rows[0].col_y1).toBe(25);
    expect(useProjectStore.getState().project.dataset.rows[0].col_y2).toBe(80);

    // Undo restores the original unstripped strings atomically
    act(() => {
      useProjectStore.temporal.getState().undo();
    });
    expect(useProjectStore.getState().project.dataset.rows[0].col_y1).toBe('25 mg');
  });

  it('transposes table on 1-click Transpose and updates Missing Value Policy in SVG Line Chart live', () => {
    render(<App />);
    act(() => {
      useProjectStore.getState().loadSampleData('temperature-time-series');
    });

    // Default missingValuePolicy = 'break': Ruang A has a null at index 2 -> splits into 2 line segments!
    const svgRoot = document.getElementById('imd-export-root')!;
    const seriesA = svgRoot.querySelector('g[data-series-id="col_y1"]')!;
    expect(seriesA.querySelectorAll('path[data-line-segment]').length).toBe(2);

    // Switch Missing Value Policy to 'connect' -> 1 continuous path segment!
    const missingSelect = screen.getByLabelText(/Kebijakan sel kosong/i);
    fireEvent.change(missingSelect, { target: { value: 'connect' } });
    expect(
      document
        .getElementById('imd-export-root')!
        .querySelector('g[data-series-id="col_y1"]')!
        .querySelectorAll('path[data-line-segment]').length,
    ).toBe(1);

    // Test 1-click Transpose on a horizontal dataset
    const horizontal = parseTabularString('Grup,Jan,Feb\nA,10,20\nB,15,25')!;
    act(() => {
      useProjectStore.getState().importDataset(horizontal);
    });
    fireEvent.click(screen.getByRole('button', { name: /Transpose/i }));
    expect(useProjectStore.getState().project.dataset.columns.map((c) => c.name)).toEqual([
      'Grup',
      'A',
      'B',
    ]);
  });
});
