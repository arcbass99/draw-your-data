import { useProjectStore } from '@/store/useProjectStore';
import { useUiStore } from '@/store/useUiStore';

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    return true;
  }
  return target.isContentEditable;
}

/**
 * Registers global keyboard shortcuts for Draw Your Data:
 * - Ctrl/Cmd + Z: Undo (project state only; never mutates UI store)
 * - Ctrl/Cmd + Y or Ctrl/Cmd + Shift + Z: Redo
 * - Escape: Exit fullscreen preview (when no native modal <dialog> is open)
 */
export function registerGlobalShortcuts(): () => void {
  const handleKeyDown = (event: KeyboardEvent) => {
    const isMod = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();

    if (event.key === 'Escape') {
      const hasOpenModal = document.querySelector('dialog[open]') !== null;
      if (hasOpenModal) return;
      const ui = useUiStore.getState();
      if (ui.selectedAnnotationId) {
        ui.setSelectedAnnotationId(null);
        return;
      }
      if (ui.isAnnotationMode) {
        ui.setAnnotationMode(false);
        ui.announceStatus('Mode anotasi ditutup');
        return;
      }
      if (ui.isFullscreenPreview) {
        ui.setFullscreenPreview(false);
        ui.announceStatus('Keluar dari mode pratinjau layar penuh');
      }
      return;
    }

    // Do not hijack native text undo/delete inside active text fields/textareas
    if (isEditableElement(event.target)) {
      return;
    }

    if (event.key === 'Delete' || event.key === 'Backspace') {
      const ui = useUiStore.getState();
      if (ui.isAnnotationMode && ui.selectedAnnotationId) {
        event.preventDefault();
        useProjectStore.getState().removeAnnotation(ui.selectedAnnotationId);
        ui.setSelectedAnnotationId(null);
        ui.announceStatus('Anotasi terpilih dihapus');
      }
      return;
    }

    if (isMod && key === 'z' && !event.shiftKey) {
      const temporal = useProjectStore.temporal.getState();
      if (temporal.pastStates.length > 0) {
        event.preventDefault();
        temporal.undo();
        useUiStore.getState().announceStatus('Perubahan diurungkan');
      }
      return;
    }

    if ((isMod && key === 'y') || (isMod && event.shiftKey && key === 'z')) {
      const temporal = useProjectStore.temporal.getState();
      if (temporal.futureStates.length > 0) {
        event.preventDefault();
        temporal.redo();
        useUiStore.getState().announceStatus('Perubahan diulangi');
      }
      return;
    }

    if (isMod && key === 'e') {
      const { hasStarted, project } = useProjectStore.getState();
      if (hasStarted || project.dataset.rows.length > 0) {
        event.preventDefault();
        useUiStore.getState().setExportModalOpen(true);
      }
    }
  };

  window.addEventListener('keydown', handleKeyDown);
  return () => {
    window.removeEventListener('keydown', handleKeyDown);
  };
}
