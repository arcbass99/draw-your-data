import type { ChartConfig, Dataset } from '@/types/project';

export type ValidationSeverity = 'warning' | 'error' | 'info';

export interface DataValidationIssue {
  id: string;
  severity: ValidationSeverity;
  message: string;
}

export const SVG_POINT_SOFT_LIMIT = 2000;

/**
 * Validates dataset compatibility against the active chart configuration and
 * enforces the SVG soft-limit performance guardrail (> 2,000 points).
 */
export function validateChartDataset(
  dataset: Dataset,
  chart: ChartConfig | undefined,
): DataValidationIssue[] {
  if (!chart || dataset.rows.length === 0 || dataset.columns.length === 0) {
    return [];
  }

  const issues: DataValidationIssue[] = [];
  const yColIds = chart.mapping.yColumnIds.filter((id) =>
    dataset.columns.some((col) => col.id === id),
  );

  if (yColIds.length === 0) {
    issues.push({
      id: 'missing-y-mapping',
      severity: 'info',
      message: 'Belum ada kolom bertipe Y yang dipetakan untuk grafik ini.',
    });
    return issues;
  }

  let totalNumericPoints = 0;
  let negativeCount = 0;
  let nonPositiveCount = 0;

  for (const row of dataset.rows) {
    for (const colId of yColIds) {
      const value = row[colId];
      if (typeof value === 'number' && Number.isFinite(value)) {
        totalNumericPoints += 1;
        if (value < 0) negativeCount += 1;
        if (value <= 0) nonPositiveCount += 1;
      }
    }
  }

  if ((chart.type === 'pie' || chart.type === 'donut') && negativeCount > 0) {
    issues.push({
      id: 'pie-negative-values',
      severity: 'error',
      message: `Grafik ${chart.type === 'pie' ? 'Pie' : 'Donut'} tidak mendukung nilai negatif (ditemukan ${negativeCount} sel negatif).`,
    });
  }

  if (chart.scales.y.isLog && nonPositiveCount > 0) {
    issues.push({
      id: 'log-non-positive',
      severity: 'warning',
      message: `Skala logaritmik sumbu Y memerlukan nilai > 0 (ditemukan ${nonPositiveCount} sel ≤ 0).`,
    });
  }

  if (totalNumericPoints > SVG_POINT_SOFT_LIMIT) {
    issues.push({
      id: 'svg-soft-limit',
      severity: 'warning',
      message: `Dataset memiliki ${totalNumericPoints.toLocaleString('id-ID')} titik data (> ${SVG_POINT_SOFT_LIMIT.toLocaleString('id-ID')}). Rendering SVG penuh mungkin terasa lebih lambat.`,
    });
  }

  return issues;
}
