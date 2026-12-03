export type SchemaVersion = '1.0.0';

export type AspectRatio =
  | '16:9'
  | '4:3'
  | '1:1'
  | '4:5'
  | '9:16'
  | 'journal-1col'
  | 'journal-2col';
export type CanvasLayoutMode = 'single' | '1x2' | '2x2';
export type CanvasBackgroundType = 'solid' | 'transparent';

export interface CanvasBackground {
  type: CanvasBackgroundType;
  /** Hex color used when type === 'solid' (retained as fallback when toggled to transparent) */
  color: string;
}

export interface CanvasPadding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface CanvasConfig {
  aspectRatio: AspectRatio;
  width: number;
  height: number;
  layoutMode: CanvasLayoutMode;
  background: CanvasBackground;
  padding: CanvasPadding;
}

export interface ProjectMeta {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export type ColumnDataType = 'number' | 'string' | 'date';
export type ColumnRole = 'x' | 'y' | 'error';

export interface DatasetColumn {
  id: string;
  name: string;
  type: ColumnDataType;
  role: ColumnRole;
  /** Links an error column (SD/SEM) to its parent Y data column */
  linkedTo?: string;
}

export type CellValue = string | number | null;
export type DatasetRow = Record<string, CellValue>;

export type DecimalSeparatorOption = 'auto' | 'dot' | 'comma';
export type MissingValuePolicy = 'break' | 'connect' | 'zero';
export type ErrorMetric = 'sd' | 'sem';

export interface DatasetOptions {
  decimalSeparator: DecimalSeparatorOption;
  missingValuePolicy: MissingValuePolicy;
  replicateMode: boolean;
  errorMetric: ErrorMetric;
}

export interface Dataset {
  columns: DatasetColumn[];
  rows: DatasetRow[];
  options: DatasetOptions;
}

export type ChartType =
  | 'bar-vertical'
  | 'bar-horizontal'
  | 'grouped-bar'
  | 'stacked-bar'
  | 'line'
  | 'area'
  | 'pie'
  | 'donut'
  | 'scatter'
  | 'box-plot'
  | 'combo';

export interface ChartMapping {
  xColumnId: string | null;
  yColumnIds: string[];
}

export type AxisScaleMode = 'auto-fit' | 'baseline-0' | 'manual';
export type TickRotation = 0 | 45 | 90;

export interface XAxisScaleConfig {
  mode: AxisScaleMode;
  paddingRatio: number;
  min: number | null;
  max: number | null;
  step: number | null;
  isLog: boolean;
  label: string;
  tickRotation: TickRotation;
  wrapLabels: boolean;
}

export interface YAxisScaleConfig {
  mode: AxisScaleMode;
  paddingRatio: number;
  min: number | null;
  max: number | null;
  step: number | null;
  isLog: boolean;
  label: string;
}

export interface SecondaryYAxisConfig {
  enabled: boolean;
  label: string;
}

export interface ChartScales {
  x: XAxisScaleConfig;
  y: YAxisScaleConfig;
  /** Optional secondary right Y-axis for Combo Charts */
  y2?: SecondaryYAxisConfig;
}

export type StylePresetId = 'presentation' | 'academic';
export type PaletteId =
  | 'modern-vivid'
  | 'presentation-ocean'
  | 'okabe-ito'
  | 'academic-grayscale'
  | 'editorial-earth';
export type LegendPosition = 'none' | 'top' | 'top-right' | 'bottom' | 'right';
export type ChartFontScale = 'sm' | 'md' | 'lg';
export type ChartSortOrder = 'none' | 'asc' | 'desc';

export interface DataLabelsConfig {
  enabled: boolean;
  decimals: number;
  showPercentage: boolean;
}

export interface ChartStyle {
  preset: StylePresetId;
  palette: PaletteId;
  fontFamily: string;
  /** Optional relative typography scale for chart labels & titles (defaults to 'md') */
  fontScale?: ChartFontScale;
  /** Optional per-series (or per-slice on Pie/Donut) hex color overrides */
  seriesColors?: Record<string, string>;
  /** Optional focused X category label for storytelling highlight (non-matching items dim) */
  highlightedCategory?: string | null;
  showGrid: boolean;
  showTickMarks: boolean;
  cornerRadius: number;
  legendPosition: LegendPosition;
  dataLabels: DataLabelsConfig;
}

export type RegressionType = 'linear';

export interface RegressionConfig {
  enabled: boolean;
  type: RegressionType;
  showEquation: boolean;
  showRSquared: boolean;
}

export interface ReferenceLine {
  id: string;
  axis: 'x' | 'y';
  value: number;
  label: string;
  dashed: boolean;
  color?: string;
}

export type SummaryBoxPosition =
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right';

export interface SummaryBoxConfig {
  enabled: boolean;
  position: SummaryBoxPosition;
}

export interface ChartAnalysis {
  showErrorBars: boolean;
  regression: RegressionConfig;
  referenceLines: ReferenceLine[];
  summaryBox: SummaryBoxConfig;
}

export interface ChartConfig {
  id: string;
  slotIndex: number;
  type: ChartType;
  title: string;
  subtitle: string;
  /** Optional footer source / methodological caption rendered inside #imd-export-root */
  sourceNote?: string;
  /** Non-destructive display sort order by primary Y series */
  sortOrder?: ChartSortOrder;
  mapping: ChartMapping;
  scales: ChartScales;
  style: ChartStyle;
  analysis: ChartAnalysis;
}

export interface CanvasPoint {
  x: number;
  y: number;
}

export interface CalloutArrowAnnotation {
  id: string;
  type: 'callout-arrow';
  from: CanvasPoint;
  to: CanvasPoint;
  text: string;
  color?: string;
}

export interface HighlightBoxAnnotation {
  id: string;
  type: 'highlight-box';
  x: number;
  y: number;
  width: number;
  height: number;
  label?: string;
  color?: string;
}

export interface FreeTextAnnotation {
  id: string;
  type: 'text';
  position: CanvasPoint;
  text: string;
  fontSize?: number;
  color?: string;
}

export interface SignificanceBracketAnnotation {
  id: string;
  type: 'significance-bracket';
  x1: number;
  x2: number;
  y: number;
  tickHeight?: number;
  label: string;
  color?: string;
}

export type Annotation =
  | CalloutArrowAnnotation
  | HighlightBoxAnnotation
  | FreeTextAnnotation
  | SignificanceBracketAnnotation;

export interface ProjectSchema {
  schemaVersion: SchemaVersion;
  meta: ProjectMeta;
  canvas: CanvasConfig;
  dataset: Dataset;
  charts: ChartConfig[];
  annotations: Annotation[];
}

/** Portable Theme Template (.json): styling only, never overwrites dataset, meta, or annotations */
export interface ThemeTemplate {
  schemaVersion: SchemaVersion;
  name: string;
  canvas: Pick<CanvasConfig, 'background' | 'padding'>;
  chartStyle: ChartStyle;
}

export const ASPECT_RATIO_DIMENSIONS: Record<
  AspectRatio,
  { width: number; height: number }
> = {
  '16:9': { width: 1600, height: 900 },
  '4:3': { width: 1200, height: 900 },
  '1:1': { width: 1080, height: 1080 },
  '4:5': { width: 1080, height: 1350 },
  '9:16': { width: 1080, height: 1920 },
  'journal-1col': { width: 1050, height: 780 },
  'journal-2col': { width: 2100, height: 1050 },
};

export interface CanvasPresetMeta {
  id: AspectRatio;
  shortLabel: string;
  labelId: string;
  labelEn: string;
  group: 'standard' | 'social' | 'journal';
}

export const CANVAS_SIZE_PRESETS: CanvasPresetMeta[] = [
  { id: '16:9', shortLabel: '16:9', labelId: '16:9 Slide Lebar', labelEn: '16:9 Widescreen', group: 'standard' },
  { id: '4:3', shortLabel: '4:3', labelId: '4:3 Slide Klasik', labelEn: '4:3 Classic Slide', group: 'standard' },
  { id: '1:1', shortLabel: '1:1', labelId: '1:1 Persegi', labelEn: '1:1 Square', group: 'standard' },
  { id: '4:5', shortLabel: '4:5', labelId: '4:5 Instagram Portrait', labelEn: '4:5 Instagram Portrait', group: 'social' },
  { id: '9:16', shortLabel: '9:16', labelId: '9:16 Story / Reels', labelEn: '9:16 Story / Reels', group: 'social' },
  { id: 'journal-1col', shortLabel: '1-Col', labelId: 'Jurnal 1-Kolom (~89mm)', labelEn: 'Journal 1-Column (~89mm)', group: 'journal' },
  { id: 'journal-2col', shortLabel: '2-Col', labelId: 'Jurnal 2-Kolom (~178mm)', labelEn: 'Journal 2-Column (~178mm)', group: 'journal' },
];

export const LAYOUT_SLOT_COUNT: Record<CanvasLayoutMode, number> = {
  single: 1,
  '1x2': 2,
  '2x2': 4,
};

export function getDefaultYScaleMode(chartType: ChartType): AxisScaleMode {
  switch (chartType) {
    case 'bar-vertical':
    case 'bar-horizontal':
    case 'grouped-bar':
    case 'stacked-bar':
    case 'area':
    case 'combo':
      return 'baseline-0';
    case 'line':
    case 'scatter':
    case 'box-plot':
    case 'pie':
    case 'donut':
      return 'auto-fit';
  }
}

export function isDarkHexColor(hex: string): boolean {
  const cleaned = hex.replace('#', '').trim();
  const normalized =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : cleaned;
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
    return false;
  }
  const r = parseInt(normalized.slice(0, 2), 16);
  const g = parseInt(normalized.slice(2, 4), 16);
  const b = parseInt(normalized.slice(4, 6), 16);
  const relativeLuminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return relativeLuminance < 0.45;
}
