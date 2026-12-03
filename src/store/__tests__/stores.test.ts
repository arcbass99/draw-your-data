import { beforeEach, describe, expect, it } from 'vitest';
import {
  pauseProjectHistory,
  resumeProjectHistory,
  useProjectStore,
} from '@/store/useProjectStore';
import { COLOR_SCHEME_STORAGE_KEY, useUiStore } from '@/store/useUiStore';
import { parseScientificText } from '@/engine/typography/richTextSvg';
import { parseQuickTabularText } from '@/utils/quickParse';

describe('Decoupled Stores (useProjectStore vs useUiStore) & Schema', () => {
  beforeEach(() => {
    window.localStorage.removeItem(COLOR_SCHEME_STORAGE_KEY);
    useProjectStore.getState().resetProject();
    useProjectStore.temporal.getState().clear();
    useUiStore.getState().resetUiState();
  });

  it('keeps UI theme, active tab, and modal state completely decoupled from Undo/Redo', () => {
    useUiStore.getState().setAppThemePreference('dark');
    useUiStore.getState().setActiveTab('style');
    useUiStore.getState().setFullscreenPreview(true);

    // Mutate tracked project state
    useProjectStore.getState().setAspectRatio('4:3');
    useProjectStore.getState().setCanvasBackground({ type: 'solid', color: '#0F172A' });

    expect(useProjectStore.getState().project.canvas.aspectRatio).toBe('4:3');
    expect(useProjectStore.getState().project.canvas.width).toBe(1200);
    expect(useProjectStore.getState().project.canvas.background.color).toBe('#0F172A');

    // Undo twice should restore project state ONLY
    useProjectStore.temporal.getState().undo();
    expect(useProjectStore.getState().project.canvas.background.color).toBe('#FFFFFF');
    useProjectStore.temporal.getState().undo();
    expect(useProjectStore.getState().project.canvas.aspectRatio).toBe('16:9');
    expect(useProjectStore.getState().project.canvas.width).toBe(1600);

    // UI state MUST remain completely unaffected by Undo
    expect(useUiStore.getState().appThemePreference).toBe('dark');
    expect(useUiStore.getState().resolvedAppTheme).toBe('dark');
    expect(useUiStore.getState().activeTab).toBe('style');
    expect(useUiStore.getState().isFullscreenPreview).toBe(true);

    // Redo restores project mutations
    useProjectStore.temporal.getState().redo();
    expect(useProjectStore.getState().project.canvas.aspectRatio).toBe('4:3');
  });

  it('supports Multi-Chart charts[] array layouts (single, 1x2, 2x2) with Undo/Redo', () => {
    expect(useProjectStore.getState().project.charts).toHaveLength(1);

    useProjectStore.getState().setLayoutMode('1x2');
    expect(useProjectStore.getState().project.charts).toHaveLength(2);
    expect(useProjectStore.getState().project.charts[1].slotIndex).toBe(1);

    useProjectStore.getState().setLayoutMode('2x2');
    expect(useProjectStore.getState().project.charts).toHaveLength(4);
    expect(useProjectStore.getState().project.charts[3].slotIndex).toBe(3);

    useProjectStore.temporal.getState().undo();
    expect(useProjectStore.getState().project.canvas.layoutMode).toBe('1x2');
    expect(useProjectStore.getState().project.charts).toHaveLength(2);
  });

  it('supports pausing and resuming Zundo history during continuous drags', () => {
    pauseProjectHistory();
    useProjectStore.getState().setCanvasBackground({ type: 'solid', color: '#111111' });
    useProjectStore.getState().setCanvasBackground({ type: 'solid', color: '#222222' });
    resumeProjectHistory();

    expect(useProjectStore.temporal.getState().pastStates).toHaveLength(0);
    expect(useProjectStore.getState().project.canvas.background.color).toBe('#222222');
  });

  it('updates <meta name="color-scheme"> without touching project canvas background', () => {
    useUiStore.getState().setAppThemePreference('dark');
    const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
    expect(meta?.content).toBe('dark');
    expect(useProjectStore.getState().project.canvas.background).toEqual({
      type: 'solid',
      color: '#FFFFFF',
    });

    useUiStore.getState().setAppThemePreference('system');
    expect(meta?.content).toBe('light dark');
    expect(window.localStorage.getItem(COLOR_SCHEME_STORAGE_KEY)).toBeNull();
  });

  it('parses scientific subscript and superscript notation accurately', () => {
    const segments = parseScientificText('Laju (CO_{2}) per m^{2}');
    expect(segments).toEqual([
      { kind: 'normal', value: 'Laju (CO' },
      { kind: 'sub', value: '2' },
      { kind: 'normal', value: ') per m' },
      { kind: 'sup', value: '2' },
    ]);
  });

  it('parses TSV and comma-decimal pasted tabular strings cleanly', () => {
    const dataset = parseQuickTabularText('Hari\tTinggi\n1\t12,5\n2\t15,0');
    expect(dataset).not.toBeNull();
    expect(dataset?.columns.map((c) => c.name)).toEqual(['Hari', 'Tinggi']);
    expect(dataset?.rows).toEqual([
      { col_x: 1, col_y1: 12.5 },
      { col_x: 2, col_y1: 15 },
    ]);
  });

  it('loads v0.4 Studio Templates atomically with 1-step Undo and supports sourceNote + legacy hydration', () => {
    useProjectStore.getState().loadTemplatePreset('dark-pitch-slide');
    let state = useProjectStore.getState();
    expect(state.hasStarted).toBe(true);
    expect(state.project.canvas.background.color).toBe('#0F172A');
    expect(state.project.charts[0].style.highlightedCategory).toBe('Q4');
    expect(state.project.charts[0].sourceNote).toBeTruthy();

    // 1-step Undo returns cleanly to Empty State
    useProjectStore.temporal.getState().undo();
    expect(useProjectStore.getState().hasStarted).toBe(false);

    // Lab ANOVA template enables replicate mode, error bars, and sample significance bracket
    useProjectStore.getState().loadTemplatePreset('lab-anova');
    state = useProjectStore.getState();
    expect(state.project.dataset.options.replicateMode).toBe(true);
    expect(state.project.charts[0].analysis.showErrorBars).toBe(true);
    expect(
      state.project.annotations.some((a) => a.type === 'significance-bracket'),
    ).toBe(true);

    // Social 4:5 portrait template switches canvas to 1080x1350 donut
    useProjectStore.getState().loadTemplatePreset('social-portrait');
    state = useProjectStore.getState();
    expect(state.project.canvas.aspectRatio).toBe('4:5');
    expect(state.project.canvas.width).toBe(1080);
    expect(state.project.canvas.height).toBe(1350);
    expect(state.project.charts[0].type).toBe('donut');

    // updateChartMeta supports sourceNote
    useProjectStore.getState().updateChartMeta(state.project.charts[0].id, {
      sourceNote: 'Sumber: Lab Biologi UNESA',
    });
    expect(useProjectStore.getState().project.charts[0].sourceNote).toBe(
      'Sumber: Lab Biologi UNESA',
    );

    // Legacy v0.1-v0.3 project lacking optional v0.4 fields loads cleanly
    const legacy = structuredClone(useProjectStore.getState().project);
    delete legacy.charts[0].sourceNote;
    delete legacy.charts[0].style.highlightedCategory;
    useProjectStore.getState().loadProject(legacy);
    expect(useProjectStore.getState().project.charts[0].sourceNote).toBeUndefined();

    // Academic Journal template fontFamily matches StyleTab Serif option verbatim
    useProjectStore.getState().loadTemplatePreset('academic-journal');
    expect(useProjectStore.getState().project.charts[0].style.fontFamily).toBe(
      "Georgia, 'Times New Roman', Times, serif",
    );
  });
});
