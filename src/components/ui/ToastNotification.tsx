import { useEffect } from 'react';
import { CheckCircle2, Coffee, ExternalLink, X } from 'lucide-react';
import { useUiStore } from '@/store/useUiStore';
import { useT } from '@/i18n/translations';

const TRAKTEER_URL = 'https://trakteer.id/nafisalfa';

/**
 * Lightweight, non-intrusive visual toast + post-copy developer support popup.
 * Rendered outside `#imd-export-root` so it never appears in exported images or PDFs.
 */
export function ToastNotification() {
  const { t } = useT();
  const statusMessage = useUiStore((s) => s.statusMessage);
  const statusSeq = useUiStore((s) => s.statusSeq);
  const clearStatusMessage = useUiStore((s) => s.clearStatusMessage);

  const supportPromptHeadline = useUiStore((s) => s.supportPromptHeadline);
  const supportPromptSeq = useUiStore((s) => s.supportPromptSeq);
  const closeSupportPrompt = useUiStore((s) => s.closeSupportPrompt);

  useEffect(() => {
    if (!statusMessage) return;
    const timer = window.setTimeout(() => {
      clearStatusMessage();
    }, 2800);
    return () => window.clearTimeout(timer);
  }, [statusMessage, statusSeq, clearStatusMessage]);

  useEffect(() => {
    if (!supportPromptHeadline) return;
    const timer = window.setTimeout(() => {
      closeSupportPrompt();
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [supportPromptHeadline, supportPromptSeq, closeSupportPrompt]);

  if (!statusMessage && !supportPromptHeadline) return null;

  return (
    <div className="pointer-events-none fixed right-4 bottom-4 z-50 flex flex-col items-end gap-2">
      {supportPromptHeadline ? (
        <div
          data-support-popup="true"
          className="pointer-events-auto flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2.5 rounded-xl border border-amber-500/40 bg-[var(--imd-bg-elevated)]/98 p-3.5 shadow-xl backdrop-blur-xs"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{supportPromptHeadline}</span>
            </div>
            <button
              type="button"
              onClick={closeSupportPrompt}
              aria-label={t.closeNotification}
              className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-[var(--imd-text-muted)] hover:bg-[var(--imd-bg-hover)] hover:text-[var(--imd-text-primary)]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <p className="text-xs leading-relaxed text-[var(--imd-text-secondary)]">
            {t.copySupportPopupBody}
          </p>

          <div className="flex items-center justify-end gap-2">
            <a
              href={TRAKTEER_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--imd-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--imd-accent-text)] transition-colors hover:bg-[var(--imd-accent-hover)]"
            >
              <Coffee className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.postDownloadSupportCta}</span>
              <ExternalLink className="h-3 w-3 opacity-85" aria-hidden="true" />
            </a>
          </div>
        </div>
      ) : statusMessage ? (
        <div
          data-toast-notification="true"
          className="pointer-events-auto flex max-w-sm items-center gap-2 rounded-lg border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)]/95 px-3 py-2 text-xs font-medium text-[var(--imd-text-primary)] shadow-lg backdrop-blur-xs"
        >
          <span
            className="h-2 w-2 shrink-0 rounded-full bg-[var(--imd-accent)]"
            aria-hidden="true"
          />
          <span className="min-w-0 flex-1 leading-snug">{statusMessage}</span>
          <button
            type="button"
            onClick={clearStatusMessage}
            aria-label={t.closeNotification}
            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-[var(--imd-text-muted)] hover:bg-[var(--imd-bg-hover)] hover:text-[var(--imd-text-primary)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
