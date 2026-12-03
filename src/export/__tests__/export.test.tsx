import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import {
  prepareSvgForExport,
  slugifyFilename,
} from '@/export/fontEmbedder';
import { exportPdfFile } from '@/export/exportPdf';
import { App } from '@/app/App';
import { useProjectStore } from '@/store/useProjectStore';
import { COLOR_SCHEME_STORAGE_KEY, useUiStore } from '@/store/useUiStore';

const mockPdfSave = vi.fn();
const mockSvg2Pdf = vi.fn(async (_el: unknown, pdf: unknown, _opts?: unknown) => pdf);

vi.mock('jspdf', () => ({
  jsPDF: vi.fn(function MockJsPDF(this: { save: typeof mockPdfSave }) {
    this.save = mockPdfSave;
  }),
}));

vi.mock('svg2pdf.js', () => ({
  svg2pdf: (el: unknown, pdf: unknown, opts: unknown) => mockSvg2Pdf(el, pdf, opts),
}));

describe('Milestone 4 — Export Pipeline & Axis Collision UI', () => {
  beforeEach(() => {
    cleanup();
    mockPdfSave.mockClear();
    mockSvg2Pdf.mockClear();
    window.localStorage.removeItem(COLOR_SCHEME_STORAGE_KEY);
    useProjectStore.getState().resetProject();
    useProjectStore.temporal.getState().clear();
    useUiStore.getState().resetUiState();
  });

  it('slugifies project names cleanly for exported filenames', () => {
    expect(slugifyFilename('Pertumbuhan Tanaman Uji (CO2)')).toBe(
      'pertumbuhan-tanaman-uji-co2',
    );
    expect(slugifyFilename('   ')).toBe('draw-your-data-chart');
  });

  it('prepares standalone SVG with match-canvas, white, and transparent background overrides', async () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 1600 900');
    const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    bg.setAttribute('id', 'imd-canvas-bg');
    bg.setAttribute('fill', '#0F172A');
    svg.appendChild(bg);

    const transparentOut = await prepareSvgForExport(svg, 'transparent', false);
    expect(transparentOut.svg.querySelector('#imd-canvas-bg')).toBeNull();
    expect(transparentOut.xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(transparentOut.width).toBe(1600);
    expect(transparentOut.height).toBe(900);

    const whiteOut = await prepareSvgForExport(svg, 'white', false);
    expect(whiteOut.svg.querySelector('#imd-canvas-bg')?.getAttribute('fill')).toBe('#FFFFFF');

    const matchOut = await prepareSvgForExport(svg, 'match-canvas', false);
    expect(matchOut.svg.querySelector('#imd-canvas-bg')?.getAttribute('fill')).toBe('#0F172A');
  });

  it('dynamically lazy-loads jspdf and svg2pdf.js on Vector PDF export', async () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 1600 900');

    const filename = await exportPdfFile(svg, {
      projectName: 'Grafik Jurnal 2026',
      backgroundMode: 'white',
    });

    expect(filename).toBe('grafik-jurnal-2026.pdf');
    expect(mockSvg2Pdf).toHaveBeenCalledTimes(1);
    expect(mockPdfSave).toHaveBeenCalledWith('grafik-jurnal-2026.pdf');
  });

  it('wires StyleTab rotation (45°/90°) live to SVG ticks and opens ExportModal from FloatingBar', async () => {
    render(<App />);
    act(() => {
      useProjectStore.getState().loadSampleData('quarterly-revenue-presentation');
    });

    // Switch to Gaya tab and rotate X-axis ticks to 45° and 90°
    fireEvent.click(screen.getByRole('tab', { name: 'Gaya' }));
    fireEvent.click(screen.getByRole('button', { name: '45°' }));
    expect(
      document.getElementById('imd-export-root')?.querySelector('[data-tick-rotation="45"]'),
    ).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '90°' }));
    expect(
      document.getElementById('imd-export-root')?.querySelector('[data-tick-rotation="90"]'),
    ).not.toBeNull();

    // FloatingBar Export & Copy Image buttons are now active and open lazy ExportModal
    const exportBtn = screen.getByRole('button', { name: /Ekspor grafik/i });
    fireEvent.click(exportBtn);
    expect(useUiStore.getState().isExportModalOpen).toBe(true);
    expect(
      await screen.findByText(/Ekspor Grafik \(100% Client-Side\)/i, {}, { timeout: 5000 }),
    ).toBeTruthy();

    // Subtle Trakteer support link is visible on the download screen
    const preSupportLink = screen.getByRole('link', {
      name: /Dukung di Trakteer/i,
    }) as HTMLAnchorElement;
    expect(preSupportLink.href).toBe('https://trakteer.id/nafisalfa');

    // Download Vector PDF and verify celebratory post-download Trakteer card appears
    fireEvent.click(screen.getByRole('button', { name: /Vector PDF/i }));
    fireEvent.click(screen.getByRole('button', { name: /Unduh PDF/i }));
    expect(
      await screen.findByText(/Grafik siap dipakai! Mau traktir developer\?/i, {}, { timeout: 5000 }),
    ).toBeTruthy();
    const postSupportLink = screen.getByRole('link', {
      name: /Traktir Kopi di Trakteer/i,
    }) as HTMLAnchorElement;
    expect(postSupportLink.href).toBe('https://trakteer.id/nafisalfa');
    expect(document.getElementById('imd-export-root')?.contains(postSupportLink)).toBe(false);
  }, 15000);
});
