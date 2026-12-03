import { Monitor, Moon, Palette, RotateCcw, Sparkles, Sun } from 'lucide-react';
import { COLOR_PALETTES, PALETTE_LIST } from '@/presets/palettes';
import {
  CANVAS_BACKGROUND_PRESETS,
  CHART_FONT_OPTIONS,
  STYLE_PRESETS,
} from '@/presets/styles';
import {
  CANVAS_SIZE_PRESETS,
  type ChartFontScale,
  type ChartSortOrder,
  type LegendPosition,
  type StylePresetId,
  type TickRotation,
} from '@/types/project';
import {
  pauseProjectHistory,
  resumeProjectHistory,
  useProjectStore,
} from '@/store/useProjectStore';
import { useUiStore, type AppColorSchemePreference } from '@/store/useUiStore';
import { useT } from '@/i18n/translations';

const ROTATION_OPTIONS: TickRotation[] = [0, 45, 90];
const FONT_SCALE_OPTIONS: { value: ChartFontScale; label: string }[] = [
  { value: 'sm', label: 'Kecil' },
  { value: 'md', label: 'Normal' },
  { value: 'lg', label: 'Besar' },
];
const SORT_OPTIONS: { value: ChartSortOrder; label: string }[] = [
  { value: 'none', label: 'Asli' },
  { value: 'asc', label: 'Naik' },
  { value: 'desc', label: 'Turun' },
];

export function StyleTab() {
  const { t, locale } = useT();
  const canvasBg = useProjectStore((s) => s.project.canvas.background);
  const aspectRatio = useProjectStore((s) => s.project.canvas.aspectRatio);
  const charts = useProjectStore((s) => s.project.charts);
  const dataset = useProjectStore((s) => s.project.dataset);
  const setAspectRatio = useProjectStore((s) => s.setAspectRatio);
  const setCanvasBackground = useProjectStore((s) => s.setCanvasBackground);
  const applyStylePreset = useProjectStore((s) => s.applyStylePreset);
  const updateChartStyle = useProjectStore((s) => s.updateChartStyle);
  const setSeriesColor = useProjectStore((s) => s.setSeriesColor);
  const clearSeriesColors = useProjectStore((s) => s.clearSeriesColors);
  const setChartSortOrder = useProjectStore((s) => s.setChartSortOrder);
  const updateChartMeta = useProjectStore((s) => s.updateChartMeta);
  const updateAxisScale = useProjectStore((s) => s.updateAxisScale);

  const activeChartId = useUiStore((s) => s.activeChartId);
  const appThemePreference = useUiStore((s) => s.appThemePreference);
  const resolvedAppTheme = useUiStore((s) => s.resolvedAppTheme);
  const setAppThemePreference = useUiStore((s) => s.setAppThemePreference);
  const announceStatus = useUiStore((s) => s.announceStatus);

  const activeChart = charts.find((c) => c.id === activeChartId) ?? charts[0];
  const isBarLike =
    activeChart &&
    (activeChart.type === 'bar-vertical' ||
      activeChart.type === 'bar-horizontal' ||
      activeChart.type === 'grouped-bar' ||
      activeChart.type === 'stacked-bar' ||
      activeChart.type === 'combo');
  const isCircular =
    activeChart && (activeChart.type === 'pie' || activeChart.type === 'donut');
  const supportsCategoryHighlight = Boolean(isBarLike || isCircular);
  const highlightCategories: string[] = (() => {
    if (!activeChart || !supportsCategoryHighlight) return [];
    const xColId = activeChart.mapping.xColumnId;
    if (!xColId) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    dataset.rows.forEach((row, idx) => {
      const raw = row[xColId];
      const label =
        raw !== null && raw !== undefined && String(raw).trim() !== ''
          ? String(raw).trim()
          : `#${idx + 1}`;
      if (!seen.has(label)) {
        seen.add(label);
        out.push(label);
      }
    });
    return out;
  })();

  const activePaletteColors =
    COLOR_PALETTES[activeChart?.style.palette ?? 'modern-vivid']?.colors ?? ['#2563EB'];
  const customSeriesColors = activeChart?.style.seriesColors;
  const hasCustomSeriesColors =
    Boolean(customSeriesColors) && Object.keys(customSeriesColors ?? {}).length > 0;

  // Color picker items: slices for Pie/Donut, mapped Y columns for Cartesian charts
  const colorTargetItems: { key: string; label: string; color: string }[] = (() => {
    if (!activeChart) return [];
    if (isCircular) {
      const xColId = activeChart.mapping.xColumnId;
      const firstY = activeChart.mapping.yColumnIds[0];
      const seen = new Set<string>();
      const slices: { key: string; label: string; color: string }[] = [];
      dataset.rows.forEach((row, idx) => {
        const val = firstY ? row[firstY] : null;
        if (typeof val !== 'number' || !Number.isFinite(val) || val <= 0) return;
        const label = xColId ? String(row[xColId] ?? `#${idx + 1}`) : `#${idx + 1}`;
        if (seen.has(label) || slices.length >= 10) return;
        seen.add(label);
        slices.push({
          key: label,
          label,
          color:
            customSeriesColors?.[label] ??
            activePaletteColors[slices.length % activePaletteColors.length],
        });
      });
      return slices;
    }

    return activeChart.mapping.yColumnIds
      .map((colId, idx) => {
        const col = dataset.columns.find((c) => c.id === colId);
        if (!col) return null;
        return {
          key: col.id,
          label: col.name,
          color:
            customSeriesColors?.[col.id] ??
            activePaletteColors[idx % activePaletteColors.length],
        };
      })
      .filter((item): item is { key: string; label: string; color: string } => item !== null);
  })();

  const appThemeChoices: {
    value: AppColorSchemePreference;
    label: string;
    icon: typeof Sun;
  }[] = [
    {
      value: 'system',
      label: `${t.themeSystem} (${resolvedAppTheme === 'dark' ? t.themeDark : t.themeLight})`,
      icon: Monitor,
    },
    { value: 'light', label: t.themeLight, icon: Sun },
    { value: 'dark', label: t.themeDark, icon: Moon },
  ];

  return (
    <div className="grid grid-cols-1 items-start gap-2.5 p-3 sm:px-4 lg:grid-cols-3">
      {/* Column 1: Decoupled Canvas Background, Canvas Size Presets & App UI Theme */}
      <div className="flex flex-col gap-2.5 rounded-lg border border-[var(--imd-border-subtle)] bg-[var(--imd-bg-surface)] p-2.5">
        <div>
          <h3 className="text-xs font-semibold text-[var(--imd-text-primary)]">
            {t.canvasBgHeading}
          </h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {CANVAS_BACKGROUND_PRESETS.map((preset) => {
              const isSelected =
                preset.background.type === canvasBg.type &&
                (preset.background.type === 'transparent' ||
                  preset.background.color.toUpperCase() === canvasBg.color.toUpperCase());
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setCanvasBackground(preset.background);
                    announceStatus(`Latar kanvas diatur ke ${preset.label}`);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium ${
                    isSelected
                      ? 'border-[var(--imd-accent)] bg-[var(--imd-bg-active)] text-[var(--imd-accent)]'
                      : 'border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]'
                  }`}
                >
                  <span
                    className={`h-3 w-3 rounded-xs border border-[var(--imd-border)] ${
                      preset.background.type === 'transparent' ? 'imd-canvas-checkerboard' : ''
                    }`}
                    style={
                      preset.background.type === 'solid'
                        ? { backgroundColor: preset.background.color }
                        : undefined
                    }
                    aria-hidden="true"
                  />
                  <span>{preset.label}</span>
                </button>
              );
            })}

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] px-2 py-1 text-[11px] font-medium text-[var(--imd-text-secondary)]">
              <span>Kustom</span>
              <input
                type="color"
                aria-label="Warna latar kanvas kustom"
                value={canvasBg.color}
                onClick={() => {
                  if (canvasBg.type === 'transparent') {
                    setCanvasBackground({ type: 'solid', color: canvasBg.color });
                  }
                }}
                onChange={(event) =>
                  setCanvasBackground({ type: 'solid', color: event.target.value })
                }
                className="h-3.5 w-4 cursor-pointer border-0 bg-transparent p-0"
              />
            </label>
          </div>
        </div>

        <div className="border-t border-[var(--imd-border-subtle)] pt-2">
          <h3 className="text-xs font-semibold text-[var(--imd-text-primary)]">
            {t.canvasSizeHeading}
          </h3>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {CANVAS_SIZE_PRESETS.map((preset) => {
              const selected = aspectRatio === preset.id;
              const label = locale === 'en' ? preset.labelEn : preset.labelId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={selected}
                  title={label}
                  onClick={() => {
                    setAspectRatio(preset.id);
                    announceStatus(
                      locale === 'en'
                        ? `Canvas size set to ${label}`
                        : `Ukuran kanvas diatur ke ${label}`,
                    );
                  }}
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                    selected
                      ? 'border-[var(--imd-accent)] bg-[var(--imd-bg-active)] text-[var(--imd-accent)]'
                      : 'border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] text-[var(--imd-text-secondary)] hover:bg-[var(--imd-bg-hover)]'
                  }`}
                >
                  {preset.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-[var(--imd-border-subtle)] pt-2">
          <h3 className="text-xs font-semibold text-[var(--imd-text-primary)]">
            {t.appThemeHeading}
          </h3>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {appThemeChoices.map(({ value, label, icon: Icon }) => {
              const selected = appThemePreference === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setAppThemePreference(value);
                    announceStatus(`Tema aplikasi diatur ke ${label}`);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium ${
                    selected
                      ? 'border-[var(--imd-accent)] bg-[var(--imd-bg-active)] text-[var(--imd-accent)]'
                      : 'border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] text-[var(--imd-text-secondary)] hover:bg-[var(--imd-bg-hover)]'
                  }`}
                >
                  <Icon className="h-3 w-3" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Column 2: Dual Presets & Palettes */}
      <div className="flex flex-col gap-2.5 rounded-lg border border-[var(--imd-border-subtle)] bg-[var(--imd-bg-surface)] p-2.5">
        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--imd-text-primary)]">
            <Sparkles className="h-3.5 w-3.5 text-[var(--imd-accent)]" aria-hidden="true" />
            {t.presetHeading}
          </h3>
          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
            {(['presentation', 'academic'] as StylePresetId[]).map((presetId) => {
              const def = STYLE_PRESETS[presetId];
              const active = activeChart?.style.preset === presetId;
              return (
                <button
                  key={presetId}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    if (!activeChart) return;
                    applyStylePreset(activeChart.id, presetId);
                    announceStatus(`Preset ${def.name} diterapkan`);
                  }}
                  className={`rounded-md border px-2.5 py-1.5 text-left text-xs font-semibold ${
                    active
                      ? 'border-[var(--imd-accent)] bg-[var(--imd-bg-active)] text-[var(--imd-accent)]'
                      : 'border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]'
                  }`}
                >
                  {presetId === 'presentation' ? t.presetPresentation : t.presetAcademic}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--imd-text-primary)]">
            <Palette className="h-3.5 w-3.5 text-[var(--imd-accent)]" aria-hidden="true" />
            {t.paletteHeading}
          </h3>
          <div className="mt-1.5 flex flex-col gap-1">
            {PALETTE_LIST.map((palette) => {
              const active = activeChart?.style.palette === palette.id;
              return (
                <button
                  key={palette.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    if (!activeChart) return;
                    updateChartStyle(activeChart.id, { palette: palette.id });
                    announceStatus(`Palet ${palette.name} diterapkan`);
                  }}
                  className={`flex items-center justify-between gap-2 rounded-md border px-2 py-1 text-left text-[11px] ${
                    active
                      ? 'border-[var(--imd-accent)] bg-[var(--imd-bg-active)] font-semibold text-[var(--imd-accent)]'
                      : 'border-[var(--imd-border-subtle)] bg-[var(--imd-bg-elevated)] text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]'
                  }`}
                >
                  <span className="truncate">{palette.name}</span>
                  <span className="flex shrink-0 items-center gap-0.5" aria-hidden="true">
                    {palette.colors.slice(0, 5).map((hex) => (
                      <span
                        key={hex}
                        className="h-2.5 w-2.5 rounded-xs"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Per-Series / Per-Slice Custom Color Overrides */}
        {activeChart && colorTargetItems.length > 0 ? (
          <div className="border-t border-[var(--imd-border-subtle)] pt-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[var(--imd-text-secondary)]">
                {isCircular ? t.customColorSlice : t.customColorSeries}
              </span>
              {hasCustomSeriesColors ? (
                <button
                  type="button"
                  onClick={() => {
                    clearSeriesColors(activeChart.id);
                    announceStatus(
                      locale === 'en'
                        ? 'Custom series colors reset to palette'
                        : 'Warna kustom seri dikembalikan ke palet',
                    );
                  }}
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-[var(--imd-accent)] hover:bg-[var(--imd-bg-hover)]"
                >
                  <RotateCcw className="h-2.5 w-2.5" aria-hidden="true" />
                  {t.resetColorsBtn}
                </button>
              ) : null}
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {colorTargetItems.map((item) => (
                <label
                  key={item.key}
                  className="inline-flex max-w-[130px] cursor-pointer items-center gap-1.5 rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] px-1.5 py-0.5 text-[11px] text-[var(--imd-text-primary)]"
                >
                  <input
                    type="color"
                    aria-label={`Warna kustom ${item.label}`}
                    value={item.color}
                    onChange={(event) =>
                      setSeriesColor(activeChart.id, item.key, event.target.value)
                    }
                    className="h-3.5 w-3.5 shrink-0 cursor-pointer border-0 bg-transparent p-0"
                  />
                  <span className="truncate">{item.label}</span>
                </label>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {/* Column 3: Typography, Data Labels & Axis Collision Handling */}
      <div className="flex flex-col gap-2 rounded-lg border border-[var(--imd-border-subtle)] bg-[var(--imd-bg-surface)] p-2.5">
        <h3 className="text-xs font-semibold text-[var(--imd-text-primary)]">
          {t.typographyHeading}
        </h3>
        {activeChart ? (
          <>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              <label className="flex flex-col gap-0.5 text-[11px] text-[var(--imd-text-secondary)]">
                <span>{t.chartTitleLabel}</span>
                <input
                  type="text"
                  value={activeChart.title}
                  onChange={(event) =>
                    updateChartMeta(activeChart.id, { title: event.target.value })
                  }
                  className="rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] px-2 py-1 text-xs text-[var(--imd-text-primary)]"
                />
              </label>

              <label className="flex flex-col gap-0.5 text-[11px] text-[var(--imd-text-secondary)]">
                <span>{t.chartSubtitleLabel}</span>
                <input
                  type="text"
                  value={activeChart.subtitle}
                  onChange={(event) =>
                    updateChartMeta(activeChart.id, { subtitle: event.target.value })
                  }
                  className="rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] px-2 py-1 text-xs text-[var(--imd-text-primary)]"
                />
              </label>
            </div>

            <label className="flex flex-col gap-0.5 text-[11px] text-[var(--imd-text-secondary)]">
              <span>{t.sourceNoteLabel}</span>
              <input
                type="text"
                aria-label="Sumber atau catatan grafik"
                placeholder={t.sourceNotePlaceholder}
                value={activeChart.sourceNote ?? ''}
                onChange={(event) =>
                  updateChartMeta(activeChart.id, { sourceNote: event.target.value })
                }
                className="rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] px-2 py-1 text-xs text-[var(--imd-text-primary)]"
              />
            </label>

            {/* Publication Font Family & Text Scale */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <label className="inline-flex items-center gap-1 text-[var(--imd-text-secondary)]">
                <span>{t.fontLabel}</span>
                <select
                  aria-label="Jenis font grafik"
                  value={
                    CHART_FONT_OPTIONS.find((opt) => opt.value === activeChart.style.fontFamily)
                      ?.value ?? CHART_FONT_OPTIONS[0].value
                  }
                  onChange={(event) => {
                    updateChartStyle(activeChart.id, { fontFamily: event.target.value });
                    const picked = CHART_FONT_OPTIONS.find((o) => o.value === event.target.value);
                    announceStatus(`Font grafik diubah ke ${picked?.label ?? 'kustom'}`);
                  }}
                  className="rounded border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] px-1.5 py-0.5 text-xs text-[var(--imd-text-primary)]"
                >
                  {CHART_FONT_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex items-center gap-1">
                <span className="text-[var(--imd-text-secondary)]">{t.textScaleLabel}</span>
                {FONT_SCALE_OPTIONS.map(({ value }) => {
                  const label =
                    value === 'sm' ? t.scaleSmall : value === 'lg' ? t.scaleLarge : t.scaleNormal;
                  const active = (activeChart.style.fontScale ?? 'md') === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        updateChartStyle(activeChart.id, { fontScale: value });
                        announceStatus(`Ukuran teks grafik diatur ke ${label}`);
                      }}
                      className={`rounded border px-1.5 py-0.5 text-[11px] font-medium ${
                        active
                          ? 'border-[var(--imd-accent)] bg-[var(--imd-bg-active)] text-[var(--imd-accent)]'
                          : 'border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--imd-text-primary)]">
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={activeChart.style.showGrid}
                  onChange={(event) =>
                    updateChartStyle(activeChart.id, { showGrid: event.target.checked })
                  }
                />
                <span>{t.gridlinesLabel}</span>
              </label>

              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={activeChart.style.showTickMarks}
                  onChange={(event) =>
                    updateChartStyle(activeChart.id, { showTickMarks: event.target.checked })
                  }
                />
                <span>{t.tickMarksLabel}</span>
              </label>

              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={activeChart.style.dataLabels.enabled}
                  onChange={(event) =>
                    updateChartStyle(activeChart.id, {
                      dataLabels: {
                        ...activeChart.style.dataLabels,
                        enabled: event.target.checked,
                      },
                    })
                  }
                />
                <span>{t.dataLabelsLabel}</span>
              </label>

              {activeChart.style.dataLabels.enabled && isCircular ? (
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={activeChart.style.dataLabels.showPercentage}
                    onChange={(event) =>
                      updateChartStyle(activeChart.id, {
                        dataLabels: {
                          ...activeChart.style.dataLabels,
                          showPercentage: event.target.checked,
                        },
                      })
                    }
                  />
                  <span>{t.percentLabel}</span>
                </label>
              ) : null}
            </div>

            {/* Precision, Legend & Corner Radius */}
            <div className="flex flex-wrap items-center gap-2 border-t border-[var(--imd-border-subtle)] pt-1.5 text-[11px]">
              {activeChart.style.dataLabels.enabled ? (
                <label className="inline-flex items-center gap-1 text-[var(--imd-text-secondary)]">
                  <span>{t.decimalsLabel}</span>
                  <select
                    aria-label="Presisi desimal label data"
                    value={activeChart.style.dataLabels.decimals}
                    onChange={(event) =>
                      updateChartStyle(activeChart.id, {
                        dataLabels: {
                          ...activeChart.style.dataLabels,
                          decimals: Number(event.target.value),
                        },
                      })
                    }
                    className="rounded border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] px-1.5 py-0.5 text-xs text-[var(--imd-text-primary)]"
                  >
                    <option value={0}>0</option>
                    <option value={1}>1</option>
                    <option value={2}>2</option>
                    <option value={3}>3</option>
                  </select>
                </label>
              ) : null}

              <label className="inline-flex items-center gap-1 text-[var(--imd-text-secondary)]">
                <span>{t.legendLabel}</span>
                <select
                  aria-label="Posisi legenda"
                  value={activeChart.style.legendPosition}
                  onChange={(event) =>
                    updateChartStyle(activeChart.id, {
                      legendPosition: event.target.value as LegendPosition,
                    })
                  }
                  className="rounded border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] px-1.5 py-0.5 text-xs text-[var(--imd-text-primary)]"
                >
                  <option value="top-right">{t.legendTopRight}</option>
                  <option value="top">{t.legendTop}</option>
                  <option value="none">{t.legendNone}</option>
                </select>
              </label>

              {isBarLike ? (
                <label className="inline-flex items-center gap-1.5 text-[var(--imd-text-secondary)]">
                  <span>
                    {t.radiusLabel} ({activeChart.style.cornerRadius}px)
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={14}
                    step={1}
                    aria-label="Radius sudut batang"
                    value={activeChart.style.cornerRadius}
                    onPointerDown={() => {
                      pauseProjectHistory();
                      const finish = () => {
                        resumeProjectHistory();
                        window.removeEventListener('pointerup', finish);
                        window.removeEventListener('pointercancel', finish);
                      };
                      window.addEventListener('pointerup', finish);
                      window.addEventListener('pointercancel', finish);
                    }}
                    onChange={(event) =>
                      updateChartStyle(activeChart.id, {
                        cornerRadius: Number(event.target.value),
                      })
                    }
                    className="w-16 cursor-pointer"
                  />
                </label>
              ) : null}
            </div>

            {/* Visual Collision Handling: X-Axis Label Rotation & Auto-Wrap */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--imd-border-subtle)] pt-1.5">
              <div className="flex items-center gap-1">
                <span className="text-[11px] text-[var(--imd-text-secondary)]">
                  {t.rotationXLabel}
                </span>
                {ROTATION_OPTIONS.map((deg) => {
                  const active = activeChart.scales.x.tickRotation === deg;
                  return (
                    <button
                      key={deg}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        updateAxisScale(activeChart.id, 'x', { tickRotation: deg });
                        announceStatus(`Rotasi label sumbu X diatur ke ${deg}°`);
                      }}
                      className={`rounded border px-1.5 py-0.5 text-[11px] font-medium ${
                        active
                          ? 'border-[var(--imd-accent)] bg-[var(--imd-bg-active)] text-[var(--imd-accent)]'
                          : 'border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]'
                      }`}
                    >
                      {deg}°
                    </button>
                  );
                })}
              </div>

              <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-[var(--imd-text-primary)]">
                <input
                  type="checkbox"
                  checked={activeChart.scales.x.wrapLabels}
                  onChange={(event) =>
                    updateAxisScale(activeChart.id, 'x', { wrapLabels: event.target.checked })
                  }
                />
                <span>{t.autoWrapLabel}</span>
              </label>
            </div>

            {/* Non-Destructive Chart Display Sort Order & Category Focus Highlight */}
            {activeChart.type !== 'box-plot' ? (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--imd-border-subtle)] pt-1.5 text-[11px]">
                <div className="flex items-center gap-1.5">
                  <span className="text-[var(--imd-text-secondary)]">{t.sortOrderLabel}</span>
                  <div className="flex items-center gap-1">
                    {SORT_OPTIONS.map(({ value }) => {
                      const label =
                        value === 'asc' ? t.sortAsc : value === 'desc' ? t.sortDesc : t.sortNone;
                      const active = (activeChart.sortOrder ?? 'none') === value;
                      return (
                        <button
                          key={value}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            setChartSortOrder(activeChart.id, value);
                            announceStatus(`Urutan grafik diatur ke ${label}`);
                          }}
                          className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                            active
                              ? 'border-[var(--imd-accent)] bg-[var(--imd-bg-active)] text-[var(--imd-accent)]'
                              : 'border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {supportsCategoryHighlight && highlightCategories.length > 0 ? (
                  <label className="inline-flex items-center gap-1 text-[var(--imd-text-secondary)]">
                    <span>{t.highlightCategoryLabel}</span>
                    <select
                      aria-label="Sorotan fokus kategori"
                      value={activeChart.style.highlightedCategory ?? ''}
                      onChange={(event) => {
                        const val = event.target.value || null;
                        updateChartStyle(activeChart.id, { highlightedCategory: val });
                        announceStatus(
                          val
                            ? `Sorotan fokus diatur ke ${val}`
                            : 'Sorotan kategori dikembalikan normal',
                        );
                      }}
                      className="max-w-[120px] truncate rounded border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] px-1.5 py-0.5 text-xs text-[var(--imd-text-primary)]"
                    >
                      <option value="">{t.highlightAllOption}</option>
                      {highlightCategories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}
              </div>
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  );
}
