import Papa from 'papaparse';
import { isValid, parse } from 'date-fns';
import type {
  CellValue,
  ColumnDataType,
  Dataset,
  DatasetColumn,
  DatasetOptions,
  DatasetRow,
  DecimalSeparatorOption,
} from '@/types/project';

export interface ParsedDateResult {
  timestamp: number;
  format: string;
  isTimeOnly: boolean;
}

export interface DirtyUnitSummary {
  count: number;
  samples: string[];
  columnIds: string[];
}

const REFERENCE_DATE = new Date(2000, 0, 1, 0, 0, 0, 0);

const INDONESIAN_MONTH_MAP: Record<string, string> = {
  januari: 'January',
  februari: 'February',
  maret: 'March',
  april: 'April',
  mei: 'May',
  juni: 'June',
  juli: 'July',
  agustus: 'August',
  agu: 'Aug',
  agt: 'Aug',
  september: 'September',
  oktober: 'October',
  okt: 'Oct',
  november: 'November',
  desember: 'December',
  des: 'Dec',
};

const DATE_FORMATS: { format: string; isTimeOnly: boolean; pattern: RegExp }[] = [
  { format: 'yyyy-MM-dd HH:mm:ss', isTimeOnly: false, pattern: /^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2}$/ },
  { format: 'yyyy-MM-dd HH:mm', isTimeOnly: false, pattern: /^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}$/ },
  { format: 'yyyy-MM-dd', isTimeOnly: false, pattern: /^\d{4}-\d{2}-\d{2}$/ },
  { format: 'yyyy/MM/dd', isTimeOnly: false, pattern: /^\d{4}\/\d{2}\/\d{2}$/ },
  { format: 'dd/MM/yyyy', isTimeOnly: false, pattern: /^\d{1,2}\/\d{1,2}\/\d{4}$/ },
  { format: 'dd-MM-yyyy', isTimeOnly: false, pattern: /^\d{1,2}-\d{1,2}-\d{4}$/ },
  { format: 'MM/dd/yyyy', isTimeOnly: false, pattern: /^\d{1,2}\/\d{1,2}\/\d{4}$/ },
  { format: 'dd MMM yyyy', isTimeOnly: false, pattern: /^\d{1,2}\s+[A-Za-z]{3}\s+\d{4}$/ },
  { format: 'd MMMM yyyy', isTimeOnly: false, pattern: /^\d{1,2}\s+[A-Za-z]{4,}\s+\d{4}$/ },
  { format: 'MMM yyyy', isTimeOnly: false, pattern: /^[A-Za-z]{3}\s+\d{4}$/ },
  { format: 'MMMM yyyy', isTimeOnly: false, pattern: /^[A-Za-z]{4,}\s+\d{4}$/ },
  { format: 'yyyy-MM', isTimeOnly: false, pattern: /^\d{4}-\d{2}$/ },
  { format: 'HH:mm:ss', isTimeOnly: true, pattern: /^\d{1,2}:\d{2}:\d{2}$/ },
  { format: 'HH:mm', isTimeOnly: true, pattern: /^\d{1,2}:\d{2}$/ },
];

function normalizeIndonesianMonths(input: string): string {
  return input.replace(/[A-Za-z]+/g, (word) => {
    const mapped = INDONESIAN_MONTH_MAP[word.toLowerCase()];
    return mapped ?? word;
  });
}

/**
 * Parses common chronological date & time formats (ISO, dd/MM/yyyy, MMM yyyy, HH:mm, Indonesian months).
 * Returns null for plain numbers or arbitrary text labels.
 */
export function parseDateValue(raw: CellValue): ParsedDateResult | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || /^-?\d+([.,]\d+)?$/.test(trimmed)) {
    return null;
  }

  // ISO-8601 full timestamp fast path
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(trimmed)) {
    const isoTime = Date.parse(trimmed);
    if (!Number.isNaN(isoTime)) {
      return { timestamp: isoTime, format: 'iso', isTimeOnly: false };
    }
  }

  const normalized = normalizeIndonesianMonths(trimmed);
  for (const candidate of DATE_FORMATS) {
    if (!candidate.pattern.test(normalized)) continue;
    const parsed = parse(normalized, candidate.format, REFERENCE_DATE);
    if (isValid(parsed)) {
      return {
        timestamp: parsed.getTime(),
        format: candidate.format,
        isTimeOnly: candidate.isTimeOnly,
      };
    }
  }

  return null;
}

/**
 * Detects whether a set of raw strings predominantly uses comma or dot as decimal separator.
 */
export function detectDecimalSeparator(
  samples: string[],
  preference: DecimalSeparatorOption = 'auto',
): 'dot' | 'comma' {
  if (preference === 'dot' || preference === 'comma') {
    return preference;
  }

  let commaVotes = 0;
  let dotVotes = 0;

  for (const raw of samples) {
    const trimmed = raw.trim();
    if (!trimmed) continue;

    // Both dot and comma present: whichever appears last is the decimal separator
    const lastDot = trimmed.lastIndexOf('.');
    const lastComma = trimmed.lastIndexOf(',');
    if (lastDot !== -1 && lastComma !== -1) {
      if (lastComma > lastDot) commaVotes += 2;
      else dotVotes += 2;
      continue;
    }

    // Single comma with non-3 digits after it (e.g. 12,5 or 12,50) strongly indicates comma decimal
    if (/^-?\d+,\d{1,2}$/.test(trimmed) || /^-?\d+,\d{4,}$/.test(trimmed)) {
      commaVotes += 1;
      continue;
    }

    // Single dot with non-3 digits after it (e.g. 12.5 or 12.50) strongly indicates dot decimal
    if (/^-?\d+\.\d{1,2}$/.test(trimmed) || /^-?\d+\.\d{4,}$/.test(trimmed)) {
      dotVotes += 1;
      continue;
    }

    // Multiple dots (e.g. 1.000.000) -> dot is thousands separator, so decimal is comma
    if (/^-?\d{1,3}(\.\d{3}){2,}$/.test(trimmed)) {
      commaVotes += 2;
      continue;
    }

    // Multiple commas (e.g. 1,000,000) -> comma is thousands separator, so decimal is dot
    if (/^-?\d{1,3}(,\d{3}){2,}$/.test(trimmed)) {
      dotVotes += 2;
    }
  }

  return commaVotes > dotVotes ? 'comma' : 'dot';
}

/**
 * Parses a clean numeric string (no embedded units/currency) according to the active decimal separator.
 */
export function parseCleanNumber(
  raw: string,
  decimalMode: 'dot' | 'comma',
): number | null {
  const trimmed = raw.trim().replace(/\s+/g, '');
  if (!trimmed) return null;

  // Reject anything containing letters or currency/unit symbols (handled by stripUnits instead)
  if (!/^[+-]?[\d.,]+(?:[eE][+-]?\d+)?$/.test(trimmed)) {
    return null;
  }

  const hasDot = trimmed.includes('.');
  const hasComma = trimmed.includes(',');

  let normalized = trimmed;
  if (hasDot && hasComma) {
    if (trimmed.lastIndexOf(',') > trimmed.lastIndexOf('.')) {
      normalized = trimmed.replace(/\./g, '').replace(',', '.');
    } else {
      normalized = trimmed.replace(/,/g, '');
    }
  } else if (hasComma) {
    if (decimalMode === 'comma') {
      // Single comma as decimal; multiple commas would be invalid unless thousands
      if (/^[+-]?\d{1,3}(,\d{3}){2,}$/.test(trimmed)) {
        normalized = trimmed.replace(/,/g, '');
      } else {
        normalized = trimmed.replace(',', '.');
      }
    } else {
      // Dot mode: comma as thousands separator (1,250) or fallback single comma decimal (12,5)
      if (/^[+-]?\d{1,3}(,\d{3})+$/.test(trimmed)) {
        normalized = trimmed.replace(/,/g, '');
      } else if (/^[+-]?\d+,\d{1,2}$/.test(trimmed)) {
        normalized = trimmed.replace(',', '.');
      } else {
        return null;
      }
    }
  } else if (hasDot) {
    if (decimalMode === 'comma' && /^[+-]?\d{1,3}(\.\d{3})+$/.test(trimmed)) {
      normalized = trimmed.replace(/\./g, '');
    } else if (/^[+-]?\d{1,3}(\.\d{3}){2,}$/.test(trimmed)) {
      normalized = trimmed.replace(/\./g, '');
    }
  }

  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

const CURRENCY_PREFIX_PATTERN = /^(?:Rp\.?|IDR|USD|EUR|GBP|\$|€|£|¥)\s*([+-]?[\d.,]+)\s*$/i;
const TRAILING_UNIT_PATTERN =
  /^([+-]?[\d.,]+)\s*(%|°C|°F|°|ppm|ppb|mg\/L|mg\/kg|mg|ug|µg|kg|g|ml|mL|L|mm|cm|km|m|ms|min|hr|h|s|Hz|kHz|MHz|kW|W|mV|V|mA|A|kPa|Pa|bar|mol|mM|µM|uM|K|px|pt|jt|juta|rb|ribu|USD|IDR|EUR|\/[A-Za-z0-9²³]+)$/i;

/**
 * Extracts a numeric value from a unit-bearing string such as `25 mg`, `80%`, `Rp 10.000`, `$45.20`.
 * Safely ignores date strings (`01/11/2026`) and category codes (`Q1`, `Batch 2`).
 */
export function parseNumericWithUnit(
  raw: CellValue,
  decimalMode: 'dot' | 'comma',
): number | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || parseDateValue(trimmed) !== null) return null;

  // Already a clean plain number -> not considered a "dirty unit string"
  if (parseCleanNumber(trimmed, decimalMode) !== null) {
    return null;
  }

  const currencyMatch = trimmed.match(CURRENCY_PREFIX_PATTERN);
  if (currencyMatch) {
    const rawNum = currencyMatch[1];
    // For Rp / IDR, dots are almost always thousands separators (e.g. Rp 10.000)
    const isIdr = /^(?:Rp|IDR)/i.test(trimmed);
    const effectiveMode = isIdr ? 'comma' : decimalMode;
    return parseCleanNumber(rawNum, effectiveMode);
  }

  const unitMatch = trimmed.match(TRAILING_UNIT_PATTERN);
  if (unitMatch) {
    return parseCleanNumber(unitMatch[1], decimalMode);
  }

  return null;
}

export function countDirtyUnitCells(dataset: Dataset): DirtyUnitSummary {
  const rawStrings: string[] = [];
  for (const row of dataset.rows) {
    for (const col of dataset.columns) {
      const val = row[col.id];
      if (typeof val === 'string' && val.trim() !== '') {
        rawStrings.push(val);
      }
    }
  }

  const decimalMode = detectDecimalSeparator(rawStrings, dataset.options.decimalSeparator);
  let count = 0;
  const samples: string[] = [];
  const columnIdSet = new Set<string>();

  for (const row of dataset.rows) {
    for (const col of dataset.columns) {
      const val = row[col.id];
      if (typeof val === 'string' && parseNumericWithUnit(val, decimalMode) !== null) {
        count += 1;
        columnIdSet.add(col.id);
        if (samples.length < 3 && !samples.includes(val.trim())) {
          samples.push(val.trim());
        }
      }
    }
  }

  return {
    count,
    samples,
    columnIds: Array.from(columnIdSet),
  };
}

/**
 * 1-click unit stripper: converts mixed strings like `25 mg`, `80%`, `Rp 10.000`
 * into clean numeric values and refreshes column types.
 */
export function stripUnitsInDataset(dataset: Dataset): {
  dataset: Dataset;
  cleanedCount: number;
} {
  const allStrings: string[] = [];
  for (const row of dataset.rows) {
    for (const col of dataset.columns) {
      const v = row[col.id];
      if (typeof v === 'string' && v.trim() !== '') allStrings.push(v);
    }
  }

  const decimalMode = detectDecimalSeparator(allStrings, dataset.options.decimalSeparator);
  let cleanedCount = 0;

  const nextRows: DatasetRow[] = dataset.rows.map((row) => {
    const nextRow: DatasetRow = { ...row };
    for (const col of dataset.columns) {
      const val = row[col.id];
      const extracted = parseNumericWithUnit(val, decimalMode);
      if (extracted !== null) {
        nextRow[col.id] = extracted;
        cleanedCount += 1;
      }
    }
    return nextRow;
  });

  const nextColumns: DatasetColumn[] = dataset.columns.map((col) => {
    const colValues = nextRows.map((r) => r[col.id]);
    return {
      ...col,
      type: inferColumnType(colValues, decimalMode),
    };
  });

  return {
    cleanedCount,
    dataset: {
      ...dataset,
      columns: nextColumns,
      rows: nextRows,
    },
  };
}

export function inferColumnType(
  values: CellValue[],
  decimalMode: 'dot' | 'comma',
): ColumnDataType {
  const nonEmpty = values.filter(
    (v): v is string | number => v !== null && v !== undefined && String(v).trim() !== '',
  );
  if (nonEmpty.length === 0) {
    return 'string';
  }

  let dateCount = 0;
  let numberCount = 0;

  for (const val of nonEmpty) {
    if (typeof val === 'number' && Number.isFinite(val)) {
      numberCount += 1;
      continue;
    }
    if (typeof val === 'string') {
      if (parseDateValue(val) !== null) {
        dateCount += 1;
      } else if (parseCleanNumber(val, decimalMode) !== null) {
        numberCount += 1;
      }
    }
  }

  if (dateCount / nonEmpty.length >= 0.8) {
    return 'date';
  }
  if (numberCount / nonEmpty.length >= 0.8) {
    return 'number';
  }
  return 'string';
}

/**
 * Builds a clean Dataset from a 2D array of raw cell strings (used by PapaParse CSV/Paste and lazy Excel upload).
 * Automatically drops empty separator rows, detects decimal format, and identifies time-series columns.
 */
export function buildDatasetFromMatrix(
  rawMatrix: unknown[][],
  options: Partial<DatasetOptions> = {},
): Dataset | null {
  const mergedOptions: DatasetOptions = {
    decimalSeparator: options.decimalSeparator ?? 'auto',
    missingValuePolicy: options.missingValuePolicy ?? 'break',
    replicateMode: options.replicateMode ?? false,
    errorMetric: options.errorMetric ?? 'sd',
  };

  // Normalize cells and automatically ignore completely empty separator rows
  const nonEmptyRows = rawMatrix
    .map((row) =>
      row.map((cell) => {
        if (cell === null || cell === undefined) return '';
        if (cell instanceof Date && isValid(cell)) {
          return cell.toISOString().slice(0, 10);
        }
        return String(cell).trim();
      }),
    )
    .filter((row) => row.some((cell) => cell.length > 0));

  if (nonEmptyRows.length === 0) {
    return null;
  }

  const colCount = Math.max(...nonEmptyRows.map((r) => r.length));
  if (colCount === 0) {
    return null;
  }

  const allRawValues = nonEmptyRows.flat().filter(Boolean);
  const decimalMode = detectDecimalSeparator(allRawValues, mergedOptions.decimalSeparator);

  const firstRow = nonEmptyRows[0] ?? [];
  const hasHeader =
    nonEmptyRows.length > 1 &&
    firstRow.some(
      (cell) =>
        cell.length > 0 &&
        parseCleanNumber(cell, decimalMode) === null &&
        parseDateValue(cell) === null &&
        parseNumericWithUnit(cell, decimalMode) === null,
    );

  const headerNames = hasHeader
    ? Array.from({ length: colCount }, (_, i) => firstRow[i] || (i === 0 ? 'X' : `Y${i}`))
    : Array.from({ length: colCount }, (_, i) => (i === 0 ? 'X' : `Y${i}`));

  const dataRowsRaw = hasHeader ? nonEmptyRows.slice(1) : nonEmptyRows;

  // Convert cells cleanly (preserving dirty unit strings for 1-click stripper visibility)
  const colIds = headerNames.map((_, idx) => (idx === 0 ? 'col_x' : `col_y${idx}`));

  const parsedRows: DatasetRow[] = dataRowsRaw.map((rawRow) => {
    const row: DatasetRow = {};
    colIds.forEach((colId, idx) => {
      const cell = (rawRow[idx] ?? '').trim();
      if (cell === '') {
        row[colId] = null;
        return;
      }
      if (parseDateValue(cell) !== null) {
        row[colId] = cell;
        return;
      }
      const num = parseCleanNumber(cell, decimalMode);
      row[colId] = num !== null ? num : cell;
    });
    return row;
  });

  const columns: DatasetColumn[] = headerNames.map((name, idx) => {
    const colId = colIds[idx];
    const colValues = parsedRows.map((r) => r[colId]);
    const inferredType = inferColumnType(colValues, decimalMode);
    const isErrorHeader = /^(?:sd|sem|err|error|galat)\b/i.test(name.trim());
    const prevYCol = idx > 0 ? colIds[idx - 1] : undefined;

    return {
      id: colId,
      name,
      type: inferredType,
      role: idx === 0 ? 'x' : isErrorHeader ? 'error' : 'y',
      ...(idx > 0 && isErrorHeader && prevYCol ? { linkedTo: prevYCol } : {}),
    };
  });

  return {
    columns,
    rows: parsedRows,
    options: mergedOptions,
  };
}

/**
 * Smart Paste / CSV parser backed by PapaParse.
 * Handles Excel TSV, comma CSV, semicolon CSV, quoted numbers, and empty separator rows.
 */
export function parseTabularString(
  rawText: string,
  options: Partial<DatasetOptions> = {},
): Dataset | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  const firstLine = trimmed.split(/\r?\n/)[0] ?? '';
  let delimiter: string | undefined;
  if (firstLine.includes('\t')) {
    delimiter = '\t';
  } else if (firstLine.includes(';') && !firstLine.includes(',')) {
    delimiter = ';';
  }

  const result = Papa.parse<string[]>(trimmed, {
    delimiter,
    skipEmptyLines: 'greedy',
  });

  if (!result.data || result.data.length === 0) {
    return null;
  }

  return buildDatasetFromMatrix(result.data, options);
}

/**
 * Re-parses string cells in an existing dataset when the user switches the regional
 * decimal separator mode (`auto` / `dot` / `comma`).
 */
export function reparseDatasetDecimals(
  dataset: Dataset,
  decimalSeparator: DecimalSeparatorOption,
): Dataset {
  const nextOptions: DatasetOptions = { ...dataset.options, decimalSeparator };
  const rawStrings: string[] = [];
  for (const row of dataset.rows) {
    for (const col of dataset.columns) {
      const val = row[col.id];
      if (typeof val === 'string' && val.trim() !== '') {
        rawStrings.push(val);
      }
    }
  }
  const resolvedMode = detectDecimalSeparator(rawStrings, decimalSeparator);

  const nextRows = dataset.rows.map((row) => {
    const updated: DatasetRow = { ...row };
    for (const col of dataset.columns) {
      const val = row[col.id];
      if (typeof val === 'string' && val.trim() !== '' && parseDateValue(val) === null) {
        const num = parseCleanNumber(val, resolvedMode);
        if (num !== null) {
          updated[col.id] = num;
        }
      }
    }
    return updated;
  });

  const nextColumns = dataset.columns.map((col) => ({
    ...col,
    type: inferColumnType(
      nextRows.map((r) => r[col.id]),
      resolvedMode,
    ),
  }));

  return {
    columns: nextColumns,
    rows: nextRows,
    options: nextOptions,
  };
}

/**
 * 1-Click Transpose: swaps rows and columns for horizontal tables.
 * Preserves the top-left header name and automatically re-infers column types and roles.
 */
export function transposeDataset(dataset: Dataset): Dataset {
  if (dataset.columns.length === 0 || dataset.rows.length === 0) {
    return dataset;
  }

  const [firstCol, ...otherCols] = dataset.columns;
  const matrix: unknown[][] = [];

  // Header row of transposed table: [firstCol.name, ...row[0..n][firstCol.id]]
  const newHeaders: string[] = [
    firstCol.name || 'Kategori',
    ...dataset.rows.map((row, idx) => {
      const raw = row[firstCol.id];
      return raw !== null && raw !== undefined && String(raw).trim() !== ''
        ? String(raw)
        : `Seri ${idx + 1}`;
    }),
  ];
  matrix.push(newHeaders);

  // Each remaining original column becomes a row in the transposed dataset
  for (const col of otherCols) {
    const newRow: unknown[] = [col.name, ...dataset.rows.map((r) => r[col.id] ?? '')];
    matrix.push(newRow);
  }

  // If the original table had only 1 column, turn its rows into 1 horizontal row
  if (otherCols.length === 0) {
    matrix.push(['Nilai', ...dataset.rows.map((r) => r[firstCol.id] ?? '')]);
  }

  const transposed = buildDatasetFromMatrix(matrix, dataset.options);
  return transposed ?? dataset;
}
