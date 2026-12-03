import type {
  Annotation,
  AspectRatio,
  CanvasBackground,
  ChartAnalysis,
  ChartStyle,
  ChartType,
  DatasetOptions,
} from '@/types/project';
import { STYLE_PRESETS } from '@/presets/styles';

export type StudioTemplateId =
  | 'academic-journal'
  | 'dark-pitch-slide'
  | 'social-portrait'
  | 'lab-anova';

export interface StudioTemplatePreset {
  id: StudioTemplateId;
  sampleId: string;
  labelId: string;
  labelEn: string;
  tagId: string;
  tagEn: string;
  projectName: string;
  aspectRatio: AspectRatio;
  background: CanvasBackground;
  chartType: ChartType;
  title?: string;
  subtitle?: string;
  sourceNote: string;
  datasetOptionsPatch?: Partial<DatasetOptions>;
  stylePatch: Partial<ChartStyle>;
  analysisPatch?: Partial<ChartAnalysis>;
  annotations?: Annotation[];
}

export const STUDIO_TEMPLATES: StudioTemplatePreset[] = [
  {
    id: 'academic-journal',
    sampleId: 'plant-growth-academic',
    labelId: 'Jurnal Ilmiah',
    labelEn: 'Academic Journal',
    tagId: 'Serif · Error Bars',
    tagEn: 'Serif · Error Bars',
    projectName: 'Pertumbuhan Tanaman Uji',
    aspectRatio: '16:9',
    background: { type: 'solid', color: '#FFFFFF' },
    chartType: 'line',
    sourceNote: 'Sumber: Pengukuran Laboratorium Biologi (CO_{2} 400 ppm)',
    stylePatch: {
      ...STYLE_PRESETS.academic.chartStyle,
      fontFamily: "Georgia, 'Times New Roman', Times, serif",
      dataLabels: { ...STYLE_PRESETS.academic.chartStyle.dataLabels },
    },
    analysisPatch: {
      showErrorBars: true,
    },
  },
  {
    id: 'dark-pitch-slide',
    sampleId: 'quarterly-revenue-presentation',
    labelId: 'Slide Gelap',
    labelEn: 'Dark Slide',
    tagId: '16:9 · Sorotan Q4',
    tagEn: '16:9 · Q4 Focus',
    projectName: 'Performa Produk Kuartalan',
    aspectRatio: '16:9',
    background: { type: 'solid', color: '#0F172A' },
    chartType: 'bar-vertical',
    sourceNote: 'Sumber: Ringkasan Performa Internal 2026',
    stylePatch: {
      ...STYLE_PRESETS.presentation.chartStyle,
      highlightedCategory: 'Q4',
      dataLabels: { enabled: true, decimals: 1, showPercentage: false },
    },
  },
  {
    id: 'social-portrait',
    sampleId: 'quarterly-revenue-presentation',
    labelId: 'Sosmed 4:5',
    labelEn: 'Social 4:5',
    tagId: '1080×1350 · Donut',
    tagEn: '1080×1350 · Donut',
    projectName: 'Kontribusi Pendapatan Kuartalan',
    aspectRatio: '4:5',
    background: { type: 'solid', color: '#FFFFFF' },
    chartType: 'donut',
    title: 'Proporsi Capaian Kuartalan',
    subtitle: 'Distribusi persentase pendapatan Q1 sampai Q4',
    sourceNote: 'Sumber: Laporan Kuartalan 2026',
    stylePatch: {
      ...STYLE_PRESETS.presentation.chartStyle,
      dataLabels: { enabled: true, decimals: 1, showPercentage: true },
    },
  },
  {
    id: 'lab-anova',
    sampleId: 'replicate-drug-response',
    labelId: 'Lab ANOVA',
    labelEn: 'Lab ANOVA',
    tagId: 'Mean ± SD · ***',
    tagEn: 'Mean ± SD · ***',
    projectName: 'Uji Replikasi Dosis (ANOVA)',
    aspectRatio: '16:9',
    background: { type: 'solid', color: '#FFFFFF' },
    chartType: 'bar-vertical',
    title: 'Respon Aktivitas per Kelompok Dosis',
    subtitle: 'Mean ± SD (n = 4 replikasi per kelompok, One-Way ANOVA)',
    sourceNote: 'p < 0.001 (One-Way ANOVA, F(3, 12), n = 16)',
    datasetOptionsPatch: {
      replicateMode: true,
      errorMetric: 'sd',
    },
    stylePatch: {
      ...STYLE_PRESETS.academic.chartStyle,
      dataLabels: { enabled: true, decimals: 1, showPercentage: false },
    },
    analysisPatch: {
      showErrorBars: true,
    },
    annotations: [
      {
        id: 'ann_anova_sig',
        type: 'significance-bracket',
        x1: 320,
        x2: 1260,
        y: 168,
        tickHeight: 16,
        label: '***',
      },
    ],
  },
];
