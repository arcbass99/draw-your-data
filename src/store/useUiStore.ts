import { create } from 'zustand';

export type AppColorSchemePreference = 'system' | 'light' | 'dark';
export type ResolvedAppTheme = 'light' | 'dark';
export type ControlDeckTab = 'data' | 'chart-type' | 'style' | 'analysis';
export type AppLocale = 'id' | 'en';

export const COLOR_SCHEME_STORAGE_KEY = 'imd-color-scheme';
export const LOCALE_STORAGE_KEY = 'dyd-locale';
export const STAGE_HEIGHT_STORAGE_KEY = 'dyd-stage-height';

function readStoredLocale(): AppLocale {
  if (typeof window === 'undefined') return 'id';
  try {
    const raw = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (raw === 'id' || raw === 'en') return raw;
  } catch {
    // Ignore storage access errors
  }
  return 'id';
}

function applyLocaleToDocument(locale: AppLocale): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = locale;
}

function persistLocale(locale: AppLocale): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Ignore storage access errors
  }
}
export const DEFAULT_STAGE_HEIGHT_PERCENT = 58;
export const MIN_STAGE_HEIGHT_PERCENT = 35;
export const MAX_STAGE_HEIGHT_PERCENT = 75;

function clampStageHeight(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_STAGE_HEIGHT_PERCENT;
  return Math.min(MAX_STAGE_HEIGHT_PERCENT, Math.max(MIN_STAGE_HEIGHT_PERCENT, Math.round(value)));
}

function readStoredStageHeight(): number {
  if (typeof window === 'undefined') return DEFAULT_STAGE_HEIGHT_PERCENT;
  try {
    const raw = window.localStorage.getItem(STAGE_HEIGHT_STORAGE_KEY);
    if (raw) {
      const parsed = Number(raw);
      if (Number.isFinite(parsed)) return clampStageHeight(parsed);
    }
  } catch {
    // Ignore storage access errors
  }
  return DEFAULT_STAGE_HEIGHT_PERCENT;
}

function persistStageHeight(pct: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STAGE_HEIGHT_STORAGE_KEY, String(pct));
  } catch {
    // Ignore storage access errors
  }
}

function getSystemTheme(): ResolvedAppTheme {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function readStoredScheme(): AppColorSchemePreference {
  if (typeof window === 'undefined') {
    return 'system';
  }
  try {
    const raw = window.localStorage.getItem(COLOR_SCHEME_STORAGE_KEY);
    if (raw === 'light' || raw === 'dark') {
      return raw;
    }
  } catch {
    // Ignore storage access errors (e.g. privacy-restricted browsers)
  }
  return 'system';
}

export function applyColorSchemeToDocument(pref: AppColorSchemePreference): void {
  if (typeof document === 'undefined') {
    return;
  }
  const metaContent = pref === 'system' ? 'light dark' : pref;
  let meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'color-scheme';
    document.head.appendChild(meta);
  }
  meta.content = metaContent;

  const resolved: ResolvedAppTheme = pref === 'system' ? getSystemTheme() : pref;
  document.documentElement.dataset.appTheme = resolved;
}

function persistSchemePreference(pref: AppColorSchemePreference): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    if (pref === 'system') {
      window.localStorage.removeItem(COLOR_SCHEME_STORAGE_KEY);
    } else {
      window.localStorage.setItem(COLOR_SCHEME_STORAGE_KEY, pref);
    }
  } catch {
    // Theme still applies in DOM even if persistence is blocked
  }
}

export interface UiStoreState {
  /** User color-scheme override ('system' removes override and follows OS preference) */
  appThemePreference: AppColorSchemePreference;
  /** Currently rendered app UI scheme ('light' | 'dark'), strictly separate from canvas background */
  resolvedAppTheme: ResolvedAppTheme;
  activeTab: ControlDeckTab;
  activeChartId: string | null;
  isTableExpanded: boolean;
  isFullscreenPreview: boolean;
  isPasteModalOpen: boolean;
  isExportModalOpen: boolean;
  isProjectsModalOpen: boolean;
  isShareModalOpen: boolean;
  isAnnotationMode: boolean;
  selectedAnnotationId: string | null;
  statusMessage: string;
  statusSeq: number;
  supportPromptHeadline: string | null;
  supportPromptSeq: number;
  stageHeightPercent: number;
  locale: AppLocale;

  setAppThemePreference: (pref: AppColorSchemePreference) => void;
  toggleAppTheme: () => void;
  syncThemeFromEnvironment: () => void;
  setLocale: (locale: AppLocale) => void;
  toggleLocale: () => void;
  setActiveTab: (tab: ControlDeckTab) => void;
  setActiveChartId: (chartId: string | null) => void;
  setTableExpanded: (expanded: boolean) => void;
  setFullscreenPreview: (fullscreen: boolean) => void;
  toggleFullscreenPreview: () => void;
  setPasteModalOpen: (open: boolean) => void;
  setExportModalOpen: (open: boolean) => void;
  setProjectsModalOpen: (open: boolean) => void;
  setShareModalOpen: (open: boolean) => void;
  setAnnotationMode: (active: boolean) => void;
  toggleAnnotationMode: () => void;
  setSelectedAnnotationId: (id: string | null) => void;
  announceStatus: (message: string) => void;
  clearStatusMessage: () => void;
  openSupportPrompt: (headline: string) => void;
  closeSupportPrompt: () => void;
  setStageHeightPercent: (pct: number) => void;
  resetStageHeight: () => void;
  resetUiState: () => void;
}

function getInitialThemeState(): {
  appThemePreference: AppColorSchemePreference;
  resolvedAppTheme: ResolvedAppTheme;
} {
  const pref = readStoredScheme();
  const resolved: ResolvedAppTheme = pref === 'system' ? getSystemTheme() : pref;
  return { appThemePreference: pref, resolvedAppTheme: resolved };
}

const initialTheme = getInitialThemeState();

export const useUiStore = create<UiStoreState>((set, get) => ({
  appThemePreference: initialTheme.appThemePreference,
  resolvedAppTheme: initialTheme.resolvedAppTheme,
  activeTab: 'data',
  activeChartId: 'chart_1',
  isTableExpanded: false,
  isFullscreenPreview: false,
  isPasteModalOpen: false,
  isExportModalOpen: false,
  isProjectsModalOpen: false,
  isShareModalOpen: false,
  isAnnotationMode: false,
  selectedAnnotationId: null,
  statusMessage: '',
  statusSeq: 0,
  supportPromptHeadline: null,
  supportPromptSeq: 0,
  stageHeightPercent: readStoredStageHeight(),
  locale: readStoredLocale(),

  setAppThemePreference: (pref) => {
    persistSchemePreference(pref);
    applyColorSchemeToDocument(pref);
    const resolved: ResolvedAppTheme = pref === 'system' ? getSystemTheme() : pref;
    set({ appThemePreference: pref, resolvedAppTheme: resolved });
  },

  /**
   * Two-state toggle per modern-web-guidance `dark-mode-toggle`:
   * Target is the opposite of the currently rendered scheme.
   * If target matches the OS preference, remove the stored override (return to 'system').
   * Otherwise pin the target literally.
   */
  toggleAppTheme: () => {
    const currentRendered = get().resolvedAppTheme;
    const target: ResolvedAppTheme = currentRendered === 'dark' ? 'light' : 'dark';
    const systemTheme = getSystemTheme();
    const nextPref: AppColorSchemePreference = target === systemTheme ? 'system' : target;
    get().setAppThemePreference(nextPref);
  },

  syncThemeFromEnvironment: () => {
    const pref = readStoredScheme();
    const resolved: ResolvedAppTheme = pref === 'system' ? getSystemTheme() : pref;
    applyColorSchemeToDocument(pref);
    applyLocaleToDocument(get().locale);
    set({ appThemePreference: pref, resolvedAppTheme: resolved });
  },

  setLocale: (locale) => {
    persistLocale(locale);
    applyLocaleToDocument(locale);
    set({ locale });
  },

  toggleLocale: () => {
    const next: AppLocale = get().locale === 'id' ? 'en' : 'id';
    get().setLocale(next);
  },

  setActiveTab: (tab) => set({ activeTab: tab }),
  setActiveChartId: (chartId) => set({ activeChartId: chartId }),
  setTableExpanded: (expanded) => set({ isTableExpanded: expanded }),
  setFullscreenPreview: (fullscreen) => set({ isFullscreenPreview: fullscreen }),
  toggleFullscreenPreview: () =>
    set((state) => ({ isFullscreenPreview: !state.isFullscreenPreview })),
  setPasteModalOpen: (open) => set({ isPasteModalOpen: open }),
  setExportModalOpen: (open) => set({ isExportModalOpen: open }),
  setProjectsModalOpen: (open) => set({ isProjectsModalOpen: open }),
  setShareModalOpen: (open) => set({ isShareModalOpen: open }),
  setAnnotationMode: (active) =>
    set({
      isAnnotationMode: active,
      ...(active ? {} : { selectedAnnotationId: null }),
    }),
  toggleAnnotationMode: () =>
    set((state) => ({
      isAnnotationMode: !state.isAnnotationMode,
      selectedAnnotationId: !state.isAnnotationMode ? state.selectedAnnotationId : null,
    })),
  setSelectedAnnotationId: (id) => set({ selectedAnnotationId: id }),
  announceStatus: (message) =>
    set((state) => ({
      statusMessage: message,
      statusSeq: state.statusSeq + 1,
    })),
  clearStatusMessage: () => set({ statusMessage: '' }),
  openSupportPrompt: (headline) =>
    set((state) => ({
      supportPromptHeadline: headline,
      supportPromptSeq: state.supportPromptSeq + 1,
    })),
  closeSupportPrompt: () => set({ supportPromptHeadline: null }),
  setStageHeightPercent: (pct) => {
    const clamped = clampStageHeight(pct);
    persistStageHeight(clamped);
    set({ stageHeightPercent: clamped });
  },
  resetStageHeight: () => {
    persistStageHeight(DEFAULT_STAGE_HEIGHT_PERCENT);
    set({ stageHeightPercent: DEFAULT_STAGE_HEIGHT_PERCENT });
  },

  resetUiState: () => {
    const fresh = getInitialThemeState();
    set({
      ...fresh,
      activeTab: 'data',
      activeChartId: 'chart_1',
      isTableExpanded: false,
      isFullscreenPreview: false,
      isPasteModalOpen: false,
      isExportModalOpen: false,
      isProjectsModalOpen: false,
      isShareModalOpen: false,
      isAnnotationMode: false,
      selectedAnnotationId: null,
      statusMessage: '',
      statusSeq: 0,
      supportPromptHeadline: null,
      supportPromptSeq: 0,
      stageHeightPercent: DEFAULT_STAGE_HEIGHT_PERCENT,
      locale: 'id',
    });
    applyLocaleToDocument('id');
  },
}));
