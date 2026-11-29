import {
  AreaChart,
  BarChart2,
  BarChart3,
  BarChartHorizontal,
  BoxSelect,
  Columns2,
  Grid2x2,
  Layers,
  LineChart,
  PieChart,
  ScatterChart,
  Square,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';
import type { CanvasLayoutMode, ChartType } from '@/types/project';
import { useProjectStore } from '@/store/useProjectStore';
import { useUiStore } from '@/store/useUiStore';
import { useT } from '@/i18n/translations';

interface ChartTypeOption {
  type: ChartType;
  labelId: string;
  labelEn: string;
  group: 'general' | 'research';
  icon: LucideIcon;
  comingSoon?: string;
}

const CHART_TYPE_OPTIONS: ChartTypeOption[] = [
  { type: 'bar-vertical', labelId: 'Bar Vertikal', labelEn: 'Vertical Bar', group: 'general', icon: BarChart3 },
  { type: 'bar-horizontal', labelId: 'Bar Horizontal', labelEn: 'Horizontal Bar', group: 'general', icon: BarChartHorizontal },
  { type: 'line', labelId: 'Line Chart', labelEn: 'Line Chart', group: 'general', icon: LineChart },
  { type: 'area', labelId: 'Area Chart', labelEn: 'Area Chart', group: 'general', icon: AreaChart },
  { type: 'pie', labelId: 'Pie Chart', labelEn: 'Pie Chart', group: 'general', icon: PieChart },
  { type: 'donut', labelId: 'Donut Chart', labelEn: 'Donut Chart', group: 'general', icon: PieChart },
  { type: 'scatter', labelId: 'Scatter / Dot', labelEn: 'Scatter / Dot', group: 'research', icon: ScatterChart },
  { type: 'grouped-bar', labelId: 'Grouped Bar', labelEn: 'Grouped Bar', group: 'research', icon: BarChart2 },
  { type: 'stacked-bar', labelId: 'Stacked Bar', labelEn: 'Stacked Bar', group: 'research', icon: Layers },
  { type: 'box-plot', labelId: 'Box Plot', labelEn: 'Box Plot', group: 'research', icon: BoxSelect },
  { type: 'combo', labelId: 'Combo (Bar+Line)', labelEn: 'Combo (Bar+Line)', group: 'research', icon: TrendingUp },
];

const LAYOUT_OPTIONS: { mode: CanvasLayoutMode; icon: LucideIcon }[] = [
  { mode: 'single', icon: Square },
  { mode: '1x2', icon: Columns2 },
  { mode: '2x2', icon: Grid2x2 },
];

export function ChartTypeTab() {
  const { t, locale } = useT();
  const layoutMode = useProjectStore((s) => s.project.canvas.layoutMode);
  const charts = useProjectStore((s) => s.project.charts);
  const columns = useProjectStore((s) => s.project.dataset.columns);
  const setLayoutMode = useProjectStore((s) => s.setLayoutMode);
  const setChartType = useProjectStore((s) => s.setChartType);
  const updateChartMapping = useProjectStore((s) => s.updateChartMapping);

  const activeChartId = useUiStore((s) => s.activeChartId);
  const setActiveChartId = useUiStore((s) => s.setActiveChartId);
  const announceStatus = useUiStore((s) => s.announceStatus);

  const activeChart = charts.find((c) => c.id === activeChartId) ?? charts[0];
  const yColumns = columns.filter((c) => c.role === 'y');
  const generalCharts = CHART_TYPE_OPTIONS.filter((o) => o.group === 'general');
  const researchCharts = CHART_TYPE_OPTIONS.filter((o) => o.group === 'research');

  const getLayoutLabel = (mode: CanvasLayoutMode) =>
    mode === 'single' ? t.layoutSingle : mode === '1x2' ? t.layout1x2 : t.layout2x2;

  return (
    <div className="flex flex-col gap-2.5 p-3 sm:px-4">
      {/* Multi-Chart Layout Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--imd-border-subtle)] bg-[var(--imd-bg-surface)] px-3 py-2">
        <p className="text-xs font-semibold text-[var(--imd-text-primary)]">{t.layoutHeading}</p>

        <div className="flex flex-wrap items-center gap-1.5">
          {LAYOUT_OPTIONS.map(({ mode, icon: Icon }) => {
            const label = getLayoutLabel(mode);
            const selected = layoutMode === mode;
            return (
              <button
                key={mode}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  setLayoutMode(mode);
                  if (mode === 'single') {
                    setActiveChartId(charts[0]?.id ?? 'chart_1');
                  }
                  announceStatus(
                    locale === 'en'
                      ? `Canvas layout changed to ${label}`
                      : `Tata letak kanvas diubah ke ${label}`,
                  );
                }}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium ${
                  selected
                    ? 'border-[var(--imd-accent)] bg-[var(--imd-bg-active)] text-[var(--imd-accent)]'
                    : 'border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] text-[var(--imd-text-secondary)] hover:bg-[var(--imd-bg-hover)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Slot Picker (Multi-Chart) & Series Filter (Single or Multi-Chart) */}
      {(charts.length > 1 || yColumns.length > 1) && activeChart ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--imd-border-subtle)] bg-[var(--imd-bg-surface)] px-3 py-1.5 text-xs">
          {charts.length > 1 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-medium text-[var(--imd-text-secondary)]">
                {t.activeSlotLabel}
              </span>
              {charts.map((chart) => {
                const isCurrent = chart.id === activeChart.id;
                return (
                  <button
                    key={chart.id}
                    type="button"
                    aria-pressed={isCurrent}
                    onClick={() => setActiveChartId(chart.id)}
                    className={`rounded-md border px-2 py-0.5 text-xs font-medium ${
                      isCurrent
                        ? 'border-[var(--imd-accent)] bg-[var(--imd-bg-active)] text-[var(--imd-accent)]'
                        : 'border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] text-[var(--imd-text-secondary)]'
                    }`}
                  >
                    Slot {chart.slotIndex + 1} ({chart.type})
                  </button>
                );
              })}
            </div>
          ) : null}

          {yColumns.length > 1 ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-medium text-[var(--imd-text-secondary)]">
                {charts.length > 1
                  ? locale === 'en'
                    ? `Slot ${activeChart.slotIndex + 1} Series:`
                    : `Seri Slot ${activeChart.slotIndex + 1}:`
                  : t.activeSeriesLabel}
              </span>
              {yColumns.map((col) => {
                const checked = activeChart.mapping.yColumnIds.includes(col.id);
                const isLastChecked = checked && activeChart.mapping.yColumnIds.length === 1;
                return (
                  <label
                    key={col.id}
                    title={
                      isLastChecked
                        ? locale === 'en'
                          ? 'At least 1 Y series must stay active'
                          : 'Minimal 1 seri Y harus tetap aktif'
                        : undefined
                    }
                    className={`inline-flex items-center gap-1 text-[11px] text-[var(--imd-text-primary)] ${
                      isLastChecked ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={isLastChecked}
                      onChange={(event) => {
                        const current = activeChart.mapping.yColumnIds;
                        const next = event.target.checked
                          ? [...current, col.id]
                          : current.filter((id) => id !== col.id);
                        if (next.length > 0) {
                          updateChartMapping(activeChart.id, { yColumnIds: next });
                        }
                      }}
                    />
                    <span>{col.name}</span>
                  </label>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Chart Type Grid */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <div>
          <h3 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--imd-text-muted)]">
            {t.groupGeneral}
          </h3>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {generalCharts.map(({ type, labelId, labelEn, icon: Icon }) => {
              const label = locale === 'en' ? labelEn : labelId;
              const selected = activeChart?.type === type;
              return (
                <button
                  key={type}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    if (!activeChart) return;
                    setChartType(activeChart.id, type);
                    announceStatus(
                      locale === 'en'
                        ? `Chart type changed to ${label}`
                        : `Tipe grafik diubah ke ${label}`,
                    );
                  }}
                  className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-medium ${
                    selected
                      ? 'border-[var(--imd-accent)] bg-[var(--imd-bg-active)] text-[var(--imd-accent)]'
                      : 'border-[var(--imd-border-subtle)] bg-[var(--imd-bg-surface)] text-[var(--imd-text-primary)] hover:border-[var(--imd-border)] hover:bg-[var(--imd-bg-hover)]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <h3 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--imd-text-muted)]">
            {t.groupResearch}
          </h3>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {researchCharts.map(({ type, labelId, labelEn, icon: Icon, comingSoon }) => {
              const label = locale === 'en' ? labelEn : labelId;
              const selected = activeChart?.type === type;
              const isDisabled = Boolean(comingSoon);
              return (
                <button
                  key={type}
                  type="button"
                  disabled={isDisabled}
                  aria-pressed={isDisabled ? undefined : selected}
                  title={label}
                  onClick={() => {
                    if (!activeChart || isDisabled) return;
                    setChartType(activeChart.id, type);
                    announceStatus(
                      locale === 'en'
                        ? `Chart type changed to ${label}`
                        : `Tipe grafik diubah ke ${label}`,
                    );
                  }}
                  className={`flex items-center justify-between gap-1.5 rounded-lg border px-2.5 py-2 text-left text-xs font-medium ${
                    isDisabled
                      ? 'cursor-not-allowed border-[var(--imd-border-subtle)] bg-[var(--imd-bg-surface)]/50 text-[var(--imd-text-muted)] opacity-60'
                      : selected
                        ? 'border-[var(--imd-accent)] bg-[var(--imd-bg-active)] text-[var(--imd-accent)]'
                        : 'border-[var(--imd-border-subtle)] bg-[var(--imd-bg-surface)] text-[var(--imd-text-primary)] hover:border-[var(--imd-border)] hover:bg-[var(--imd-bg-hover)]'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{label}</span>
                  </span>
                  {comingSoon ? (
                    <span className="shrink-0 rounded bg-[var(--imd-bg-hover)] px-1 py-0.5 text-[9px] font-semibold uppercase">
                      {comingSoon}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
