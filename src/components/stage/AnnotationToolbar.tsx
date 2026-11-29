import { ArrowUpRight, SquareDashed, Trash2, Type, X } from 'lucide-react';
import { useProjectStore } from '@/store/useProjectStore';
import { useUiStore } from '@/store/useUiStore';
import { useT } from '@/i18n/translations';

const ANNOTATION_COLORS = ['#DC2626', '#2563EB', '#059669', '#D97706', '#0F172A'];

function newAnnId(): string {
  return `ann_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Contextual floating annotation bar shown inside The Stage when Annotation Mode is active.
 */
export function AnnotationToolbar() {
  const { t, locale } = useT();
  const isAnnotationMode = useUiStore((s) => s.isAnnotationMode);
  const selectedAnnotationId = useUiStore((s) => s.selectedAnnotationId);
  const setAnnotationMode = useUiStore((s) => s.setAnnotationMode);
  const setSelectedAnnotationId = useUiStore((s) => s.setSelectedAnnotationId);
  const announceStatus = useUiStore((s) => s.announceStatus);

  const annotations = useProjectStore((s) => s.project.annotations);
  const canvasWidth = useProjectStore((s) => s.project.canvas.width);
  const canvasHeight = useProjectStore((s) => s.project.canvas.height);
  const addAnnotation = useProjectStore((s) => s.addAnnotation);
  const updateAnnotation = useProjectStore((s) => s.updateAnnotation);
  const removeAnnotation = useProjectStore((s) => s.removeAnnotation);

  if (!isAnnotationMode) return null;

  const selected = annotations.find((a) => a.id === selectedAnnotationId) ?? null;

  const handleAddCallout = () => {
    const id = newAnnId();
    const cx = Math.round(canvasWidth * 0.45);
    const cy = Math.round(canvasHeight * 0.32);
    addAnnotation({
      id,
      type: 'callout-arrow',
      from: { x: cx - 90, y: cy - 60 },
      to: { x: cx + 40, y: cy + 50 },
      text: 'Catatan penting',
      color: '#DC2626',
    });
    setSelectedAnnotationId(id);
    announceStatus('Panah callout ditambahkan. Seret langsung di kanvas untuk memindahkan.');
  };

  const handleAddHighlight = () => {
    const id = newAnnId();
    addAnnotation({
      id,
      type: 'highlight-box',
      x: Math.round(canvasWidth * 0.32),
      y: Math.round(canvasHeight * 0.28),
      width: 220,
      height: 150,
      label: 'Area Sorotan',
      color: '#2563EB',
    });
    setSelectedAnnotationId(id);
    announceStatus('Kotak sorotan ditambahkan. Seret sudut kanan bawah untuk mengubah ukuran.');
  };

  const handleAddText = () => {
    const id = newAnnId();
    addAnnotation({
      id,
      type: 'text',
      position: { x: Math.round(canvasWidth * 0.4), y: Math.round(canvasHeight * 0.25) },
      text: 'Teks anotasi',
      fontSize: 20,
      color: '#0F172A',
    });
    setSelectedAnnotationId(id);
    announceStatus('Teks bebas ditambahkan ke kanvas');
  };

  return (
    <div
      role="region"
      aria-label="Alat anotasi kanvas"
      className="pointer-events-auto absolute bottom-2 left-1/2 z-20 flex -translate-x-1/2 flex-wrap items-center gap-1.5 rounded-xl border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)]/95 px-2.5 py-1.5 text-xs shadow-lg backdrop-blur-xs"
    >
      <button
        type="button"
        onClick={handleAddCallout}
        className="inline-flex items-center gap-1 rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-surface)] px-2 py-1 font-medium text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]"
      >
        <ArrowUpRight className="h-3.5 w-3.5 text-red-500" aria-hidden="true" />
        <span>{t.annArrow}</span>
      </button>

      <button
        type="button"
        onClick={handleAddHighlight}
        className="inline-flex items-center gap-1 rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-surface)] px-2 py-1 font-medium text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]"
      >
        <SquareDashed className="h-3.5 w-3.5 text-blue-500" aria-hidden="true" />
        <span>{t.annBox}</span>
      </button>

      <button
        type="button"
        onClick={handleAddText}
        className="inline-flex items-center gap-1 rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-surface)] px-2 py-1 font-medium text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]"
      >
        <Type className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
        <span>{t.annText}</span>
      </button>

      {selected ? (
        <>
          <span className="imd-toolbar-separator" aria-hidden="true" />
          <input
            type="text"
            aria-label="Teks anotasi terpilih"
            value={selected.type === 'highlight-box' ? (selected.label ?? '') : selected.text}
            onChange={(event) => {
              const val = event.target.value;
              if (selected.type === 'highlight-box') {
                updateAnnotation(selected.id, { label: val });
              } else {
                updateAnnotation(selected.id, { text: val });
              }
            }}
            placeholder={t.annPlaceholder}
            className="w-36 rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-surface)] px-2 py-1 text-xs text-[var(--imd-text-primary)]"
          />

          <div className="flex items-center gap-1">
            {ANNOTATION_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                aria-label={`Warna anotasi ${hex}`}
                onClick={() => updateAnnotation(selected.id, { color: hex })}
                className={`h-4 w-4 rounded-full border ${
                  selected.color === hex
                    ? 'scale-110 border-[var(--imd-text-primary)] ring-1 ring-[var(--imd-accent)]'
                    : 'border-[var(--imd-border)]'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              removeAnnotation(selected.id);
              setSelectedAnnotationId(null);
              announceStatus(locale === 'en' ? 'Annotation deleted' : 'Anotasi dihapus');
            }}
            aria-label="Hapus anotasi terpilih"
            title={locale === 'en' ? 'Delete selected annotation' : 'Hapus anotasi terpilih'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-red-500 hover:bg-red-500/15"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </>
      ) : null}

      <button
        type="button"
        onClick={() => setAnnotationMode(false)}
        aria-label="Tutup bilah anotasi"
        title={locale === 'en' ? 'Finish annotating' : 'Selesai anotasi'}
        className="ml-0.5 inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--imd-text-muted)] hover:bg-[var(--imd-bg-hover)] hover:text-[var(--imd-text-primary)]"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
