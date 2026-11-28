import { Monitor, Moon, Palette, Sparkles, Sun } from 'lucide-react';
import { PALETTE_LIST } from '@/presets/palettes';
import { CANVAS_BACKGROUND_PRESETS, STYLE_PRESETS } from '@/presets/styles';
import type { LegendPosition, StylePresetId, TickRotation } from '@/types/project';
import {
  pauseProjectHistory,
  resumeProjectHistory,
  useProjectStore,
} from '@/store/useProjectStore';
import { useUiStore, type AppColorSchemePreference } from '@/store/useUiStore';

const ROTATION_OPTIONS: TickRotation[] = [0, 45, 90];

export function StyleTab() {
  const canvasBg = useProjectStore((s) => s.project.canvas.background);
  const charts = useProjectStore((s) => s.project.charts);
  const setCanvasBackground = useProjectStore((s) => s.setCanvasBackground);
  const applyStylePreset = useProjectStore((s) => s.applyStylePreset);
  const updateChartStyle = useProjectStore((s) => s.updateChartStyle);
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

  const appThemeChoices: {
    value: AppColorSchemePreference;
    label: string;
    icon: typeof Sun;
  }[] = [
    {
      value: 'system',
      label: `Sistem (${resolvedAppTheme === 'dark' ? 'Gelap' : 'Terang'})`,
      icon: Monitor,
    },
    { value: 'light', label: 'Terang', icon: Sun },
    { value: 'dark', label: 'Gelap', icon: Moon },
  ];

  return (
    <div className="grid grid-cols-1 items-start gap-2.5 p-3 sm:px-4 lg:grid-cols-3">
      {/* Column 1: Decoupled Canvas Background vs App UI Theme */}
      <div className="flex flex-col gap-2.5 rounded-lg border border-[var(--imd-border-subtle)] bg-[var(--imd-bg-surface)] p-2.5">
        <div>
          <h3 className="text-xs font-semibold text-[var(--imd-text-primary)]">
            Latar Kanvas Grafik (Ekspor)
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
            Tema Antarmuka Aplikasi (Layar)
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
            Preset Gaya 1-Klik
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
                  {presetId === 'presentation' ? 'Presentasi' : 'Akademik'}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--imd-text-primary)]">
            <Palette className="h-3.5 w-3.5 text-[var(--imd-accent)]" aria-hidden="true" />
            Palet Warna Seri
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
      </div>

      {/* Column 3: Typography, Data Labels & Axis Collision Handling */}
      <div className="flex flex-col gap-2 rounded-lg border border-[var(--imd-border-subtle)] bg-[var(--imd-bg-surface)] p-2.5">
        <h3 className="text-xs font-semibold text-[var(--imd-text-primary)]">
          Tipografi, Label &amp; Anti-Tumpuk
        </h3>
        {activeChart ? (
          <>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              <label className="flex flex-col gap-0.5 text-[11px] text-[var(--imd-text-secondary)]">
                <span>Judul (CO_{'{2}'}, m^{'{2}'})</span>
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
                <span>Subjudul</span>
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

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--imd-text-primary)]">
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={activeChart.style.showGrid}
                  onChange={(event) =>
                    updateChartStyle(activeChart.id, { showGrid: event.target.checked })
                  }
                />
                <span>Gridlines</span>
              </label>

              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={activeChart.style.showTickMarks}
                  onChange={(event) =>
                    updateChartStyle(activeChart.id, { showTickMarks: event.target.checked })
                  }
                />
                <span>Tick Marks</span>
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
                <span>Label Data</span>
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
                  <span>Persen (%)</span>
                </label>
              ) : null}
            </div>

            {/* Precision, Legend & Corner Radius */}
            <div className="flex flex-wrap items-center gap-2 border-t border-[var(--imd-border-subtle)] pt-1.5 text-[11px]">
              {activeChart.style.dataLabels.enabled ? (
                <label className="inline-flex items-center gap-1 text-[var(--imd-text-secondary)]">
                  <span>Desimal</span>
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
                <span>Legenda</span>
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
                  <option value="top-right">Kanan-Atas</option>
                  <option value="top">Tengah-Atas</option>
                  <option value="none">Sembunyikan</option>
                </select>
              </label>

              {isBarLike ? (
                <label className="inline-flex items-center gap-1.5 text-[var(--imd-text-secondary)]">
                  <span>Sudut ({activeChart.style.cornerRadius}px)</span>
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
                <span className="text-[11px] text-[var(--imd-text-secondary)]">Rotasi X:</span>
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
                <span>Auto-Wrap Label</span>
              </label>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
