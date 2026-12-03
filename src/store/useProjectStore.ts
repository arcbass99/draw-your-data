import Papa from 'papaparse';
import { create, useStore } from 'zustand';
import { temporal, type TemporalState } from 'zundo';
import {
  ASPECT_RATIO_DIMENSIONS,
  LAYOUT_SLOT_COUNT,
  getDefaultYScaleMode,
  type Annotation,
  type AspectRatio,
  type CanvasBackground,
  type CanvasLayoutMode,
  type CellValue,
  type ChartAnalysis,
  type ChartConfig,
  type ChartMapping,
  type ChartSortOrder,
  type ChartStyle,
  type ChartType,
  type ColumnRole,
  type Dataset,
  type DatasetColumn,
  type DatasetRow,
  type DecimalSeparatorOption,
  type ErrorMetric,
  type MissingValuePolicy,
  type ProjectSchema,
  type ReferenceLine,
  type SecondaryYAxisConfig,
  type StylePresetId,
  type ThemeTemplate,
  type XAxisScaleConfig,
  type YAxisScaleConfig,
} from '@/types/project';
import { DEFAULT_SAMPLE_DATASET, SAMPLE_DATASETS } from '@/presets/sampleData';
import { STUDIO_TEMPLATES, type StudioTemplateId } from '@/presets/templates';
import { STYLE_PRESETS } from '@/presets/styles';
import {
  detectDecimalSeparator,
  inferColumnType,
  parseCleanNumber,
  parseDateValue,
  parseTabularString,
  reparseDatasetDecimals,
  stripUnitsInDataset,
  transposeDataset,
} from '@/engine/stats/sanitizer';

function createId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createDefaultChart(slotIndex = 0, overrides?: Partial<ChartConfig>): ChartConfig {
  const defaultType: ChartType = overrides?.type ?? 'bar-vertical';
  return {
    id: `chart_${slotIndex + 1}`,
    slotIndex,
    type: defaultType,
    title: slotIndex === 0 ? 'Judul Grafik' : `Grafik ${slotIndex + 1}`,
    subtitle: '',
    mapping: {
      xColumnId: null,
      yColumnIds: [],
    },
    scales: {
      x: {
        mode: 'auto-fit',
        paddingRatio: 0.08,
        min: null,
        max: null,
        step: null,
        isLog: false,
        label: 'Sumbu X',
        tickRotation: 0,
        wrapLabels: true,
      },
      y: {
        mode: getDefaultYScaleMode(defaultType),
        paddingRatio: 0.08,
        min: null,
        max: null,
        step: null,
        isLog: false,
        label: 'Sumbu Y',
      },
    },
    style: {
      ...STYLE_PRESETS.presentation.chartStyle,
      dataLabels: { ...STYLE_PRESETS.presentation.chartStyle.dataLabels },
    },
    analysis: {
      showErrorBars: false,
      regression: {
        enabled: false,
        type: 'linear',
        showEquation: true,
        showRSquared: true,
      },
      referenceLines: [],
      summaryBox: {
        enabled: false,
        position: 'bottom-right',
      },
    },
    ...overrides,
  };
}

export function createEmptyProject(nowIso = new Date().toISOString()): ProjectSchema {
  const dims = ASPECT_RATIO_DIMENSIONS['16:9'];
  return {
    schemaVersion: '1.0.0',
    meta: {
      id: createId('proj'),
      name: 'Proyek Tanpa Judul',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    canvas: {
      aspectRatio: '16:9',
      width: dims.width,
      height: dims.height,
      layoutMode: 'single',
      background: {
        type: 'solid',
        color: '#FFFFFF',
      },
      padding: { top: 48, right: 48, bottom: 48, left: 48 },
    },
    dataset: {
      columns: [],
      rows: [],
      options: {
        decimalSeparator: 'auto',
        missingValuePolicy: 'break',
        replicateMode: false,
        errorMetric: 'sd',
      },
    },
    charts: [createDefaultChart(0)],
    annotations: [],
  };
}

function autoMapDatasetToChart(dataset: Dataset): ChartConfig['mapping'] {
  const xCol =
    dataset.columns.find((col) => col.role === 'x') ?? dataset.columns[0] ?? null;
  const yCols = dataset.columns
    .filter((col) => col.role === 'y' && col.id !== xCol?.id)
    .map((col) => col.id);

  return {
    xColumnId: xCol ? xCol.id : null,
    yColumnIds: yCols,
  };
}

function syncChartsMappingWithDataset(
  charts: ChartConfig[],
  dataset: Dataset,
  forceRemap = false,
): ChartConfig[] {
  const autoMapping = autoMapDatasetToChart(dataset);
  const validColIds = new Set(dataset.columns.map((c) => c.id));
  const xCol = dataset.columns.find((c) => c.id === autoMapping.xColumnId);
  const firstYCol = dataset.columns.find((c) => c.id === autoMapping.yColumnIds[0]);

  return charts.map((chart) => {
    const existingXValid =
      chart.mapping.xColumnId !== null && validColIds.has(chart.mapping.xColumnId);
    const existingYValid = chart.mapping.yColumnIds.filter((id) => {
      const col = dataset.columns.find((c) => c.id === id);
      return col !== undefined && col.role === 'y';
    });

    const nextMapping =
      forceRemap || !existingXValid || existingYValid.length === 0
        ? autoMapping
        : { xColumnId: chart.mapping.xColumnId, yColumnIds: existingYValid };

    return {
      ...chart,
      mapping: nextMapping,
      scales: forceRemap
        ? {
            ...chart.scales,
            x: {
              ...chart.scales.x,
              label: xCol?.name ?? chart.scales.x.label,
            },
            y: {
              ...chart.scales.y,
              label: firstYCol?.name ?? chart.scales.y.label,
            },
          }
        : chart.scales,
    };
  });
}

function refreshColumnTypes(
  columns: DatasetColumn[],
  rows: DatasetRow[],
  decimalOption: DecimalSeparatorOption,
): DatasetColumn[] {
  const rawStrings: string[] = [];
  for (const row of rows) {
    for (const col of columns) {
      const val = row[col.id];
      if (typeof val === 'string' && val.trim() !== '') rawStrings.push(val);
    }
  }
  const decimalMode = detectDecimalSeparator(rawStrings, decimalOption);
  return columns.map((col) => ({
    ...col,
    type: inferColumnType(
      rows.map((r) => r[col.id]),
      decimalMode,
    ),
  }));
}

export interface TrackedProjectSlice {
  project: ProjectSchema;
  hasStarted: boolean;
}

export interface ProjectStoreState extends TrackedProjectSlice {
  setProjectName: (name: string) => void;
  setAspectRatio: (aspectRatio: AspectRatio) => void;
  setCanvasBackground: (background: CanvasBackground) => void;
  setLayoutMode: (layoutMode: CanvasLayoutMode) => void;
  loadSampleData: (sampleId?: string) => void;
  loadTemplatePreset: (templateId: StudioTemplateId) => void;
  startFromScratch: () => void;
  importDataset: (dataset: Dataset, projectName?: string) => void;
  updateCellValue: (rowIndex: number, columnId: string, value: CellValue) => void;
  pasteIntoGrid: (startRow: number, startColIndex: number, rawText: string) => number;
  addEmptyRow: () => void;
  deleteRow: (rowIndex: number) => void;
  removeEmptyRows: () => number;
  addColumn: (role?: ColumnRole) => void;
  deleteColumn: (columnId: string) => void;
  renameColumn: (columnId: string, name: string) => void;
  setColumnRole: (columnId: string, role: ColumnRole) => void;
  transposeCurrentDataset: () => void;
  stripUnits: () => number;
  setDecimalSeparator: (separator: DecimalSeparatorOption) => void;
  setMissingValuePolicy: (policy: MissingValuePolicy) => void;
  setReplicateOptions: (patch: { replicateMode?: boolean; errorMetric?: ErrorMetric }) => void;
  setChartType: (chartId: string, chartType: ChartType) => void;
  updateChartMeta: (
    chartId: string,
    patch: { title?: string; subtitle?: string; sourceNote?: string },
  ) => void;
  updateChartMapping: (chartId: string, mapping: Partial<ChartMapping>) => void;
  updateAxisScale: <A extends 'x' | 'y'>(
    chartId: string,
    axis: A,
    patch: Partial<A extends 'x' ? XAxisScaleConfig : YAxisScaleConfig>,
  ) => void;
  updateSecondaryYAxis: (chartId: string, patch: Partial<SecondaryYAxisConfig>) => void;
  resetAxisScale: (chartId: string, axis: 'x' | 'y') => void;
  updateChartAnalysis: (chartId: string, patch: Partial<ChartAnalysis>) => void;
  addReferenceLine: (chartId: string, line: Omit<ReferenceLine, 'id'>) => void;
  removeReferenceLine: (chartId: string, refLineId: string) => void;
  applyStylePreset: (chartId: string, presetId: StylePresetId) => void;
  updateChartStyle: (chartId: string, patch: Partial<ChartStyle>) => void;
  setSeriesColor: (chartId: string, seriesKey: string, hex: string) => void;
  clearSeriesColors: (chartId: string) => void;
  setChartSortOrder: (chartId: string, sortOrder: ChartSortOrder) => void;
  applyThemeTemplate: (template: ThemeTemplate) => void;
  addAnnotation: (annotation: Annotation) => void;
  updateAnnotation: (id: string, patch: Partial<Annotation>) => void;
  removeAnnotation: (id: string) => void;
  clearAnnotations: () => void;
  loadProject: (project: ProjectSchema) => void;
  createNewProject: () => void;
  resetProject: () => void;
}

function touchProject(project: ProjectSchema): ProjectSchema {
  return {
    ...project,
    meta: {
      ...project.meta,
      updatedAt: new Date().toISOString(),
    },
  };
}

export const useProjectStore = create<ProjectStoreState>()(
  temporal(
    (set, get) => ({
      project: createEmptyProject(),
      hasStarted: false,

      setProjectName: (name) =>
        set((state) => ({
          project: touchProject({
            ...state.project,
            meta: { ...state.project.meta, name },
          }),
        })),

      setAspectRatio: (aspectRatio) =>
        set((state) => {
          const dims = ASPECT_RATIO_DIMENSIONS[aspectRatio];
          return {
            project: touchProject({
              ...state.project,
              canvas: {
                ...state.project.canvas,
                aspectRatio,
                width: dims.width,
                height: dims.height,
              },
            }),
          };
        }),

      setCanvasBackground: (background) =>
        set((state) => ({
          project: touchProject({
            ...state.project,
            canvas: {
              ...state.project.canvas,
              background: { ...background },
            },
          }),
        })),

      setLayoutMode: (layoutMode) =>
        set((state) => {
          const targetSlots = LAYOUT_SLOT_COUNT[layoutMode];
          const existing = state.project.charts;
          const baseChart = existing[0] ?? createDefaultChart(0);
          const nextCharts: ChartConfig[] = [];

          for (let slot = 0; slot < targetSlots; slot += 1) {
            if (existing[slot]) {
              nextCharts.push({ ...existing[slot], slotIndex: slot });
            } else {
              nextCharts.push(
                createDefaultChart(slot, {
                  type: baseChart.type,
                  mapping: {
                    xColumnId: baseChart.mapping.xColumnId,
                    yColumnIds: [...baseChart.mapping.yColumnIds],
                  },
                  style: {
                    ...baseChart.style,
                    dataLabels: { ...baseChart.style.dataLabels },
                  },
                }),
              );
            }
          }

          return {
            project: touchProject({
              ...state.project,
              canvas: {
                ...state.project.canvas,
                layoutMode,
              },
              charts: nextCharts,
            }),
          };
        }),

      loadSampleData: (sampleId) =>
        set((state) => {
          const preset =
            SAMPLE_DATASETS.find((item) => item.id === sampleId) ??
            DEFAULT_SAMPLE_DATASET;
          const clonedDataset: Dataset = {
            columns: preset.dataset.columns.map((c) => ({ ...c })),
            rows: preset.dataset.rows.map((r) => ({ ...r })),
            options: { ...preset.dataset.options },
          };
          const primaryChart = createDefaultChart(0, {
            ...preset.chartPatch,
            id: state.project.charts[0]?.id ?? 'chart_1',
            slotIndex: 0,
          });

          return {
            hasStarted: true,
            project: touchProject({
              ...state.project,
              meta: {
                ...state.project.meta,
                name: preset.projectName,
              },
              dataset: clonedDataset,
              charts: [primaryChart, ...state.project.charts.slice(1)],
            }),
          };
        }),

      loadTemplatePreset: (templateId) =>
        set((state) => {
          const tpl =
            STUDIO_TEMPLATES.find((item) => item.id === templateId) ?? STUDIO_TEMPLATES[0];
          const sample =
            SAMPLE_DATASETS.find((item) => item.id === tpl.sampleId) ?? DEFAULT_SAMPLE_DATASET;
          const dims = ASPECT_RATIO_DIMENSIONS[tpl.aspectRatio];
          const clonedDataset: Dataset = {
            columns: sample.dataset.columns.map((c) => ({ ...c })),
            rows: sample.dataset.rows.map((r) => ({ ...r })),
            options: {
              ...sample.dataset.options,
              ...(tpl.datasetOptionsPatch ?? {}),
            },
          };

          const baseChart = createDefaultChart(0, {
            ...sample.chartPatch,
            id: state.project.charts[0]?.id ?? 'chart_1',
            slotIndex: 0,
            type: tpl.chartType,
            title: tpl.title ?? sample.chartPatch.title ?? tpl.projectName,
            subtitle: tpl.subtitle ?? sample.chartPatch.subtitle ?? '',
            sourceNote: tpl.sourceNote,
          });

          const primaryChart: ChartConfig = {
            ...baseChart,
            scales: {
              ...baseChart.scales,
              y: {
                ...baseChart.scales.y,
                mode: getDefaultYScaleMode(tpl.chartType),
              },
            },
            style: {
              ...baseChart.style,
              ...tpl.stylePatch,
              dataLabels: {
                ...baseChart.style.dataLabels,
                ...(tpl.stylePatch.dataLabels ?? {}),
              },
            },
            analysis: {
              ...baseChart.analysis,
              ...(tpl.analysisPatch ?? {}),
            },
          };

          return {
            hasStarted: true,
            project: touchProject({
              ...state.project,
              meta: {
                ...state.project.meta,
                name: tpl.projectName,
              },
              canvas: {
                ...state.project.canvas,
                aspectRatio: tpl.aspectRatio,
                width: dims.width,
                height: dims.height,
                layoutMode: 'single',
                background: { ...tpl.background },
              },
              dataset: clonedDataset,
              charts: [primaryChart],
              annotations: tpl.annotations ? tpl.annotations.map((a) => ({ ...a })) : [],
            }),
          };
        }),

      startFromScratch: () =>
        set((state) => {
          const starterDataset: Dataset = {
            columns: [
              { id: 'col_x', name: 'Kategori / X', type: 'string', role: 'x' },
              { id: 'col_y1', name: 'Seri 1', type: 'number', role: 'y' },
            ],
            rows: [
              { col_x: '', col_y1: null },
              { col_x: '', col_y1: null },
              { col_x: '', col_y1: null },
              { col_x: '', col_y1: null },
            ],
            options: {
              decimalSeparator: 'auto',
              missingValuePolicy: 'break',
              replicateMode: false,
              errorMetric: 'sd',
            },
          };

          const firstChart = state.project.charts[0] ?? createDefaultChart(0);
          const updatedFirstChart: ChartConfig = {
            ...firstChart,
            title: 'Grafik Baru',
            subtitle: '',
            mapping: { xColumnId: 'col_x', yColumnIds: ['col_y1'] },
          };

          return {
            hasStarted: true,
            project: touchProject({
              ...state.project,
              meta: {
                ...state.project.meta,
                name: 'Dataset Baru',
              },
              dataset: starterDataset,
              charts: [updatedFirstChart, ...state.project.charts.slice(1)],
            }),
          };
        }),

      importDataset: (dataset, projectName) =>
        set((state) => {
          const nextCharts = syncChartsMappingWithDataset(state.project.charts, dataset, true);
          if (nextCharts[0] && projectName) {
            nextCharts[0] = { ...nextCharts[0], title: projectName };
          }

          return {
            hasStarted: true,
            project: touchProject({
              ...state.project,
              meta: {
                ...state.project.meta,
                name: projectName ?? state.project.meta.name,
              },
              dataset,
              charts: nextCharts,
            }),
          };
        }),

      updateCellValue: (rowIndex, columnId, value) =>
        set((state) => {
          const nextRows = state.project.dataset.rows.map((row, idx) =>
            idx === rowIndex ? { ...row, [columnId]: value } : row,
          );
          const nextColumns = refreshColumnTypes(
            state.project.dataset.columns,
            nextRows,
            state.project.dataset.options.decimalSeparator,
          );
          return {
            hasStarted: true,
            project: touchProject({
              ...state.project,
              dataset: {
                ...state.project.dataset,
                columns: nextColumns,
                rows: nextRows,
              },
            }),
          };
        }),

      pasteIntoGrid: (startRow, startColIndex, rawText) => {
        const state = get();
        const { dataset } = state.project;
        const trimmed = rawText.trim();
        if (!trimmed) return 0;

        // If pasting into (0, 0) on an all-empty starter table, treat as a smart full-table paste
        const isStarterBlank =
          startRow === 0 &&
          startColIndex === 0 &&
          dataset.rows.every((r) =>
            Object.values(r).every((v) => v === null || v === '' || v === undefined),
          );

        if (isStarterBlank) {
          const parsed = parseTabularString(trimmed, dataset.options);
          if (parsed && parsed.rows.length > 0) {
            state.importDataset(parsed, state.project.meta.name);
            return parsed.rows.length * parsed.columns.length;
          }
        }

        const firstLine = trimmed.split(/\r?\n/)[0] ?? '';
        const delimiter = firstLine.includes('\t')
          ? '\t'
          : firstLine.includes(';') && !firstLine.includes(',')
            ? ';'
            : undefined;
        const parsed = Papa.parse<string[]>(trimmed, {
          delimiter,
          skipEmptyLines: 'greedy',
        });
        const pastedRows = parsed.data.filter((r) => r.some((c) => c.trim() !== ''));
        if (pastedRows.length === 0) return 0;

        const decimalMode = detectDecimalSeparator(
          pastedRows.flat(),
          dataset.options.decimalSeparator,
        );

        const nextColumns: DatasetColumn[] = dataset.columns.map((c) => ({ ...c }));
        const maxPastedCols = Math.max(...pastedRows.map((r) => r.length));
        const requiredColCount = startColIndex + maxPastedCols;

        while (nextColumns.length < requiredColCount) {
          const idx = nextColumns.length;
          nextColumns.push({
            id: createId('col'),
            name: `Y${idx}`,
            type: 'number',
            role: 'y',
          });
        }

        const nextRows: DatasetRow[] = dataset.rows.map((r) => ({ ...r }));
        const requiredRowCount = startRow + pastedRows.length;
        while (nextRows.length < requiredRowCount) {
          const blank: DatasetRow = {};
          for (const col of nextColumns) blank[col.id] = null;
          nextRows.push(blank);
        }

        let updatedCells = 0;
        pastedRows.forEach((pRow, rOffset) => {
          const targetRow = nextRows[startRow + rOffset];
          pRow.forEach((rawCell, cOffset) => {
            const col = nextColumns[startColIndex + cOffset];
            if (!col) return;
            const cellStr = rawCell.trim();
            if (cellStr === '') {
              targetRow[col.id] = null;
            } else if (parseDateValue(cellStr) !== null) {
              targetRow[col.id] = cellStr;
            } else {
              const num = parseCleanNumber(cellStr, decimalMode);
              targetRow[col.id] = num !== null ? num : cellStr;
            }
            updatedCells += 1;
          });
        });

        const inferredCols = refreshColumnTypes(
          nextColumns,
          nextRows,
          dataset.options.decimalSeparator,
        );
        const nextDataset: Dataset = {
          ...dataset,
          columns: inferredCols,
          rows: nextRows,
        };
        const nextCharts = syncChartsMappingWithDataset(
          state.project.charts,
          nextDataset,
          nextColumns.length > dataset.columns.length,
        );

        set({
          hasStarted: true,
          project: touchProject({
            ...state.project,
            dataset: nextDataset,
            charts: nextCharts,
          }),
        });

        return updatedCells;
      },

      addEmptyRow: () =>
        set((state) => {
          const newRow: DatasetRow = {};
          for (const col of state.project.dataset.columns) {
            newRow[col.id] = col.type === 'number' ? null : '';
          }
          return {
            hasStarted: true,
            project: touchProject({
              ...state.project,
              dataset: {
                ...state.project.dataset,
                rows: [...state.project.dataset.rows, newRow],
              },
            }),
          };
        }),

      deleteRow: (rowIndex) =>
        set((state) => ({
          project: touchProject({
            ...state.project,
            dataset: {
              ...state.project.dataset,
              rows: state.project.dataset.rows.filter((_, idx) => idx !== rowIndex),
            },
          }),
        })),

      removeEmptyRows: () => {
        const state = get();
        const before = state.project.dataset.rows.length;
        const filtered = state.project.dataset.rows.filter((row) =>
          state.project.dataset.columns.some((col) => {
            const val = row[col.id];
            return val !== null && val !== undefined && String(val).trim() !== '';
          }),
        );
        const removed = before - filtered.length;
        if (removed === 0) return 0;

        set({
          project: touchProject({
            ...state.project,
            dataset: {
              ...state.project.dataset,
              rows: filtered,
            },
          }),
        });
        return removed;
      },

      addColumn: (role = 'y') =>
        set((state) => {
          const existingCols = state.project.dataset.columns;
          const yCount = existingCols.filter((c) => c.role === 'y').length;
          const firstY = existingCols.find((c) => c.role === 'y');
          const colId = createId('col');
          const newCol: DatasetColumn = {
            id: colId,
            name: role === 'error' ? `SD ${firstY?.name ?? 'Y'}` : `Seri ${yCount + 1}`,
            type: 'number',
            role,
            ...(role === 'error' && firstY ? { linkedTo: firstY.id } : {}),
          };

          const nextCols = [...existingCols, newCol];
          const nextRows = state.project.dataset.rows.map((r) => ({
            ...r,
            [colId]: null,
          }));
          const nextDataset: Dataset = {
            ...state.project.dataset,
            columns: nextCols,
            rows: nextRows,
          };

          const nextCharts =
            role === 'y'
              ? state.project.charts.map((chart) => ({
                  ...chart,
                  mapping: {
                    ...chart.mapping,
                    yColumnIds: [...chart.mapping.yColumnIds, colId],
                  },
                }))
              : state.project.charts;

          return {
            hasStarted: true,
            project: touchProject({
              ...state.project,
              dataset: nextDataset,
              charts: nextCharts,
            }),
          };
        }),

      deleteColumn: (columnId) =>
        set((state) => {
          const cols = state.project.dataset.columns;
          if (cols.length <= 1) return state;

          const nextCols = cols
            .filter((c) => c.id !== columnId)
            .map((c) => (c.linkedTo === columnId ? { ...c, linkedTo: undefined } : c));

          // Ensure there is still an X column
          if (!nextCols.some((c) => c.role === 'x') && nextCols[0]) {
            nextCols[0] = { ...nextCols[0], role: 'x' };
          }

          const nextRows = state.project.dataset.rows.map((row) => {
            const clone = { ...row };
            delete clone[columnId];
            return clone;
          });

          const nextDataset: Dataset = {
            ...state.project.dataset,
            columns: nextCols,
            rows: nextRows,
          };
          const nextCharts = syncChartsMappingWithDataset(state.project.charts, nextDataset);

          return {
            project: touchProject({
              ...state.project,
              dataset: nextDataset,
              charts: nextCharts,
            }),
          };
        }),

      renameColumn: (columnId, name) =>
        set((state) => {
          const oldCol = state.project.dataset.columns.find((c) => c.id === columnId);
          const nextCols = state.project.dataset.columns.map((c) =>
            c.id === columnId ? { ...c, name } : c,
          );

          const nextCharts = state.project.charts.map((chart) => {
            let xLabel = chart.scales.x.label;
            let yLabel = chart.scales.y.label;
            if (oldCol && chart.mapping.xColumnId === columnId && xLabel === oldCol.name) {
              xLabel = name;
            }
            if (oldCol && chart.mapping.yColumnIds[0] === columnId && yLabel === oldCol.name) {
              yLabel = name;
            }
            return {
              ...chart,
              scales: {
                ...chart.scales,
                x: { ...chart.scales.x, label: xLabel },
                y: { ...chart.scales.y, label: yLabel },
              },
            };
          });

          return {
            project: touchProject({
              ...state.project,
              dataset: {
                ...state.project.dataset,
                columns: nextCols,
              },
              charts: nextCharts,
            }),
          };
        }),

      setColumnRole: (columnId, role) =>
        set((state) => {
          const firstY = state.project.dataset.columns.find(
            (c) => c.role === 'y' && c.id !== columnId,
          );
          const nextCols = state.project.dataset.columns.map((col) => {
            if (col.id === columnId) {
              return {
                ...col,
                role,
                linkedTo: role === 'error' ? firstY?.id : undefined,
              };
            }
            // Only one primary X column at a time
            if (role === 'x' && col.role === 'x') {
              return { ...col, role: 'y' as ColumnRole, linkedTo: undefined };
            }
            return col;
          });

          const nextDataset: Dataset = {
            ...state.project.dataset,
            columns: nextCols,
          };
          const nextCharts = syncChartsMappingWithDataset(
            state.project.charts,
            nextDataset,
            true,
          );

          return {
            project: touchProject({
              ...state.project,
              dataset: nextDataset,
              charts: nextCharts,
            }),
          };
        }),

      transposeCurrentDataset: () =>
        set((state) => {
          const transposed = transposeDataset(state.project.dataset);
          const nextCharts = syncChartsMappingWithDataset(
            state.project.charts,
            transposed,
            true,
          );

          return {
            project: touchProject({
              ...state.project,
              dataset: transposed,
              charts: nextCharts,
            }),
          };
        }),

      stripUnits: () => {
        const state = get();
        const { dataset: cleanedDataset, cleanedCount } = stripUnitsInDataset(
          state.project.dataset,
        );
        if (cleanedCount === 0) return 0;

        const nextCharts = syncChartsMappingWithDataset(
          state.project.charts,
          cleanedDataset,
        );
        set({
          project: touchProject({
            ...state.project,
            dataset: cleanedDataset,
            charts: nextCharts,
          }),
        });
        return cleanedCount;
      },

      setDecimalSeparator: (decimalSeparator) =>
        set((state) => {
          const reparsed = reparseDatasetDecimals(state.project.dataset, decimalSeparator);
          return {
            project: touchProject({
              ...state.project,
              dataset: reparsed,
            }),
          };
        }),

      setMissingValuePolicy: (missingValuePolicy) =>
        set((state) => ({
          project: touchProject({
            ...state.project,
            dataset: {
              ...state.project.dataset,
              options: {
                ...state.project.dataset.options,
                missingValuePolicy,
              },
            },
          }),
        })),

      setReplicateOptions: (patch) =>
        set((state) => ({
          project: touchProject({
            ...state.project,
            dataset: {
              ...state.project.dataset,
              options: {
                ...state.project.dataset.options,
                ...patch,
              },
            },
            // Auto-enable error bars when turning on replicate mode for immediate visual feedback
            charts: patch.replicateMode
              ? state.project.charts.map((chart) => ({
                  ...chart,
                  analysis: { ...chart.analysis, showErrorBars: true },
                }))
              : state.project.charts,
          }),
        })),

      setChartType: (chartId, chartType) =>
        set((state) => ({
          project: touchProject({
            ...state.project,
            charts: state.project.charts.map((chart) => {
              if (chart.id !== chartId) return chart;
              const nextYMode =
                chart.scales.y.mode === 'manual'
                  ? 'manual'
                  : getDefaultYScaleMode(chartType);
              return {
                ...chart,
                type: chartType,
                scales: {
                  ...chart.scales,
                  y: {
                    ...chart.scales.y,
                    mode: nextYMode,
                  },
                },
              };
            }),
          }),
        })),

      updateChartMeta: (chartId, patch) =>
        set((state) => ({
          project: touchProject({
            ...state.project,
            charts: state.project.charts.map((chart) =>
              chart.id === chartId ? { ...chart, ...patch } : chart,
            ),
          }),
        })),

      updateChartMapping: (chartId, mapping) =>
        set((state) => ({
          project: touchProject({
            ...state.project,
            charts: state.project.charts.map((chart) =>
              chart.id === chartId
                ? {
                    ...chart,
                    mapping: { ...chart.mapping, ...mapping },
                  }
                : chart,
            ),
          }),
        })),

      updateAxisScale: (chartId, axis, patch) =>
        set((state) => ({
          project: touchProject({
            ...state.project,
            charts: state.project.charts.map((chart) => {
              if (chart.id !== chartId) return chart;
              const currentAxis = chart.scales[axis];
              const nextAxis = { ...currentAxis, ...patch };
              // Entering any explicit numeric Min/Max/Step automatically switches to Manual mode
              const touchedManualBound =
                ('min' in patch && patch.min !== null) ||
                ('max' in patch && patch.max !== null) ||
                ('step' in patch && patch.step !== null);
              if (touchedManualBound && !('mode' in patch)) {
                nextAxis.mode = 'manual';
              }
              return {
                ...chart,
                scales: {
                  ...chart.scales,
                  [axis]: nextAxis,
                },
              };
            }),
          }),
        })),

      updateSecondaryYAxis: (chartId, patch) =>
        set((state) => ({
          project: touchProject({
            ...state.project,
            charts: state.project.charts.map((chart) => {
              if (chart.id !== chartId) return chart;
              const secondYId = chart.mapping.yColumnIds[1];
              const secondYCol = state.project.dataset.columns.find((c) => c.id === secondYId);
              const currentY2 = chart.scales.y2 ?? {
                enabled: false,
                label: secondYCol?.name ?? 'Sumbu Y2',
              };
              const nextY2: SecondaryYAxisConfig = {
                ...currentY2,
                ...patch,
              };
              if (nextY2.enabled && !nextY2.label.trim() && secondYCol?.name) {
                nextY2.label = secondYCol.name;
              }
              return {
                ...chart,
                scales: {
                  ...chart.scales,
                  y2: nextY2,
                },
              };
            }),
          }),
        })),

      resetAxisScale: (chartId, axis) =>
        set((state) => ({
          project: touchProject({
            ...state.project,
            charts: state.project.charts.map((chart) => {
              if (chart.id !== chartId) return chart;
              const defaultMode = axis === 'y' ? getDefaultYScaleMode(chart.type) : 'auto-fit';
              return {
                ...chart,
                scales: {
                  ...chart.scales,
                  [axis]: {
                    ...chart.scales[axis],
                    mode: defaultMode,
                    min: null,
                    max: null,
                    step: null,
                    isLog: false,
                  },
                },
              };
            }),
          }),
        })),

      updateChartAnalysis: (chartId, patch) =>
        set((state) => ({
          project: touchProject({
            ...state.project,
            charts: state.project.charts.map((chart) =>
              chart.id === chartId
                ? {
                    ...chart,
                    analysis: {
                      ...chart.analysis,
                      ...patch,
                      regression: patch.regression
                        ? { ...chart.analysis.regression, ...patch.regression }
                        : chart.analysis.regression,
                      summaryBox: patch.summaryBox
                        ? { ...chart.analysis.summaryBox, ...patch.summaryBox }
                        : chart.analysis.summaryBox,
                    },
                  }
                : chart,
            ),
          }),
        })),

      addReferenceLine: (chartId, line) =>
        set((state) => ({
          project: touchProject({
            ...state.project,
            charts: state.project.charts.map((chart) =>
              chart.id === chartId
                ? {
                    ...chart,
                    analysis: {
                      ...chart.analysis,
                      referenceLines: [
                        ...chart.analysis.referenceLines,
                        { ...line, id: createId('ref') },
                      ],
                    },
                  }
                : chart,
            ),
          }),
        })),

      removeReferenceLine: (chartId, refLineId) =>
        set((state) => ({
          project: touchProject({
            ...state.project,
            charts: state.project.charts.map((chart) =>
              chart.id === chartId
                ? {
                    ...chart,
                    analysis: {
                      ...chart.analysis,
                      referenceLines: chart.analysis.referenceLines.filter(
                        (item) => item.id !== refLineId,
                      ),
                    },
                  }
                : chart,
            ),
          }),
        })),

      applyStylePreset: (chartId, presetId) =>
        set((state) => {
          const preset = STYLE_PRESETS[presetId];
          return {
            project: touchProject({
              ...state.project,
              charts: state.project.charts.map((chart) =>
                chart.id === chartId
                  ? {
                      ...chart,
                      style: {
                        ...preset.chartStyle,
                        dataLabels: { ...preset.chartStyle.dataLabels },
                      },
                    }
                  : chart,
              ),
            }),
          };
        }),

      updateChartStyle: (chartId, patch) =>
        set((state) => ({
          project: touchProject({
            ...state.project,
            charts: state.project.charts.map((chart) => {
              if (chart.id !== chartId) return chart;
              const shouldClearCustomColors =
                'palette' in patch && !('seriesColors' in patch);
              return {
                ...chart,
                style: {
                  ...chart.style,
                  ...patch,
                  ...(shouldClearCustomColors ? { seriesColors: undefined } : {}),
                  dataLabels: patch.dataLabels
                    ? { ...chart.style.dataLabels, ...patch.dataLabels }
                    : chart.style.dataLabels,
                },
              };
            }),
          }),
        })),

      setSeriesColor: (chartId, seriesKey, hex) =>
        set((state) => ({
          project: touchProject({
            ...state.project,
            charts: state.project.charts.map((chart) =>
              chart.id === chartId
                ? {
                    ...chart,
                    style: {
                      ...chart.style,
                      seriesColors: {
                        ...(chart.style.seriesColors ?? {}),
                        [seriesKey]: hex,
                      },
                    },
                  }
                : chart,
            ),
          }),
        })),

      clearSeriesColors: (chartId) =>
        set((state) => ({
          project: touchProject({
            ...state.project,
            charts: state.project.charts.map((chart) =>
              chart.id === chartId
                ? {
                    ...chart,
                    style: {
                      ...chart.style,
                      seriesColors: undefined,
                    },
                  }
                : chart,
            ),
          }),
        })),

      setChartSortOrder: (chartId, sortOrder) =>
        set((state) => ({
          project: touchProject({
            ...state.project,
            charts: state.project.charts.map((chart) =>
              chart.id === chartId ? { ...chart, sortOrder } : chart,
            ),
          }),
        })),

      applyThemeTemplate: (template) =>
        set((state) => ({
          project: touchProject({
            ...state.project,
            canvas: {
              ...state.project.canvas,
              background: { ...template.canvas.background },
              padding: { ...template.canvas.padding },
            },
            charts: state.project.charts.map((chart) => ({
              ...chart,
              style: {
                ...template.chartStyle,
                dataLabels: { ...template.chartStyle.dataLabels },
              },
            })),
          }),
        })),

      addAnnotation: (annotation) =>
        set((state) => ({
          project: touchProject({
            ...state.project,
            annotations: [...state.project.annotations, annotation],
          }),
        })),

      updateAnnotation: (id, patch) =>
        set((state) => ({
          project: touchProject({
            ...state.project,
            annotations: state.project.annotations.map((ann) =>
              ann.id === id ? ({ ...ann, ...patch } as Annotation) : ann,
            ),
          }),
        })),

      removeAnnotation: (id) =>
        set((state) => ({
          project: touchProject({
            ...state.project,
            annotations: state.project.annotations.filter((ann) => ann.id !== id),
          }),
        })),

      clearAnnotations: () =>
        set((state) => ({
          project: touchProject({
            ...state.project,
            annotations: [],
          }),
        })),

      loadProject: (project) =>
        set({
          project,
          hasStarted: project.dataset.rows.length > 0 || project.dataset.columns.length > 0,
        }),

      createNewProject: () =>
        set({
          project: createEmptyProject(),
          hasStarted: false,
        }),

      resetProject: () =>
        set({
          project: createEmptyProject(),
          hasStarted: false,
        }),
    }),
    {
      limit: 50,
      partialize: (state): TrackedProjectSlice => ({
        project: state.project,
        hasStarted: state.hasStarted,
      }),
    },
  ),
);

export function useTemporalProjectStore<T>(
  selector: (state: TemporalState<TrackedProjectSlice>) => T,
): T {
  return useStore(useProjectStore.temporal, selector);
}

/** Helpers for pausing/resuming temporal tracking during continuous drags (e.g., sliders) */
export function pauseProjectHistory(): void {
  useProjectStore.temporal.getState().pause();
}

export function resumeProjectHistory(): void {
  useProjectStore.temporal.getState().resume();
}
