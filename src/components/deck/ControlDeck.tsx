import { useEffect, useLayoutEffect, useRef, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import {
  BarChart3,
  Expand,
  FlaskConical,
  Paintbrush,
  Table2,
  type LucideIcon,
} from 'lucide-react';
import { useProjectStore } from '@/store/useProjectStore';
import { useUiStore, type ControlDeckTab } from '@/store/useUiStore';
import { useT } from '@/i18n/translations';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { DataTab } from '@/components/deck/DataTab';
import { ChartTypeTab } from '@/components/deck/ChartTypeTab';
import { StyleTab } from '@/components/deck/StyleTab';
import { AnalysisTab } from '@/components/deck/AnalysisTab';

interface TabItem {
  id: ControlDeckTab;
  label: string;
  icon: LucideIcon;
}

const TABS: TabItem[] = [
  { id: 'data', label: 'Data', icon: Table2 },
  { id: 'chart-type', label: 'Tipe Grafik', icon: BarChart3 },
  { id: 'style', label: 'Gaya', icon: Paintbrush },
  { id: 'analysis', label: 'Analisis', icon: FlaskConical },
];

export function ControlDeck() {
  const { t } = useT();
  const activeTab = useUiStore((s) => s.activeTab);
  const isTableExpanded = useUiStore((s) => s.isTableExpanded);
  const setActiveTab = useUiStore((s) => s.setActiveTab);
  const setTableExpanded = useUiStore((s) => s.setTableExpanded);

  const hasData = useProjectStore(
    (s) => s.hasStarted || s.project.dataset.rows.length > 0,
  );

  const tabRefs = useRef<Record<ControlDeckTab, HTMLButtonElement | null>>({
    data: null,
    'chart-type': null,
    style: null,
    analysis: null,
  });

  const panelRefs = useRef<Record<ControlDeckTab, HTMLDivElement | null>>({
    data: null,
    'chart-type': null,
    style: null,
    analysis: null,
  });

  // Sync tab selection when browser find-in-page triggers `beforematch` on a hidden="until-found" panel
  useEffect(() => {
    const cleanups: Array<() => void> = [];
    for (const tab of TABS) {
      const panelEl = panelRefs.current[tab.id];
      if (!panelEl) continue;
      const onBeforeMatch = () => setActiveTab(tab.id);
      panelEl.addEventListener('beforematch', onBeforeMatch);
      cleanups.push(() => panelEl.removeEventListener('beforematch', onBeforeMatch));
    }
    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, [setActiveTab]);

  // Keep `hidden="until-found"` in sync on every render without hardcoded JSX `hidden`
  // (prevents React re-renders from re-applying `hidden` onto the active tab panel).
  useLayoutEffect(() => {
    for (const tab of TABS) {
      const panelEl = panelRefs.current[tab.id];
      if (!panelEl) continue;
      if (tab.id === activeTab) {
        panelEl.removeAttribute('hidden');
      } else {
        panelEl.setAttribute('hidden', 'until-found');
      }
    }
  });

  // Keyboard navigation fallback (selection follows focus) when native `focusgroup` is unsupported
  const handleTabKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if ('focusGroup' in HTMLElement.prototype) return;

    const currentIdx = TABS.findIndex((t) => t.id === activeTab);
    if (currentIdx === -1) return;

    let nextIdx: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIdx = (currentIdx + 1) % TABS.length;
    } else if (event.key === 'ArrowLeft') {
      nextIdx = (currentIdx - 1 + TABS.length) % TABS.length;
    } else if (event.key === 'Home') {
      nextIdx = 0;
    } else if (event.key === 'End') {
      nextIdx = TABS.length - 1;
    }

    if (nextIdx !== null) {
      event.preventDefault();
      const nextTab = TABS[nextIdx];
      setActiveTab(nextTab.id);
      tabRefs.current[nextTab.id]?.focus();
    }
  };

  return (
    <section
      aria-label="The Control Deck: Panel Kontrol Data dan Grafik"
      className="flex h-full min-h-0 flex-col border-t border-[var(--imd-border)] bg-[var(--imd-bg-deck)]"
    >
      {/* Top Tab Strip — single row, never wraps */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--imd-border-subtle)] bg-[var(--imd-bg-deck)] px-2 py-1 sm:px-4">
        <div
          role="tablist"
          {...({ focusgroup: 'tablist nomemory' } as Record<string, string>)}
          aria-label="Panel kontrol utama"
          onKeyDown={handleTabKeyDown}
          className="flex flex-nowrap items-center gap-1 overflow-x-auto"
        >
          {TABS.map(({ id, icon: Icon }) => {
            const label =
              id === 'data'
                ? t.tabData
                : id === 'chart-type'
                  ? t.tabChartType
                  : id === 'style'
                    ? t.tabStyle
                    : t.tabAnalysis;
            const selected = activeTab === id;
            const supportsFocusGroup =
              typeof HTMLElement !== 'undefined' && 'focusGroup' in HTMLElement.prototype;
            return (
              <button
                key={id}
                ref={(node) => {
                  tabRefs.current[id] = node;
                }}
                id={`imd-tab-${id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                tabIndex={supportsFocusGroup ? undefined : selected ? 0 : -1}
                {...(selected
                  ? ({ focusgroupstart: '' } as Record<string, string>)
                  : undefined)}
                onClick={() => setActiveTab(id)}
                onFocus={() => {
                  if (activeTab !== id) setActiveTab(id);
                }}
                className="imd-tab-btn inline-flex shrink-0 items-center gap-1.5 px-3 text-xs font-semibold sm:px-3.5 sm:text-sm"
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Expand Table Trigger — shown only when dataset is loaded */}
        {activeTab === 'data' && hasData ? (
          <div className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={() => setTableExpanded(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]"
            >
              <Expand className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{t.expandTable}</span>
            </button>
          </div>
        ) : null}
      </div>

      {/* Tab Panels — stacked in one grid cell; only active panel gets full height & pointer hit-testing */}
      <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)] overflow-hidden">
        <div
          ref={(node) => {
            panelRefs.current.data = node;
          }}
          role="tabpanel"
          aria-labelledby="imd-tab-data"
          className={`col-start-1 row-start-1 min-h-0 overflow-hidden ${
            activeTab === 'data' ? 'relative z-10 h-full' : 'pointer-events-none h-0'
          }`}
        >
          <div className="flex h-full min-h-0 flex-col overflow-hidden">
            <DataTab />
          </div>
        </div>

        <div
          ref={(node) => {
            panelRefs.current['chart-type'] = node;
          }}
          role="tabpanel"
          aria-labelledby="imd-tab-chart-type"
          className={`col-start-1 row-start-1 min-h-0 overflow-hidden ${
            activeTab === 'chart-type' ? 'relative z-10 h-full' : 'pointer-events-none h-0'
          }`}
        >
          <div className="h-full min-h-0 overflow-y-auto overscroll-contain">
            <ChartTypeTab />
          </div>
        </div>

        <div
          ref={(node) => {
            panelRefs.current.style = node;
          }}
          role="tabpanel"
          aria-labelledby="imd-tab-style"
          className={`col-start-1 row-start-1 min-h-0 overflow-hidden ${
            activeTab === 'style' ? 'relative z-10 h-full' : 'pointer-events-none h-0'
          }`}
        >
          <div className="h-full min-h-0 overflow-y-auto overscroll-contain">
            <StyleTab />
          </div>
        </div>

        <div
          ref={(node) => {
            panelRefs.current.analysis = node;
          }}
          role="tabpanel"
          aria-labelledby="imd-tab-analysis"
          className={`col-start-1 row-start-1 min-h-0 overflow-hidden ${
            activeTab === 'analysis' ? 'relative z-10 h-full' : 'pointer-events-none h-0'
          }`}
        >
          <div className="h-full min-h-0 overflow-y-auto overscroll-contain">
            <AnalysisTab />
          </div>
        </div>
      </div>

      {/* Expanded Data Table Overlay — mounted only while open */}
      <ModalDialog
        open={isTableExpanded}
        onClose={() => setTableExpanded(false)}
        title={t.expandedTableTitle}
        description={t.expandedTableDesc}
        size="lg"
      >
        {isTableExpanded ? <DataTab expanded /> : null}
      </ModalDialog>
    </section>
  );
}
