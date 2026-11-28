import type { ChartConfig, Dataset } from '@/types/project';
import { STYLE_PRESETS } from '@/presets/styles';

export interface SampleDatasetPreset {
  id: string;
  label: string;
  description: string;
  projectName: string;
  dataset: Dataset;
  chartPatch: Partial<ChartConfig>;
}

export const SAMPLE_DATASETS: SampleDatasetPreset[] = [
  {
    id: 'plant-growth-academic',
    label: 'Pertumbuhan Tanaman Uji (Ilmiah)',
    description: 'Dataset seri waktu dengan kolom SD untuk uji presentasi & akademik.',
    projectName: 'Pertumbuhan Tanaman Uji',
    dataset: {
      columns: [
        { id: 'col_x', name: 'Hari', type: 'number', role: 'x' },
        { id: 'col_y1', name: 'Kontrol (cm)', type: 'number', role: 'y' },
        { id: 'col_y2', name: 'Perlakuan CO2 (cm)', type: 'number', role: 'y' },
        {
          id: 'col_err1',
          name: 'SD Kontrol',
          type: 'number',
          role: 'error',
          linkedTo: 'col_y1',
        },
      ],
      rows: [
        { col_x: 1, col_y1: 2.4, col_y2: 2.8, col_err1: 0.2 },
        { col_x: 3, col_y1: 4.8, col_y2: 6.1, col_err1: 0.3 },
        { col_x: 5, col_y1: 7.5, col_y2: 10.4, col_err1: 0.4 },
        { col_x: 7, col_y1: 9.9, col_y2: 14.8, col_err1: 0.5 },
        { col_x: 9, col_y1: 12.1, col_y2: 18.6, col_err1: 0.4 },
      ],
      options: {
        decimalSeparator: 'auto',
        missingValuePolicy: 'break',
        replicateMode: false,
        errorMetric: 'sd',
      },
    },
    chartPatch: {
      type: 'line',
      title: 'Laju Pertumbuhan (CO_{2} 400 ppm)',
      subtitle: 'Pengukuran tinggi batang hari ke-1 sampai ke-9',
      mapping: {
        xColumnId: 'col_x',
        yColumnIds: ['col_y1', 'col_y2'],
      },
      scales: {
        x: {
          mode: 'auto-fit',
          paddingRatio: 0.08,
          min: null,
          max: null,
          step: null,
          isLog: false,
          label: 'Waktu (Hari)',
          tickRotation: 0,
          wrapLabels: true,
        },
        y: {
          mode: 'auto-fit',
          paddingRatio: 0.08,
          min: null,
          max: null,
          step: null,
          isLog: false,
          label: 'Tinggi Batang (cm)',
        },
      },
      style: { ...STYLE_PRESETS.academic.chartStyle },
    },
  },
  {
    id: 'quarterly-revenue-presentation',
    label: 'Performa Kuartalan (Presentasi)',
    description: 'Dataset kategori bersih untuk Bar Chart gaya presentasi modern.',
    projectName: 'Performa Produk Kuartalan',
    dataset: {
      columns: [
        { id: 'col_q', name: 'Kuartal', type: 'string', role: 'x' },
        { id: 'col_rev', name: 'Pendapatan (Jt)', type: 'number', role: 'y' },
        { id: 'col_target', name: 'Target (Jt)', type: 'number', role: 'y' },
      ],
      rows: [
        { col_q: 'Q1', col_rev: 42.5, col_target: 40 },
        { col_q: 'Q2', col_rev: 58.2, col_target: 52 },
        { col_q: 'Q3', col_rev: 64.8, col_target: 60 },
        { col_q: 'Q4', col_rev: 81.4, col_target: 75 },
      ],
      options: {
        decimalSeparator: 'auto',
        missingValuePolicy: 'break',
        replicateMode: false,
        errorMetric: 'sd',
      },
    },
    chartPatch: {
      type: 'bar-vertical',
      title: 'Pertumbuhan Pendapatan Kuartalan',
      subtitle: 'Perbandingan capaian aktual terhadap target (dalam Juta Rp)',
      mapping: {
        xColumnId: 'col_q',
        yColumnIds: ['col_rev', 'col_target'],
      },
      scales: {
        x: {
          mode: 'auto-fit',
          paddingRatio: 0.05,
          min: null,
          max: null,
          step: null,
          isLog: false,
          label: 'Periode',
          tickRotation: 0,
          wrapLabels: true,
        },
        y: {
          mode: 'baseline-0',
          paddingRatio: 0.08,
          min: null,
          max: null,
          step: null,
          isLog: false,
          label: 'Nilai (Juta)',
        },
      },
      style: { ...STYLE_PRESETS.presentation.chartStyle },
    },
  },
  {
    id: 'temperature-time-series',
    label: 'Pemantauan Suhu (Time-Series & Gap)',
    description: 'Data tanggal tidak seragam dengan 1 sel kosong untuk uji Time-Series & Missing Policy.',
    projectName: 'Pemantauan Suhu Ruang Lab',
    dataset: {
      columns: [
        { id: 'col_x', name: 'Tanggal', type: 'date', role: 'x' },
        { id: 'col_y1', name: 'Ruang A (°C)', type: 'number', role: 'y' },
        { id: 'col_y2', name: 'Ruang B (°C)', type: 'number', role: 'y' },
      ],
      rows: [
        { col_x: '01/11/2026', col_y1: 22.4, col_y2: 24.1 },
        { col_x: '02/11/2026', col_y1: 23.1, col_y2: 24.5 },
        { col_x: '05/11/2026', col_y1: null, col_y2: 25.2 },
        { col_x: '10/11/2026', col_y1: 24.6, col_y2: 26.0 },
        { col_x: '15/11/2026', col_y1: 23.8, col_y2: 25.4 },
      ],
      options: {
        decimalSeparator: 'auto',
        missingValuePolicy: 'break',
        replicateMode: false,
        errorMetric: 'sd',
      },
    },
    chartPatch: {
      type: 'line',
      title: 'Tren Suhu Inkubator (Nov 2026)',
      subtitle: 'Interval kronologis otomatis dengan penanganan sel kosong',
      mapping: {
        xColumnId: 'col_x',
        yColumnIds: ['col_y1', 'col_y2'],
      },
      scales: {
        x: {
          mode: 'auto-fit',
          paddingRatio: 0.06,
          min: null,
          max: null,
          step: null,
          isLog: false,
          label: 'Tanggal Pengukuran',
          tickRotation: 0,
          wrapLabels: true,
        },
        y: {
          mode: 'auto-fit',
          paddingRatio: 0.08,
          min: null,
          max: null,
          step: null,
          isLog: false,
          label: 'Suhu (°C)',
        },
      },
      style: { ...STYLE_PRESETS.academic.chartStyle },
    },
  },
  {
    id: 'replicate-drug-response',
    label: 'Uji Replikasi Dosis (Box Plot & SD/SEM)',
    description: 'Data replikasi 4 ulangan per kelompok untuk uji Box Plot dan Mean ± SD/SEM.',
    projectName: 'Respon Dosis Uji Replikasi',
    dataset: {
      columns: [
        { id: 'col_x', name: 'Kelompok', type: 'string', role: 'x' },
        { id: 'col_y1', name: 'Aktivitas (%)', type: 'number', role: 'y' },
      ],
      rows: [
        { col_x: 'Kontrol', col_y1: 21.4 },
        { col_x: 'Kontrol', col_y1: 24.0 },
        { col_x: 'Kontrol', col_y1: 22.8 },
        { col_x: 'Kontrol', col_y1: 25.6 },
        { col_x: 'Dosis 10 mg', col_y1: 44.2 },
        { col_x: 'Dosis 10 mg', col_y1: 48.5 },
        { col_x: 'Dosis 10 mg', col_y1: 46.1 },
        { col_x: 'Dosis 10 mg', col_y1: 51.0 },
        { col_x: 'Dosis 25 mg', col_y1: 68.4 },
        { col_x: 'Dosis 25 mg', col_y1: 72.1 },
        { col_x: 'Dosis 25 mg', col_y1: 70.5 },
        { col_x: 'Dosis 25 mg', col_y1: 75.8 },
        { col_x: 'Dosis 50 mg', col_y1: 82.0 },
        { col_x: 'Dosis 50 mg', col_y1: 86.4 },
        { col_x: 'Dosis 50 mg', col_y1: 84.9 },
        { col_x: 'Dosis 50 mg', col_y1: 91.2 },
      ],
      options: {
        decimalSeparator: 'auto',
        missingValuePolicy: 'break',
        replicateMode: false,
        errorMetric: 'sd',
      },
    },
    chartPatch: {
      type: 'box-plot',
      title: 'Distribusi Respon per Kelompok Dosis',
      subtitle: 'n = 4 replikasi per perlakuan (Box Plot IQR + Median)',
      mapping: {
        xColumnId: 'col_x',
        yColumnIds: ['col_y1'],
      },
      scales: {
        x: {
          mode: 'auto-fit',
          paddingRatio: 0.08,
          min: null,
          max: null,
          step: null,
          isLog: false,
          label: 'Perlakuan',
          tickRotation: 0,
          wrapLabels: true,
        },
        y: {
          mode: 'auto-fit',
          paddingRatio: 0.08,
          min: null,
          max: null,
          step: null,
          isLog: false,
          label: 'Aktivitas (%)',
        },
      },
      style: { ...STYLE_PRESETS.academic.chartStyle },
    },
  },
];

export const DEFAULT_SAMPLE_DATASET = SAMPLE_DATASETS[0];
