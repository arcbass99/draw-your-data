import { useLiveQuery } from 'dexie-react-hooks';
import { ClipboardPaste, Database, History, PlusSquare, Sparkles } from 'lucide-react';
import { isDarkHexColor, type CanvasBackground, type ProjectSchema } from '@/types/project';
import { STUDIO_TEMPLATES, type StudioTemplateId } from '@/presets/templates';
import { isIndexedDbAvailable, listSavedProjects } from '@/store/db';
import { useT } from '@/i18n/translations';

export interface EmptyStateProps {
  canvasBackground: CanvasBackground;
  onLoadSample: () => void;
  onLoadTemplate: (templateId: StudioTemplateId) => void;
  onOpenPaste: () => void;
  onStartFromScratch: () => void;
  onResumeProject: (project: ProjectSchema) => void;
}

function TemplateMiniSvg({ id }: { id: StudioTemplateId }) {
  if (id === 'academic-journal') {
    return (
      <svg viewBox="0 0 64 34" className="h-7 w-12 shrink-0 rounded border border-slate-200 bg-white" aria-hidden="true">
        <line x1="8" y1="28" x2="58" y2="28" stroke="#94a3b8" strokeWidth="1.2" />
        <line x1="8" y1="6" x2="8" y2="28" stroke="#94a3b8" strokeWidth="1.2" />
        <polyline points="12,24 26,18 40,13 54,8" fill="none" stroke="#1e293b" strokeWidth="1.8" />
        <polyline points="12,26 26,22 40,19 54,15" fill="none" stroke="#2558f5" strokeWidth="1.8" />
        <line x1="26" y1="15" x2="26" y2="21" stroke="#1e293b" strokeWidth="1.2" />
        <line x1="40" y1="10" x2="40" y2="16" stroke="#1e293b" strokeWidth="1.2" />
        <line x1="54" y1="5" x2="54" y2="11" stroke="#1e293b" strokeWidth="1.2" />
      </svg>
    );
  }
  if (id === 'dark-pitch-slide') {
    return (
      <svg viewBox="0 0 64 34" className="h-7 w-12 shrink-0 rounded border border-slate-700 bg-slate-900" aria-hidden="true">
        <rect x="9" y="18" width="9" height="10" rx="1.5" fill="#60a5fa" fillOpacity="0.3" />
        <rect x="22" y="14" width="9" height="14" rx="1.5" fill="#60a5fa" fillOpacity="0.3" />
        <rect x="35" y="12" width="9" height="16" rx="1.5" fill="#60a5fa" fillOpacity="0.3" />
        <rect x="48" y="6" width="9" height="22" rx="1.5" fill="#60a5fa" />
      </svg>
    );
  }
  if (id === 'social-portrait') {
    return (
      <svg viewBox="0 0 64 34" className="h-7 w-12 shrink-0 rounded border border-slate-200 bg-white" aria-hidden="true">
        <circle cx="32" cy="17" r="10" fill="none" stroke="#e2e8f0" strokeWidth="4.5" />
        <circle
          cx="32"
          cy="17"
          r="10"
          fill="none"
          stroke="#2558f5"
          strokeWidth="4.5"
          strokeDasharray="36 63"
          transform="rotate(-90 32 17)"
        />
        <circle
          cx="32"
          cy="17"
          r="10"
          fill="none"
          stroke="#f97316"
          strokeWidth="4.5"
          strokeDasharray="16 63"
          strokeDashoffset="-38"
          transform="rotate(-90 32 17)"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 34" className="h-7 w-12 shrink-0 rounded border border-slate-200 bg-white" aria-hidden="true">
      <line x1="8" y1="29" x2="58" y2="29" stroke="#94a3b8" strokeWidth="1.2" />
      <rect x="12" y="21" width="9" height="8" rx="1" fill="#64748b" />
      <rect x="27" y="16" width="9" height="13" rx="1" fill="#3b82f6" />
      <rect x="42" y="10" width="9" height="19" rx="1" fill="#2558f5" />
      <path d="M 16 10 L 16 7 L 46 7 L 46 10" fill="none" stroke="#0f172a" strokeWidth="1.3" />
      <text x="31" y="6" textAnchor="middle" fill="#0f172a" fontSize="6" fontWeight="700">
        ***
      </text>
    </svg>
  );
}

/**
 * Refined Precision Studio Empty State with 3 primary quick-start triggers
 * and a compact 4-card visual Template Gallery. Adapts strictly to Canvas background.
 */
export function EmptyState({
  canvasBackground,
  onLoadSample,
  onLoadTemplate,
  onOpenPaste,
  onStartFromScratch,
  onResumeProject,
}: EmptyStateProps) {
  const { t, locale } = useT();
  const latestSaved = useLiveQuery(
    async () => {
      if (!isIndexedDbAvailable()) return null;
      const list = await listSavedProjects();
      return list[0] ?? null;
    },
    [],
    null,
  );

  const isDarkCanvas =
    canvasBackground.type === 'solid' && isDarkHexColor(canvasBackground.color);

  const headingColor = isDarkCanvas ? 'text-slate-50' : 'text-slate-950';
  const subColor = isDarkCanvas ? 'text-slate-300' : 'text-slate-600';
  const mutedColor = isDarkCanvas ? 'text-slate-400' : 'text-slate-500';
  const cardSurface = isDarkCanvas
    ? 'border-slate-700/80 bg-slate-800/80 hover:border-blue-400 hover:bg-slate-800 text-slate-100'
    : 'border-slate-200/90 bg-white hover:border-[#2558f5]/60 hover:bg-[#eaf1ff]/45 text-slate-900';
  const tplSurface = isDarkCanvas
    ? 'border-slate-700/75 bg-slate-800/60 hover:border-blue-400 hover:bg-slate-800 text-slate-100'
    : 'border-slate-200/85 bg-slate-50/70 hover:border-[#2558f5]/60 hover:bg-white text-slate-900';
  const iconWrap = isDarkCanvas
    ? 'bg-slate-700/80 text-blue-300'
    : 'bg-[#eaf1ff] text-[#2558f5]';

  return (
    <div className="flex h-full w-full flex-col items-center justify-center overflow-y-auto px-4 py-2.5 text-center sm:px-6">
      <div className="my-auto flex w-full max-w-2xl flex-col items-center">
        <h2 className={`text-sm font-bold tracking-tight sm:text-base lg:text-lg ${headingColor}`}>
          {t.emptyHeading}
        </h2>
        <p className={`mt-0.5 text-[11px] sm:text-xs ${subColor}`}>{t.emptySubheading}</p>

        {/* Primary 3 Quick-Start Triggers */}
        <div className="mt-2.5 grid w-full grid-cols-3 gap-2 sm:mt-3 sm:gap-2.5">
          <button
            type="button"
            onClick={onLoadSample}
            className={`group flex items-center justify-center gap-2 rounded-xl border px-2.5 py-2 text-left shadow-2xs transition-all sm:px-3 sm:py-2.5 ${cardSurface}`}
          >
            <span
              className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${iconWrap}`}
            >
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-xs font-semibold leading-tight">
                {t.sampleCardTitle}
              </span>
              <span className={`hidden truncate text-[10px] leading-tight sm:block ${mutedColor}`}>
                {t.sampleCardSub}
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenPaste}
            className={`group flex items-center justify-center gap-2 rounded-xl border px-2.5 py-2 text-left shadow-2xs transition-all sm:px-3 sm:py-2.5 ${cardSurface}`}
          >
            <span
              className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${iconWrap}`}
            >
              <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-xs font-semibold leading-tight">
                {t.pasteCardTitle}
              </span>
              <span className={`hidden truncate text-[10px] leading-tight sm:block ${mutedColor}`}>
                {t.pasteCardSub}
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={onStartFromScratch}
            className={`group flex items-center justify-center gap-2 rounded-xl border px-2.5 py-2 text-left shadow-2xs transition-all sm:px-3 sm:py-2.5 ${cardSurface}`}
          >
            <span
              className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${iconWrap}`}
            >
              <PlusSquare className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-xs font-semibold leading-tight">
                {t.scratchCardTitle}
              </span>
              <span className={`hidden truncate text-[10px] leading-tight sm:block ${mutedColor}`}>
                {t.scratchCardSub}
              </span>
            </span>
          </button>
        </div>

        {/* Visual Template Gallery (4 Compact Mini-SVG Cards) */}
        <div className="mt-2.5 w-full sm:mt-3">
          <div className={`mb-1.5 flex items-center justify-center gap-1 text-[10px] font-semibold uppercase tracking-wider ${mutedColor}`}>
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            <span>{locale === 'en' ? '1-Click Studio Templates' : 'Template Studio 1-Klik'}</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 sm:gap-2">
            {STUDIO_TEMPLATES.map((tpl) => {
              const title = locale === 'en' ? tpl.labelEn : tpl.labelId;
              const tag = locale === 'en' ? tpl.tagEn : tpl.tagId;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  data-studio-template={tpl.id}
                  onClick={() => onLoadTemplate(tpl.id)}
                  className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-1.5 text-center transition-all ${tplSurface}`}
                >
                  <TemplateMiniSvg id={tpl.id} />
                  <span className="w-full truncate text-[11px] font-semibold leading-tight">
                    {title}
                  </span>
                  <span className={`hidden w-full truncate text-[9.5px] leading-tight sm:block ${mutedColor}`}>
                    {tag}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {latestSaved ? (
          <button
            type="button"
            onClick={() => onResumeProject(latestSaved.project)}
            className={`mt-2 inline-flex max-w-full items-center gap-1.5 rounded-full border px-3 py-0.5 text-[11px] font-medium transition-colors ${
              isDarkCanvas
                ? 'border-slate-700 bg-slate-800/70 text-blue-300 hover:border-blue-400'
                : 'border-slate-200 bg-slate-50 text-[#2558f5] hover:border-[#2558f5]/60 hover:bg-[#eaf1ff]'
            }`}
          >
            <History className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {t.resumeRecent} <strong>{latestSaved.name}</strong>
            </span>
          </button>
        ) : null}
      </div>
    </div>
  );
}
