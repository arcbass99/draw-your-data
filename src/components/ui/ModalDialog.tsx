import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  size?: 'md' | 'lg';
  children: ReactNode;
}

/**
 * Accessible modal built on the native `<dialog>` element (`showModal()` + `closedby="any"`).
 * Includes the pointer-position fallback for browsers that do not yet support `closedby`.
 */
export function ModalDialog({
  open,
  onClose,
  title,
  description,
  size = 'md',
  children,
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    } else if (!open && dialog.open) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };

    dialog.addEventListener('close', handleClose);

    // Light-dismiss fallback when native `closedBy` is unsupported (e.g., Safari)
    let cleanupFallback: (() => void) | undefined;
    if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (event: PointerEvent): boolean => {
        const rect = dialog.getBoundingClientRect();
        return (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        );
      };

      const onPointerDown = (event: PointerEvent) => {
        pressedOutside = isOutside(event);
      };

      const onPointerUp = (event: PointerEvent) => {
        if (pressedOutside && isOutside(event) && dialog.open) {
          dialog.close();
        }
        pressedOutside = false;
      };

      dialog.addEventListener('pointerdown', onPointerDown);
      dialog.addEventListener('pointerup', onPointerUp);
      cleanupFallback = () => {
        dialog.removeEventListener('pointerdown', onPointerDown);
        dialog.removeEventListener('pointerup', onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      cleanupFallback?.();
    };
  }, [onClose]);

  const widthClass = size === 'lg' ? 'w-[min(92vw,60rem)]' : 'w-[min(92vw,38rem)]';

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      className={`imd-dialog ${widthClass}`}
    >
      <div className="flex items-start justify-between gap-4 border-b border-[var(--imd-border-subtle)] px-5 py-4">
        <div>
          <h1 id={titleId} className="text-base font-semibold text-[var(--imd-text-primary)]">
            {title}
          </h1>
          {description ? (
            <p id={descId} className="mt-1 text-xs text-[var(--imd-text-secondary)]">
              {description}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Tutup dialog"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[var(--imd-text-secondary)] hover:bg-[var(--imd-bg-hover)] hover:text-[var(--imd-text-primary)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-5">{children}</div>
    </dialog>
  );
}
