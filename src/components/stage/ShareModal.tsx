import { useMemo, useState } from 'react';
import { AlertTriangle, Check, Copy, Download, Link2 } from 'lucide-react';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { useProjectStore } from '@/store/useProjectStore';
import { useUiStore } from '@/store/useUiStore';
import { encodeProjectToShareUrl } from '@/store/urlShare';
import { exportProjectFile } from '@/store/projectFiles';
import { useT } from '@/i18n/translations';

export function ShareModal() {
  const { t, locale } = useT();
  const open = useUiStore((s) => s.isShareModalOpen);
  const setShareModalOpen = useUiStore((s) => s.setShareModalOpen);
  const announceStatus = useUiStore((s) => s.announceStatus);
  const project = useProjectStore((s) => s.project);

  const [copied, setCopied] = useState(false);
  const [copyErr, setCopyErr] = useState<string | null>(null);

  const encoded = useMemo(
    () => (open ? encodeProjectToShareUrl(project) : null),
    [open, project],
  );

  const handleClose = () => {
    setCopied(false);
    setCopyErr(null);
    setShareModalOpen(false);
  };

  const handleCopyUrl = async () => {
    if (!encoded || !encoded.ok) return;
    setCopyErr(null);
    try {
      await navigator.clipboard.writeText(encoded.url);
      setCopied(true);
      announceStatus('Tautan berbagi berhasil disalin ke clipboard');
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopyErr('Gagal menyalin otomatis. Silakan salin tautan secara manual dari kotak di atas.');
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={handleClose}
      title={t.shareModalTitle}
      description={t.shareModalDesc}
    >
      <div className="flex flex-col gap-3.5">
        {encoded && encoded.ok ? (
          <>
            <div className="flex items-center justify-between text-xs text-[var(--imd-text-secondary)]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--imd-text-primary)]">
                <Link2 className="h-3.5 w-3.5 text-[var(--imd-accent)]" aria-hidden="true" />
                {t.shareLinkReady}
              </span>
              <span className="font-mono text-[11px] text-[var(--imd-text-muted)]">
                {encoded.hashLength.toLocaleString(locale === 'en' ? 'en-US' : 'id-ID')} /{' '}
                {encoded.limit.toLocaleString(locale === 'en' ? 'en-US' : 'id-ID')}{' '}
                {locale === 'en' ? 'chars' : 'karakter'}
              </span>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                aria-label="Tautan berbagi proyek"
                value={encoded.url}
                onFocus={(event) => event.currentTarget.select()}
                className="min-w-0 flex-1 rounded-lg border border-[var(--imd-border)] bg-[var(--imd-bg-surface)] px-3 py-2 font-mono text-xs text-[var(--imd-text-primary)]"
              />
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[var(--imd-accent)] px-3.5 py-2 text-xs font-semibold text-[var(--imd-accent-text)] hover:bg-[var(--imd-accent-hover)]"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{copied ? t.copiedText : t.copyLinkBtn}</span>
              </button>
            </div>

            {copyErr ? (
              <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                {copyErr}
              </p>
            ) : null}

            <p className="text-[11px] text-[var(--imd-text-muted)]">{t.shareHint}</p>
          </>
        ) : encoded ? (
          <div className="flex flex-col gap-3 rounded-lg border border-amber-500/50 bg-amber-500/10 p-3.5">
            <div className="flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>{encoded.reason}</p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => {
                  const filename = exportProjectFile(project);
                  announceStatus(
                    locale === 'en'
                      ? `File ${filename} downloaded for sharing`
                      : `Berkas ${filename} diunduh untuk dibagikan`,
                  );
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--imd-accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--imd-accent-text)] hover:bg-[var(--imd-accent-hover)]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                {t.downloadImdBtn}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </ModalDialog>
  );
}
