import type { CanvasBackground, ChartStyle, StylePresetId } from '@/types/project';

export interface StylePresetDefinition {
  id: StylePresetId;
  name: string;
  tagline: string;
  defaultCanvasBackground: CanvasBackground;
  chartStyle: ChartStyle;
}

export const STYLE_PRESETS: Record<StylePresetId, StylePresetDefinition> = {
  presentation: {
    id: 'presentation',
    name: 'Mode Presentasi',
    tagline: 'Palet modern kontras tinggi, sudut membulat, grid minimal untuk slide.',
    defaultCanvasBackground: {
      type: 'solid',
      color: '#FFFFFF',
    },
    chartStyle: {
      preset: 'presentation',
      palette: 'modern-vivid',
      fontFamily: 'Inter, system-ui, sans-serif',
      showGrid: false,
      showTickMarks: false,
      cornerRadius: 8,
      legendPosition: 'top-right',
      dataLabels: {
        enabled: true,
        decimals: 1,
        showPercentage: false,
      },
    },
  },
  academic: {
    id: 'academic',
    name: 'Mode Akademik / Publikasi',
    tagline: 'Palet Okabe-Ito ramah buta warna, tick marks tegas, bebas ornamen.',
    defaultCanvasBackground: {
      type: 'solid',
      color: '#FFFFFF',
    },
    chartStyle: {
      preset: 'academic',
      palette: 'okabe-ito',
      fontFamily: 'Inter, system-ui, sans-serif',
      showGrid: true,
      showTickMarks: true,
      cornerRadius: 0,
      legendPosition: 'top-right',
      dataLabels: {
        enabled: false,
        decimals: 2,
        showPercentage: false,
      },
    },
  },
};

export interface CanvasBackgroundPreset {
  id: string;
  label: string;
  background: CanvasBackground;
}

export interface ChartFontOption {
  id: 'sans' | 'serif' | 'mono';
  label: string;
  value: string;
}

export const CHART_FONT_OPTIONS: ChartFontOption[] = [
  { id: 'sans', label: 'Sans (Inter)', value: 'Inter, system-ui, sans-serif' },
  { id: 'serif', label: 'Serif (Jurnal)', value: "Georgia, 'Times New Roman', Times, serif" },
  { id: 'mono', label: 'Monospace', value: "'JetBrains Mono', Consolas, ui-monospace, monospace" },
];

export const CANVAS_BACKGROUND_PRESETS: CanvasBackgroundPreset[] = [
  {
    id: 'white',
    label: 'Putih Bersih',
    background: { type: 'solid', color: '#FFFFFF' },
  },
  {
    id: 'paper',
    label: 'Kertas Hangat',
    background: { type: 'solid', color: '#FAF8F5' },
  },
  {
    id: 'slate-dark',
    label: 'Slide Gelap',
    background: { type: 'solid', color: '#0F172A' },
  },
  {
    id: 'obsidian',
    label: 'Hitam Presentasi',
    background: { type: 'solid', color: '#111114' },
  },
  {
    id: 'transparent',
    label: 'Transparan',
    background: { type: 'transparent', color: '#FFFFFF' },
  },
];
