import { beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { App } from '@/app/App';
import { useProjectStore } from '@/store/useProjectStore';
import { COLOR_SCHEME_STORAGE_KEY, useUiStore } from '@/store/useUiStore';
import {
  SAFE_URL_HASH_LIMIT,
  decodeProjectFromHash,
  encodeProjectToShareUrl,
} from '@/store/urlShare';
import {
  extractThemeTemplate,
  parseProjectFileText,
  parseThemeTemplateText,
} from '@/store/projectFiles';
import { prepareSvgForExport } from '@/export/fontEmbedder';

describe('Milestone 6 — Persistence, Theme Templates, URL Hash Sharing & Annotations', () => {
  beforeEach(() => {
    cleanup();
    window.history.replaceState(null, '', '/');
    window.localStorage.removeItem(COLOR_SCHEME_STORAGE_KEY);
    useProjectStore.getState().resetProject();
    useProjectStore.temporal.getState().clear();
    useUiStore.getState().resetUiState();
  });

  it('compresses and decompresses projects via lz-string URL hash and enforces length guardrail', () => {
    useProjectStore.getState().loadSampleData('plant-growth-academic');
    const original = useProjectStore.getState().project;

    const encoded = encodeProjectToShareUrl(original, 'https://imd.vercel.app/');
    expect(encoded.ok).toBe(true);
    if (!encoded.ok) return;

    expect(encoded.url.startsWith('https://imd.vercel.app/#data=')).toBe(true);
    expect(encoded.hashLength).toBeLessThanOrEqual(SAFE_URL_HASH_LIMIT);

    const decoded = decodeProjectFromHash(encoded.hash);
    expect(decoded).not.toBeNull();
    expect(decoded?.meta.name).toBe(original.meta.name);
    expect(decoded?.dataset.rows).toHaveLength(original.dataset.rows.length);

    // Oversized project triggers length limit guard cleanly
    const hugeProject = {
      ...original,
      dataset: {
        ...original.dataset,
        rows: Array.from({ length: 1500 }, (_, i) => ({
          col_x: `Sampel-Unik-${i}-${Math.sin(i).toFixed(8)}`,
          col_y1: Number((Math.sin(i * 1.37) * 1000).toFixed(6)),
          col_y2: Number((Math.cos(i * 2.13) * 1000).toFixed(6)),
          col_err1: Number((Math.abs(Math.sin(i * 0.7)) * 5).toFixed(5)),
        })),
      },
    };
    const tooBig = encodeProjectToShareUrl(hugeProject, 'https://imd.vercel.app/');
    expect(tooBig.ok).toBe(false);
    if (!tooBig.ok) {
      expect(tooBig.hashLength).toBeGreaterThan(SAFE_URL_HASH_LIMIT);
      expect(tooBig.reason).toContain('.imd');
    }
  });

  it('round-trips .imd project JSON and applies Theme Templates without overwriting dataset or annotations', () => {
    useProjectStore.getState().loadSampleData('plant-growth-academic');
    useProjectStore.getState().addAnnotation({
      id: 'ann_keep',
      type: 'text',
      position: { x: 200, y: 200 },
      text: 'Jangan hilang',
    });

    const before = useProjectStore.getState().project;
    const restored = parseProjectFileText(JSON.stringify(before));
    expect(restored.meta.id).toBe(before.meta.id);
    expect(restored.annotations).toHaveLength(1);

    // Build dark presentation theme template from another configuration
    const darkThemeJson = JSON.stringify(
      extractThemeTemplate(
        {
          ...before,
          canvas: {
            ...before.canvas,
            background: { type: 'solid', color: '#0F172A' },
          },
          charts: [
            {
              ...before.charts[0],
              style: { ...before.charts[0].style, palette: 'modern-vivid', cornerRadius: 10 },
            },
          ],
        },
        'Tema Slide Gelap',
      ),
    );

    const parsedTemplate = parseThemeTemplateText(darkThemeJson);
    useProjectStore.getState().applyThemeTemplate(parsedTemplate);

    const after = useProjectStore.getState().project;
    expect(after.canvas.background.color).toBe('#0F172A');
    expect(after.charts[0].style.palette).toBe('modern-vivid');
    expect(after.charts[0].style.cornerRadius).toBe(10);
    // Dataset, meta, and annotations MUST remain intact
    expect(after.meta.id).toBe(before.meta.id);
    expect(after.dataset.rows).toEqual(before.dataset.rows);
    expect(after.annotations).toEqual(before.annotations);
  });

  it('adds interactive annotations into #imd-export-root, strips editor handles on export, and opens Projects & Share modals', async () => {
    render(<App />);
    act(() => {
      useProjectStore.getState().loadSampleData('plant-growth-academic');
    });

    // Open Annotation mode & add all 3 annotation types
    fireEvent.click(screen.getByRole('button', { name: /Anotasi kanvas/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Panah' }));
    fireEvent.click(screen.getByRole('button', { name: 'Kotak' }));
    fireEvent.click(screen.getByRole('button', { name: 'Teks' }));

    const svg = document.getElementById('imd-export-root') as unknown as SVGSVGElement;
    expect(svg.querySelector('[data-annotation-type="callout-arrow"]')).not.toBeNull();
    expect(svg.querySelector('[data-annotation-type="highlight-box"]')).not.toBeNull();
    expect(svg.querySelector('[data-annotation-type="text"]')).not.toBeNull();
    // Active selection box is marked editor-only and stripped cleanly during export
    expect(svg.querySelector('[data-editor-only="true"]')).not.toBeNull();
    const exported = await prepareSvgForExport(svg, 'match-canvas', false);
    expect(exported.svg.querySelector('[data-editor-only="true"]')).toBeNull();

    // Delete key removes the currently selected annotation
    const beforeCount = useProjectStore.getState().project.annotations.length;
    fireEvent.keyDown(window, { key: 'Delete' });
    expect(useProjectStore.getState().project.annotations).toHaveLength(beforeCount - 1);

    // Open lazy Projects modal & Share modal
    fireEvent.click(screen.getByRole('button', { name: /Manajer proyek lokal/i }));
    expect(useUiStore.getState().isProjectsModalOpen).toBe(true);
    expect(
      await screen.findByText(/Manajer Proyek Lokal & Template Tema/i, {}, { timeout: 5000 }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Bagikan tautan proyek/i }));
    expect(useUiStore.getState().isShareModalOpen).toBe(true);
    const shareInput = (await screen.findByLabelText(
      'Tautan berbagi proyek',
      {},
      { timeout: 5000 },
    )) as HTMLInputElement;
    expect(shareInput.value).toContain('#data=');
    const shareSupportLink = screen.getByRole('link', {
      name: /Dukung di Trakteer/i,
    }) as HTMLAnchorElement;
    expect(shareSupportLink.href).toBe('https://trakteer.id/nafisalfa');
  }, 15000);

  it('renders SignificanceBracketAnnotation with normalized inverted endpoints and strips handles on export', async () => {
    render(<App />);
    act(() => {
      useProjectStore.getState().loadSampleData('plant-growth-academic');
      useProjectStore.getState().addAnnotation({
        id: 'ann_sig_inv',
        type: 'significance-bracket',
        x1: 900,
        x2: 500,
        y: 200,
        tickHeight: 16,
        label: '***',
        color: '#0F172A',
      });
      useUiStore.getState().setAnnotationMode(true);
      useUiStore.getState().setSelectedAnnotationId('ann_sig_inv');
    });

    const svg = document.getElementById('imd-export-root') as unknown as SVGSVGElement;
    const bracketGroup = svg.querySelector('[data-annotation-type="significance-bracket"]');
    expect(bracketGroup).not.toBeNull();
    const pathD = bracketGroup?.querySelector('path[data-bracket-path="true"]')?.getAttribute('d');
    expect(pathD).toBe('M 500 216 L 500 200 L 900 200 L 900 216');
    expect(bracketGroup?.textContent).toContain('***');
    expect(bracketGroup?.querySelectorAll('[data-editor-only="true"]').length).toBe(2);

    const exported = await prepareSvgForExport(svg, 'match-canvas', false);
    expect(exported.svg.querySelector('[data-editor-only="true"]')).toBeNull();
    expect(
      exported.svg.querySelector('[data-annotation-type="significance-bracket"]'),
    ).not.toBeNull();
  });
});
