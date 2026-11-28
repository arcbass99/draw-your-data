import { describe, expect, it, vi } from 'vitest';
import {
  countDirtyUnitCells,
  detectDecimalSeparator,
  parseDateValue,
  parseTabularString,
  reparseDatasetDecimals,
  stripUnitsInDataset,
  transposeDataset,
} from '@/engine/stats/sanitizer';
import { SVG_POINT_SOFT_LIMIT, validateChartDataset } from '@/engine/stats/validation';
import { importDataFile } from '@/engine/stats/fileImport';
import { createDefaultChart } from '@/store/useProjectStore';

vi.mock('tabularjs', () => ({
  default: vi.fn(async () => ({
    worksheets: [
      {
        worksheetName: 'Sheet1',
        columns: [],
        data: [
          ['Tanggal', 'Hasil'],
          ['01/11/2026', '12,5'],
          ['', ''],
          ['05/11/2026', '18,0'],
        ],
      },
    ],
  })),
}));

describe('Smart Data Sanitizer, Time-Series, Transpose & Validation', () => {
  it('auto-detects regional comma vs dot decimal separators and drops empty separator rows', () => {
    expect(detectDecimalSeparator(['12,5', '18,75', '1.250,50'])).toBe('comma');
    expect(detectDecimalSeparator(['12.5', '18.75', '1,250.50'])).toBe('dot');

    const raw = `Hari;Tinggi;Berat
1;12,5;1.250,5
; ;
2;15,25;1.400,0`;
    const dataset = parseTabularString(raw);
    expect(dataset).not.toBeNull();
    expect(dataset?.rows).toHaveLength(2);
    expect(dataset?.rows[0]).toEqual({ col_x: 1, col_y1: 12.5, col_y2: 1250.5 });
    expect(dataset?.rows[1]).toEqual({ col_x: 2, col_y1: 15.25, col_y2: 1400 });
  });

  it('detects and strips unit/currency strings in 1 click without mangling categories or dates', () => {
    const raw = `Kode;Tanggal;Dosis;Persen;Harga
Q1;01/11/2026;25 mg;80%;Rp 10.000
Q2;05/11/2026;32,5 mg;95%;Rp 12.500`;
    const dataset = parseTabularString(raw)!;

    const dirty = countDirtyUnitCells(dataset);
    expect(dirty.count).toBe(6);

    const { dataset: cleaned, cleanedCount } = stripUnitsInDataset(dataset);
    expect(cleanedCount).toBe(6);
    expect(cleaned.rows[0]).toEqual({
      col_x: 'Q1',
      col_y1: '01/11/2026',
      col_y2: 25,
      col_y3: 80,
      col_y4: 10000,
    });
    expect(cleaned.rows[1]).toEqual({
      col_x: 'Q2',
      col_y1: '05/11/2026',
      col_y2: 32.5,
      col_y3: 95,
      col_y4: 12500,
    });
    expect(cleaned.columns[0].type).toBe('string');
    expect(cleaned.columns[1].type).toBe('date');
    expect(cleaned.columns[2].type).toBe('number');
  });

  it('detects Time-Series date & time formats including Indonesian months', () => {
    const d1 = parseDateValue('01/11/2026');
    const d2 = parseDateValue('10/11/2026');
    expect(d1).not.toBeNull();
    expect(d2).not.toBeNull();
    expect(d2!.timestamp).toBeGreaterThan(d1!.timestamp);

    expect(parseDateValue('Jan 2026')).not.toBeNull();
    expect(parseDateValue('Des 2026')).not.toBeNull();
    expect(parseDateValue('08:30')?.isTimeOnly).toBe(true);
    expect(parseDateValue('2026')).toBeNull();

    const tsDataset = parseTabularString('Waktu,Suhu\n08:00,22.1\n09:30,24.0\n12:00,26.5');
    expect(tsDataset?.columns[0].type).toBe('date');
  });

  it('transposes horizontal tables into vertical columns cleanly', () => {
    const horizontal = parseTabularString('Metrik,Q1,Q2,Q3\nPendapatan,40,55,70\nBiaya,25,30,35')!;
    const transposed = transposeDataset(horizontal);

    expect(transposed.columns.map((c) => c.name)).toEqual(['Metrik', 'Pendapatan', 'Biaya']);
    expect(transposed.rows).toEqual([
      { col_x: 'Q1', col_y1: 40, col_y2: 25 },
      { col_x: 'Q2', col_y1: 55, col_y2: 30 },
      { col_x: 'Q3', col_y1: 70, col_y2: 35 },
    ]);
  });

  it('re-parses decimal strings when decimalSeparator preference changes', () => {
    const dataset = parseTabularString('X\tY\nA\t12,500', { decimalSeparator: 'dot' })!;
    // Under dot mode, 12,500 is treated as 12500
    expect(dataset.rows[0].col_y1).toBe(12500);

    const rawDataset = {
      ...dataset,
      rows: [{ col_x: 'A', col_y1: '12,500' }],
    };
    const commaReparsed = reparseDatasetDecimals(rawDataset, 'comma');
    expect(commaReparsed.rows[0].col_y1).toBe(12.5);
  });

  it('flags negative values on Pie/Donut charts and >2000 points SVG soft-limit warning', () => {
    const negDataset = parseTabularString('Kategori,Nilai\nA,10\nB,-5')!;
    const pieChart = createDefaultChart(0, {
      type: 'pie',
      mapping: { xColumnId: 'col_x', yColumnIds: ['col_y1'] },
    });

    const pieIssues = validateChartDataset(negDataset, pieChart);
    expect(pieIssues.some((i) => i.id === 'pie-negative-values' && i.severity === 'error')).toBe(
      true,
    );

    const largeRows = Array.from({ length: SVG_POINT_SOFT_LIMIT + 5 }, (_, i) => ({
      col_x: i,
      col_y1: i * 1.5,
    }));
    const largeDataset = { ...negDataset, rows: largeRows };
    const scatterChart = createDefaultChart(0, {
      type: 'scatter',
      mapping: { xColumnId: 'col_x', yColumnIds: ['col_y1'] },
    });
    const limitIssues = validateChartDataset(largeDataset, scatterChart);
    expect(limitIssues.some((i) => i.id === 'svg-soft-limit' && i.severity === 'warning')).toBe(
      true,
    );
  });

  it('imports .csv via PapaParse and lazy-loads tabularjs for .xlsx files', async () => {
    const csvFile = {
      name: 'uji-lab.csv',
      text: async () => 'Hari,Nilai\n1,4.5\n2,7.2',
    } as unknown as File;
    const csvResult = await importDataFile(csvFile);
    expect(csvResult.sourceKind).toBe('csv');
    expect(csvResult.projectName).toBe('uji-lab');
    expect(csvResult.dataset.rows).toHaveLength(2);

    const xlsxFile = new File(['mock-binary'], 'laporan.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const xlsxResult = await importDataFile(xlsxFile);
    expect(xlsxResult.sourceKind).toBe('spreadsheet');
    expect(xlsxResult.sheetName).toBe('Sheet1');
    expect(xlsxResult.dataset.columns[0].type).toBe('date');
    expect(xlsxResult.dataset.rows).toHaveLength(2);
    expect(xlsxResult.dataset.rows[0].col_y1).toBe(12.5);
  });
});
