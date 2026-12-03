import { beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { App } from '@/app/App';
import { useProjectStore } from '@/store/useProjectStore';
import { COLOR_SCHEME_STORAGE_KEY, LOCALE_STORAGE_KEY, useUiStore } from '@/store/useUiStore';

describe('Draw Your Data - Shell, Branding, Ergonomics & Empty State', () => {
  beforeEach(() => {
    cleanup();
    window.history.replaceState(null, '', '/');
    window.localStorage.removeItem(COLOR_SCHEME_STORAGE_KEY);
    window.localStorage.removeItem(LOCALE_STORAGE_KEY);
    useProjectStore.getState().resetProject();
    useProjectStore.temporal.getState().clear();
    useUiStore.getState().resetUiState();
  });

  it('renders The Stage Empty State with 3 quick-start triggers and 4 Control Deck tabs', () => {
    render(<App />);

    const canvasFrame = document.getElementById('imd-stage-canvas-frame');
    expect(canvasFrame).not.toBeNull();
    const stageQueries = within(canvasFrame!);

    // 3 quick-start triggers inside Empty State (and NO duplicate triggers in DataTab)
    expect(stageQueries.getByRole('button', { name: /Data Contoh/i })).toBeTruthy();
    expect(stageQueries.getByRole('button', { name: /Paste Data/i })).toBeTruthy();
    expect(stageQueries.getByRole('button', { name: /Mulai dari Nol/i })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /Data Contoh/i })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: /Mulai dari Nol/i })).toHaveLength(1);
    expect(screen.queryByRole('button', { name: /Perluas Tabel/i })).toBeNull();

    // 4 horizontal Control Deck tabs
    expect(screen.getByRole('tab', { name: 'Data' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Tipe Grafik' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Gaya' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Analisis' })).toBeTruthy();
  });

  it('loads sample data into pure SVG #imd-export-root with <tspan> and reverts cleanly on Undo without changing UI tab or theme', () => {
    render(<App />);

    // Switch app UI theme to dark and switch to Gaya tab first
    act(() => {
      useUiStore.getState().setAppThemePreference('dark');
    });
    fireEvent.click(screen.getByRole('tab', { name: 'Gaya' }));

    // Canvas should STILL be light (#FFFFFF) even though App UI is dark!
    const canvasFrame = document.getElementById('imd-stage-canvas-frame')!;
    expect(canvasFrame.getAttribute('data-canvas-scheme')).toBe('light');
    expect(document.documentElement.dataset.appTheme).toBe('dark');

    // Click "Data Contoh" inside Empty State
    fireEvent.click(within(canvasFrame).getByRole('button', { name: /Data Contoh/i }));

    // Unified export SVG root must render with pure SVG <tspan> subscript ("2" from CO_{2})
    const svgRoot = document.getElementById('imd-export-root');
    expect(svgRoot).not.toBeNull();
    expect(svgRoot?.getAttribute('viewBox')).toBe('0 0 1600 900');
    const tspans = svgRoot?.querySelectorAll('tspan') ?? [];
    expect(tspans.length).toBeGreaterThan(0);

    // Click Undo in FloatingBar -> reverts to Empty State, while UI theme & active tab stay intact
    fireEvent.click(screen.getByRole('button', { name: /Urungkan/i }));
    expect(document.getElementById('imd-export-root')).toBeNull();
    expect(within(canvasFrame).getByRole('button', { name: /Data Contoh/i })).toBeTruthy();
    expect(useUiStore.getState().resolvedAppTheme).toBe('dark');
    expect(useUiStore.getState().activeTab).toBe('style');
  });

  it('switches to editable empty table on "Mulai dari Nol" and supports independent canvas dark background', () => {
    render(<App />);

    const canvasFrame = document.getElementById('imd-stage-canvas-frame')!;
    fireEvent.click(within(canvasFrame).getByRole('button', { name: /Mulai dari Nol/i }));
    expect(useProjectStore.getState().hasStarted).toBe(true);
    expect(useUiStore.getState().activeTab).toBe('data');
    expect(document.getElementById('imd-export-root')).not.toBeNull();

    // Switch to Gaya tab and set Canvas Background to Slide Gelap while App UI stays Light
    act(() => {
      useUiStore.getState().setAppThemePreference('light');
    });
    fireEvent.click(screen.getByRole('tab', { name: 'Gaya' }));
    fireEvent.click(screen.getByRole('button', { name: 'Slide Gelap' }));

    expect(canvasFrame.getAttribute('data-canvas-scheme')).toBe('dark');
    expect(document.documentElement.dataset.appTheme).toBe('light');
  });

  it('imports pasted TSV data via Paste Data modal and renders pure SVG preview', async () => {
    render(<App />);

    // Verify Draw Your Data brand and developer attribution link
    expect(screen.getByText('Draw Your Data')).toBeTruthy();
    const devLink = screen.getByRole('link', { name: 'Nafis' });
    expect(devLink.getAttribute('href')).toBe('https://im-nafis.vercel.app/');

    const canvasFrame = document.getElementById('imd-stage-canvas-frame')!;
    fireEvent.click(within(canvasFrame).getByRole('button', { name: /Paste Data/i }));

    const textarea = await screen.findByLabelText(/Data Tabular/i, {}, { timeout: 5000 });
    fireEvent.change(textarea, {
      target: { value: 'Bulan\tNilai\nJan\t10\nFeb\t25' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Muat ke Kanvas/i }));

    expect(useProjectStore.getState().project.dataset.rows).toHaveLength(2);
    expect(document.getElementById('imd-export-root')).not.toBeNull();
  });

  it('shows editor-only hover tooltip outside #imd-export-root and supports Dual Y-Axis on ComboChart', () => {
    render(<App />);
    act(() => {
      useProjectStore.getState().loadSampleData('quarterly-revenue-presentation');
    });

    const svg = document.getElementById('imd-export-root')!;
    const barEl = svg.querySelector('[data-tooltip]') as Element | null;
    expect(barEl).not.toBeNull();

    // Pointer hover shows floating editor tooltip outside #imd-export-root
    fireEvent.pointerMove(barEl!, { clientX: 200, clientY: 160 });
    const tooltip = screen.getByRole('tooltip');
    expect(tooltip.textContent).toBe(barEl!.getAttribute('data-tooltip'));
    expect(svg.contains(tooltip)).toBe(false);

    // Switch to Combo chart and enable Dual Y-Axis in Analisis tab
    fireEvent.click(screen.getByRole('tab', { name: 'Tipe Grafik' }));
    fireEvent.click(screen.getByRole('button', { name: /Combo/i }));

    fireEvent.click(screen.getByRole('tab', { name: 'Analisis' }));
    const dualYToggle = screen.getByRole('checkbox', { name: /Sumbu Y Kanan/i });
    fireEvent.click(dualYToggle);

    expect(svg.querySelectorAll('[data-y2-tick]').length).toBeGreaterThan(0);
  });

  it('shows 2 compact dropdown pill-cards on clicking Draw Your Data and navigates cleanly to /about-the-app and /about-the-developer', async () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole('button', { name: /Draw Your Data, buka menu informasi aplikasi/i }),
    );

    // 2 compact equal pill-cards appear directly below Draw Your Data (no modal overlay)
    const appMenuItem = screen.getByRole('menuitem', { name: /About the App/i });
    const devMenuItem = screen.getByRole('menuitem', { name: /About the Developer/i });
    expect(appMenuItem.getAttribute('href')).toBe('/about-the-app');
    expect(devMenuItem.getAttribute('href')).toBe('/about-the-developer');

    // Navigate to /about-the-app
    fireEvent.click(appMenuItem);
    expect(window.location.pathname).toBe('/about-the-app');
    expect(
      await screen.findByRole('heading', { name: /Tentang Draw Your Data/i }, { timeout: 5000 }),
    ).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Rilis Perdana' })).toBeTruthy();
    expect(screen.getByText(/Apakah data saya diunggah ke server\?/i)).toBeTruthy();

    // Switch to /about-the-developer
    fireEvent.click(screen.getByRole('link', { name: 'About the Developer' }));
    expect(window.location.pathname).toBe('/about-the-developer');
    expect(
      await screen.findByRole(
        'heading',
        { name: /Muhammad Nafis Alfa Rizky/i },
        { timeout: 5000 },
      ),
    ).toBeTruthy();
    expect(screen.getAllByText(/Universitas Negeri Surabaya/i).length).toBeGreaterThan(0);
    const personalSiteBtn = screen.getByRole('link', {
      name: 'Kunjungi Web Pribadi',
    }) as HTMLAnchorElement;
    expect(personalSiteBtn.href).toBe('https://im-nafis.vercel.app/');

    // Navigate back to Studio (/)
    fireEvent.click(screen.getByRole('link', { name: /Kembali ke Studio/i }));
    expect(window.location.pathname).toBe('/');
    expect(document.getElementById('imd-stage-canvas-frame')).not.toBeNull();
  });

  it('supports visual toast notification, inline project rename, resizable split-pane, and unsupported drag-drop guard', async () => {
    render(<App />);

    // 1. Visual toast appears outside #imd-export-root and closes cleanly
    act(() => {
      useUiStore.getState().announceStatus('Notifikasi uji v0.2');
    });
    const toast = document.querySelector('[data-toast-notification="true"]');
    expect(toast).not.toBeNull();
    expect(toast?.textContent).toContain('Notifikasi uji v0.2');
    fireEvent.click(screen.getByRole('button', { name: 'Tutup notifikasi' }));
    expect(document.querySelector('[data-toast-notification="true"]')).toBeNull();

    // 1b. Post-copy Trakteer support popup opens cleanly and links to trakteer.id/nafisalfa
    act(() => {
      useUiStore.getState().openSupportPrompt('Gambar grafik disalin ke clipboard');
    });
    const supportPopup = document.querySelector('[data-support-popup="true"]');
    expect(supportPopup).not.toBeNull();
    expect(supportPopup?.textContent).toContain('Gambar grafik disalin ke clipboard');
    const trakteerLink = screen.getByRole('link', {
      name: /Traktir Kopi di Trakteer/i,
    }) as HTMLAnchorElement;
    expect(trakteerLink.href).toBe('https://trakteer.id/nafisalfa');
    fireEvent.click(screen.getByRole('button', { name: 'Tutup notifikasi' }));
    expect(document.querySelector('[data-support-popup="true"]')).toBeNull();

    // 2. Inline project rename in FloatingBar
    fireEvent.click(screen.getByRole('button', { name: /Nama proyek: Proyek Tanpa Judul/i }));
    const nameInput = screen.getByLabelText('Edit nama proyek') as HTMLInputElement;
    fireEvent.change(nameInput, { target: { value: 'Riset Biologi UNESA' } });
    fireEvent.keyDown(nameInput, { key: 'Enter' });
    expect(useProjectStore.getState().project.meta.name).toBe('Riset Biologi UNESA');

    // 3. Resizable split-pane keyboard adjust + clamp + double-click reset
    const splitter = screen.getByRole('separator', {
      name: /Ubah tinggi area grafik dan panel kontrol/i,
    });
    fireEvent.keyDown(splitter, { key: 'End' });
    expect(useUiStore.getState().stageHeightPercent).toBe(75);
    fireEvent.keyDown(splitter, { key: 'Home' });
    expect(useUiStore.getState().stageHeightPercent).toBe(35);
    fireEvent.doubleClick(splitter);
    expect(useUiStore.getState().stageHeightPercent).toBe(58);

    // 4. Unsupported file drop shows clear toast without crashing
    const rootDiv = document.querySelector('.h-dvh')!;
    const badFile = new File(['abc'], 'foto.png', { type: 'image/png' });
    await act(async () => {
      fireEvent.drop(rootDiv, {
        dataTransfer: { files: [badFile], types: ['Files'] },
      });
    });
    expect(useUiStore.getState().statusMessage).toContain('Format berkas tidak didukung');
  });

  it('switches UI language cleanly between ID and EN without altering user data or Undo stack', async () => {
    render(<App />);

    // Default locale is Indonesian
    expect(document.documentElement.lang).toBe('id');
    expect(screen.getByText('Mulai Visualisasi Data Anda')).toBeTruthy();

    // Load sample data and verify user title stays untouched across language switches
    const canvasFrame = document.getElementById('imd-stage-canvas-frame')!;
    fireEvent.click(within(canvasFrame).getByRole('button', { name: /Data Contoh/i }));
    const initialTitle = useProjectStore.getState().project.charts[0].title;
    const undoDepthBefore = useProjectStore.temporal.getState().pastStates.length;

    // Toggle language ID -> EN via FloatingBar
    fireEvent.click(screen.getByRole('button', { name: /Ganti bahasa aplikasi/i }));

    expect(useUiStore.getState().locale).toBe('en');
    expect(document.documentElement.lang).toBe('en');
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('en');

    // Control Deck tabs & Export button switch to English
    expect(screen.getByRole('tab', { name: 'Chart Type' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Style' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Analysis' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Export chart/i }).textContent).toContain('Export');

    // User dataset/chart title & Undo stack remain completely untouched
    expect(useProjectStore.getState().project.charts[0].title).toBe(initialTitle);
    expect(useProjectStore.temporal.getState().pastStates.length).toBe(undoDepthBefore);

    // Navigate to /about-the-app in English and verify v0.3 + bilingual copy
    fireEvent.click(screen.getByRole('button', { name: /Draw Your Data, open app and developer/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: /About the App/i }));
    expect(
      await screen.findByRole('heading', { name: /About Draw Your Data/i }, { timeout: 5000 }),
    ).toBeTruthy();
    expect(screen.getByText('v0.4')).toBeTruthy();
    expect(screen.getByText('v0.3')).toBeTruthy();
    expect(screen.getByText('v0.2')).toBeTruthy();
    expect(screen.getByText('v0.1')).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Version History/i })).toBeTruthy();

    // Navigate to /about-the-developer in English
    fireEvent.click(screen.getByRole('link', { name: 'About the Developer' }));
    expect(
      await screen.findByRole('link', { name: /Visit Personal Website/i }, { timeout: 5000 }),
    ).toBeTruthy();
    expect(screen.getByText(/Undergraduate Biology Student/i)).toBeTruthy();

    // Toggle back to Indonesian on About page
    fireEvent.click(screen.getByRole('button', { name: /Switch app language/i }));
    expect(useUiStore.getState().locale).toBe('id');
    expect(document.documentElement.lang).toBe('id');
    expect(screen.getByRole('link', { name: /Kunjungi Web Pribadi/i })).toBeTruthy();
  });

  it('applies publication and social canvas size presets (4:5, 9:16, Journal 1-Col, Journal 2-Col) cleanly', () => {
    render(<App />);

    // Load sample data so #imd-export-root renders
    act(() => {
      useProjectStore.getState().loadSampleData('quarterly-revenue-presentation');
    });

    // Open Presets dropdown in FloatingBar and pick 4:5 (Instagram Portrait 1080x1350)
    fireEvent.click(screen.getByRole('button', { name: /Ukuran publikasi jurnal/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: /4:5 Instagram Portrait/i }));
    expect(useProjectStore.getState().project.canvas.aspectRatio).toBe('4:5');
    expect(useProjectStore.getState().project.canvas.width).toBe(1080);
    expect(useProjectStore.getState().project.canvas.height).toBe(1350);
    expect(document.getElementById('imd-export-root')?.getAttribute('viewBox')).toBe('0 0 1080 1350');

    // Switch to Gaya tab and pick Jurnal 1-Kolom (1050x780) and Jurnal 2-Kolom (2100x1050)
    fireEvent.click(screen.getByRole('tab', { name: 'Gaya' }));
    fireEvent.click(screen.getByRole('button', { name: /1-Col/i }));
    expect(useProjectStore.getState().project.canvas.aspectRatio).toBe('journal-1col');
    expect(useProjectStore.getState().project.canvas.width).toBe(1050);
    expect(useProjectStore.getState().project.canvas.height).toBe(780);
    expect(document.getElementById('imd-export-root')?.getAttribute('viewBox')).toBe('0 0 1050 780');

    fireEvent.click(screen.getByRole('button', { name: /2-Col/i }));
    expect(useProjectStore.getState().project.canvas.aspectRatio).toBe('journal-2col');
    expect(useProjectStore.getState().project.canvas.width).toBe(2100);
    expect(useProjectStore.getState().project.canvas.height).toBe(1050);
    expect(document.getElementById('imd-export-root')?.getAttribute('viewBox')).toBe('0 0 2100 1050');
  });

  it('loads visual Studio Templates in 1 click from Empty State including Lab ANOVA bracket', () => {
    render(<App />);
    const canvasFrame = document.getElementById('imd-stage-canvas-frame')!;
    const anovaCard = within(canvasFrame).getByRole('button', { name: /Lab ANOVA/i });
    fireEvent.click(anovaCard);

    const svg = document.getElementById('imd-export-root');
    expect(svg).not.toBeNull();
    expect(svg?.querySelector('[data-annotation-type="significance-bracket"]')).not.toBeNull();
    expect(svg?.querySelector('[data-chart-source="true"]')).not.toBeNull();
    expect(useProjectStore.getState().project.dataset.options.replicateMode).toBe(true);
  });
});
