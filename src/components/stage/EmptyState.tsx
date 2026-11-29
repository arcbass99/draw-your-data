import { useLiveQuery } from 'dexie-react-hooks';
import { ClipboardPaste, Database, History, PlusSquare } from 'lucide-react';
import { isDarkHexColor, type CanvasBackground, type ProjectSchema } from '@/types/project';
import { isIndexedDbAvailable, listSavedProjects } from '@/store/db';

export interface EmptyStateProps {
  canvasBackground: CanvasBackground;
  onLoadSample: () => void;
  onOpenPaste: () => void;
  onStartFromScratch: () => void;
  onResumeProject: (project: ProjectSchema) => void;
}

/**
 * Compact, non-clipping Interactive Empty State rendered inside the floating 16:9 canvas.
 * Adapts strictly to the Canvas background color (NOT the App UI Dark/Light mode).
 */
export function EmptyState({
  canvasBackground,
  onLoadSample,
  onOpenPaste,
  onStartFromScratch,
  onResumeProject,
}: EmptyStateProps) {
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

  const headingColor = isDarkCanvas ? 'text-slate-50' : 'text-slate-900';
  const subColor = isDarkCanvas ? 'text-slate-300' : 'text-slate-600';
  const mutedColor = isDarkCanvas ? 'text-slate-400' : 'text-slate-500';
  const cardSurface = isDarkCanvas
    ? 'border-slate-700/90 bg-slate-800/85 hover:border-blue-400 hover:bg-slate-800 text-slate-100'
    : 'border-slate-200 bg-white/95 hover:border-blue-500 hover:bg-blue-50/50 text-slate-900';
  const iconWrap = isDarkCanvas
    ? 'bg-slate-700/80 text-blue-300'
    : 'bg-blue-50 text-blue-600';

  return (
    <div className="flex h-full w-full flex-col items-center justify-center overflow-y-auto px-4 py-3 text-center sm:px-6 sm:py-4">
      <div className="my-auto flex w-full max-w-xl flex-col items-center">
        <h2 className={`text-sm font-bold tracking-tight sm:text-base lg:text-lg ${headingColor}`}>
          Mulai Visualisasi Data Anda
        </h2>
        <p className={`mt-0.5 text-[11px] sm:text-xs ${subColor}`}>
          Berjalan 100% di browser. Pilih salah satu cara cepat di bawah ini.
        </p>

        <div className="mt-3 grid w-full grid-cols-3 gap-2 sm:mt-4 sm:gap-3">
          <button
            type="button"
            onClick={onLoadSample}
            className={`group flex flex-col items-center justify-center rounded-lg border px-2 py-2.5 text-center shadow-2xs transition-colors sm:px-3 sm:py-3 ${cardSurface}`}
          >
            <span
              className={`mb-1.5 inline-flex h-8 w-8 items-center justify-center rounded-md ${iconWrap}`}
            >
              <Database className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-xs font-semibold leading-tight">Data Contoh</span>
            <span className={`mt-0.5 hidden text-[10px] leading-tight sm:block ${mutedColor}`}>
              Dataset siap pakai
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenPaste}
            className={`group flex flex-col items-center justify-center rounded-lg border px-2 py-2.5 text-center shadow-2xs transition-colors sm:px-3 sm:py-3 ${cardSurface}`}
          >
            <span
              className={`mb-1.5 inline-flex h-8 w-8 items-center justify-center rounded-md ${iconWrap}`}
            >
              <ClipboardPaste className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-xs font-semibold leading-tight">Paste Data</span>
            <span className={`mt-0.5 hidden text-[10px] leading-tight sm:block ${mutedColor}`}>
              Excel / Sheets / CSV
            </span>
          </button>

          <button
            type="button"
            onClick={onStartFromScratch}
            className={`group flex flex-col items-center justify-center rounded-lg border px-2 py-2.5 text-center shadow-2xs transition-colors sm:px-3 sm:py-3 ${cardSurface}`}
          >
            <span
              className={`mb-1.5 inline-flex h-8 w-8 items-center justify-center rounded-md ${iconWrap}`}
            >
              <PlusSquare className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-xs font-semibold leading-tight">Mulai dari Nol</span>
            <span className={`mt-0.5 hidden text-[10px] leading-tight sm:block ${mutedColor}`}>
              Tabel kosong X &amp; Y
            </span>
          </button>
        </div>

        {latestSaved ? (
          <button
            type="button"
            onClick={() => onResumeProject(latestSaved.project)}
            className={`mt-2.5 inline-flex max-w-full items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition-colors ${
              isDarkCanvas
                ? 'border-slate-700 bg-slate-800/70 text-blue-300 hover:border-blue-400'
                : 'border-slate-200 bg-slate-50 text-blue-700 hover:border-blue-400 hover:bg-blue-50'
            }`}
          >
            <History className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="truncate">
              Lanjutkan terakhir: <strong>{latestSaved.name}</strong>
            </span>
          </button>
        ) : null}
      </div>
    </div>
  );
}
