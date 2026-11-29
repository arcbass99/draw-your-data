import { useEffect } from 'react';
import { X } from 'lucide-react';
import { useUiStore } from '@/store/useUiStore';
import { useT } from '@/i18n/translations';

/**
 * Lightweight, non-intrusive visual toast driven automatically by `announceStatus`.
 * Rendered outside `#imd-export-root` so it never appears in exported images or PDFs.
 */
export function ToastNotification() {
  const { t } = useT();
  const statusMessage = useUiStore((s) => s.statusMessage);
  const statusSeq = useUiStore((s) => s.statusSeq);
  const clearStatusMessage = useUiStore((s) => s.clearStatusMessage);

  useEffect(() => {
    if (!statusMessage) return;
    const timer = window.setTimeout(() => {
      clearStatusMessage();
    }, 2800);
    return () => window.clearTimeout(timer);
  }, [statusMessage, statusSeq, clearStatusMessage]);

  if (!statusMessage) return null;

  return (
    <div
      data-toast-notification="true"
      className="pointer-events-auto fixed right-4 bottom-4 z-50 flex max-w-sm items-center gap-2 rounded-lg border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)]/95 px-3 py-2 text-xs font-medium text-[var(--imd-text-primary)] shadow-lg backdrop-blur-xs"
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
  );
}
