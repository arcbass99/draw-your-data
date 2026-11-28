import type { Dataset, DatasetOptions } from '@/types/project';
import { buildDatasetFromMatrix, parseTabularString } from '@/engine/stats/sanitizer';

export interface ImportedFileResult {
  dataset: Dataset;
  projectName: string;
  sourceKind: 'csv' | 'spreadsheet';
  sheetName?: string;
}

const SPREADSHEET_EXTENSIONS = new Set(['xlsx', 'xls', 'ods']);
const TEXT_TABULAR_EXTENSIONS = new Set(['csv', 'tsv', 'txt']);

function getFileExtension(filename: string): string {
  const idx = filename.lastIndexOf('.');
  return idx >= 0 ? filename.slice(idx + 1).toLowerCase() : '';
}

function stripFileExtension(filename: string): string {
  const idx = filename.lastIndexOf('.');
  return idx > 0 ? filename.slice(0, idx) : filename;
}

/**
 * 100% client-side file importer.
 * - `.csv` / `.tsv` / `.txt` -> parsed via PapaParse (`parseTabularString`).
 * - `.xlsx` / `.xls` / `.ods` -> dynamically lazy-loads `tabularjs` on demand so the initial bundle stays minimal.
 */
export async function importDataFile(
  file: File,
  options: Partial<DatasetOptions> = {},
): Promise<ImportedFileResult> {
  const ext = getFileExtension(file.name);
  const projectName = stripFileExtension(file.name) || 'Dataset Impor';

  if (TEXT_TABULAR_EXTENSIONS.has(ext)) {
    const text = await file.text();
    const dataset = parseTabularString(text, options);
    if (!dataset || dataset.rows.length === 0) {
      throw new Error('File CSV/TSV kosong atau tidak memiliki baris data yang valid.');
    }
    return {
      dataset,
      projectName,
      sourceKind: 'csv',
    };
  }

  if (SPREADSHEET_EXTENSIONS.has(ext)) {
    // STRICT GUARDRAIL: Lazy-load `tabularjs` ONLY when user uploads a spreadsheet file
    const tabularModule = await import('tabularjs');
    const parseSpreadsheet = tabularModule.default;
    const result = await parseSpreadsheet(file);

    const sheet = result.worksheets?.find(
      (ws) => Array.isArray(ws.data) && ws.data.some((row) => Array.isArray(row) && row.some((cell) => cell !== '' && cell !== null && cell !== undefined)),
    );

    if (!sheet || !sheet.data || sheet.data.length === 0) {
      throw new Error('Workbook tidak memiliki lembar kerja berisi data.');
    }

    const dataset = buildDatasetFromMatrix(sheet.data, options);
    if (!dataset || dataset.rows.length === 0) {
      throw new Error('Lembar kerja tidak memiliki baris data yang valid.');
    }

    return {
      dataset,
      projectName,
      sourceKind: 'spreadsheet',
      sheetName: sheet.worksheetName,
    };
  }

  throw new Error(
    `Format file ".${ext || 'tidak dikenal'}" belum didukung. Gunakan .csv, .tsv, .xlsx, .xls, atau .ods.`,
  );
}
