import Papa from 'papaparse';
import type { Dataset, ProjectSchema, ThemeTemplate } from '@/types/project';
import { slugifyFilename, triggerBlobDownload } from '@/export/fontEmbedder';

export function validateProjectSchema(raw: unknown): ProjectSchema {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Berkas proyek tidak valid (bukan objek JSON).');
  }
  const candidate = raw as Partial<ProjectSchema>;
  if (
    !candidate.meta ||
    !candidate.canvas ||
    !candidate.dataset ||
    !Array.isArray(candidate.charts) ||
    candidate.charts.length === 0
  ) {
    throw new Error(
      'Struktur berkas proyek tidak lengkap (memerlukan meta, canvas, dataset, dan charts).',
    );
  }

  return {
    schemaVersion: '1.0.0',
    meta: candidate.meta,
    canvas: candidate.canvas,
    dataset: candidate.dataset,
    charts: candidate.charts,
    annotations: Array.isArray(candidate.annotations) ? candidate.annotations : [],
  };
}

export function parseProjectFileText(jsonText: string): ProjectSchema {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('Gagal membaca JSON proyek. Pastikan berkas .imd / .json tidak rusak.');
  }
  return validateProjectSchema(parsed);
}

export function exportProjectFile(project: ProjectSchema): string {
  const json = JSON.stringify(project, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const filename = `${slugifyFilename(project.meta.name)}.imd`;
  triggerBlobDownload(blob, filename);
  return filename;
}

/**
 * Extracts a portable Theme Template containing ONLY styling settings
 * (`canvas.background`, `canvas.padding`, and `chartStyle`) — never dataset, meta, or annotations.
 */
export function extractThemeTemplate(
  project: ProjectSchema,
  templateName?: string,
): ThemeTemplate {
  const primaryChart = project.charts[0];
  return {
    schemaVersion: '1.0.0',
    name: templateName?.trim() || `${project.meta.name} Theme`,
    canvas: {
      background: { ...project.canvas.background },
      padding: { ...project.canvas.padding },
    },
    chartStyle: {
      ...primaryChart.style,
      dataLabels: { ...primaryChart.style.dataLabels },
    },
  };
}

export function exportThemeTemplateFile(project: ProjectSchema): string {
  const template = extractThemeTemplate(project);
  const json = JSON.stringify(template, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const filename = `${slugifyFilename(project.meta.name)}-theme.json`;
  triggerBlobDownload(blob, filename);
  return filename;
}

export function buildDatasetCsv(dataset: Dataset): string {
  const fields = dataset.columns.map((col) => col.name);
  const data = dataset.rows.map((row) =>
    dataset.columns.map((col) => {
      const val = row[col.id];
      return val === null || val === undefined ? '' : val;
    }),
  );
  return Papa.unparse({ fields, data });
}

export function exportDatasetToCsv(dataset: Dataset, projectName: string): string {
  const csv = buildDatasetCsv(dataset);
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
  const filename = `${slugifyFilename(projectName)}.csv`;
  triggerBlobDownload(blob, filename);
  return filename;
}

export function parseThemeTemplateText(jsonText: string): ThemeTemplate {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('Berkas tema bukan JSON yang valid.');
  }
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Format template tema tidak valid.');
  }
  const candidate = parsed as Partial<ThemeTemplate>;
  if (!candidate.canvas?.background || !candidate.chartStyle) {
    throw new Error(
      'Template tema tidak lengkap (memerlukan canvas.background dan chartStyle).',
    );
  }

  return {
    schemaVersion: '1.0.0',
    name: candidate.name || 'Tema Impor',
    canvas: {
      background: { ...candidate.canvas.background },
      padding: candidate.canvas.padding
        ? { ...candidate.canvas.padding }
        : { top: 48, right: 48, bottom: 48, left: 48 },
    },
    chartStyle: {
      ...candidate.chartStyle,
      dataLabels: { ...candidate.chartStyle.dataLabels },
    },
  };
}
