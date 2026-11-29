import { useRef, useState, type ChangeEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Download,
  FilePlus2,
  FolderOpen,
  Palette,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { useProjectStore } from '@/store/useProjectStore';
import { useUiStore } from '@/store/useUiStore';
import {
  deleteSavedProject,
  isIndexedDbAvailable,
  listSavedProjects,
  saveProjectToDb,
} from '@/store/db';
import {
  exportProjectFile,
  exportThemeTemplateFile,
  parseProjectFileText,
  parseThemeTemplateText,
} from '@/store/projectFiles';
import { useT } from '@/i18n/translations';

export function ProjectsModal() {
  const { t, locale } = useT();
  const open = useUiStore((s) => s.isProjectsModalOpen);
  const setProjectsModalOpen = useUiStore((s) => s.setProjectsModalOpen);
  const setActiveChartId = useUiStore((s) => s.setActiveChartId);
  const announceStatus = useUiStore((s) => s.announceStatus);

  const project = useProjectStore((s) => s.project);
  const hasStarted = useProjectStore((s) => s.hasStarted);
  const setProjectName = useProjectStore((s) => s.setProjectName);
  const loadProject = useProjectStore((s) => s.loadProject);
  const createNewProject = useProjectStore((s) => s.createNewProject);
  const applyThemeTemplate = useProjectStore((s) => s.applyThemeTemplate);

  const projectFileInputRef = useRef<HTMLInputElement | null>(null);
  const themeFileInputRef = useRef<HTMLInputElement | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const savedProjects = useLiveQuery(
    () => (open && isIndexedDbAvailable() ? listSavedProjects() : []),
    [open],
    [],
  );

  const handleClose = () => {
    setFeedback(null);
    setProjectsModalOpen(false);
  };

  const handleSaveNow = async () => {
    const ok = await saveProjectToDb(project);
    if (ok) {
      setFeedback({ kind: 'ok', text: `Proyek "${project.meta.name}" tersimpan lokal di browser.` });
      announceStatus('Proyek tersimpan lokal di IndexedDB');
    } else {
      setFeedback({ kind: 'err', text: 'IndexedDB tidak tersedia di mode browser ini. Gunakan Ekspor .imd.' });
    }
  };

  const handleNewProject = async () => {
    if (hasStarted) {
      await saveProjectToDb(project);
    }
    createNewProject();
    setActiveChartId('chart_1');
    setFeedback(null);
    setProjectsModalOpen(false);
    announceStatus('Proyek baru dibuat. Proyek sebelumnya tetap tersimpan di browser.');
  };

  const handleImportProjectFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseProjectFileText(text);
      loadProject(parsed);
      setActiveChartId(parsed.charts[0]?.id ?? 'chart_1');
      await saveProjectToDb(parsed);
      setFeedback(null);
      setProjectsModalOpen(false);
      announceStatus(`Proyek "${parsed.meta.name}" berhasil diimpor`);
    } catch (error) {
      setFeedback({
        kind: 'err',
        text: error instanceof Error ? error.message : 'Gagal mengimpor berkas proyek.',
      });
    }
  };

  const handleImportThemeFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const template = parseThemeTemplateText(text);
      applyThemeTemplate(template);
      setFeedback({
        kind: 'ok',
        text: `Tema "${template.name}" diterapkan tanpa mengubah data atau anotasi.`,
      });
      announceStatus(`Template tema ${template.name} berhasil diterapkan`);
    } catch (error) {
      setFeedback({
        kind: 'err',
        text: error instanceof Error ? error.message : 'Gagal mengimpor template tema.',
      });
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={handleClose}
      title={t.projectsModalTitle}
      description={t.projectsModalDesc}
      size="lg"
    >
      <div className="flex flex-col gap-4">
        <input
          ref={projectFileInputRef}
          type="file"
          accept=".imd,.json"
          onChange={handleImportProjectFile}
          className="sr-only"
          aria-label="Impor berkas proyek .imd atau .json"
        />
        <input
          ref={themeFileInputRef}
          type="file"
          accept=".json"
          onChange={handleImportThemeFile}
          className="sr-only"
          aria-label="Impor berkas template tema .json"
        />

        {/* Active Project Controls */}
        <div className="flex flex-wrap items-end justify-between gap-2.5 rounded-lg border border-[var(--imd-border-subtle)] bg-[var(--imd-bg-surface)] p-3">
          <label className="flex min-w-[200px] flex-1 flex-col gap-1 text-xs text-[var(--imd-text-secondary)]">
            <span className="font-semibold text-[var(--imd-text-primary)]">
              {t.activeProjectName}
            </span>
            <input
              type="text"
              value={project.meta.name}
              onChange={(event) => setProjectName(event.target.value)}
              className="rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--imd-text-primary)]"
            />
          </label>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleSaveNow}
              className="inline-flex items-center gap-1.5 rounded-md bg-[var(--imd-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--imd-accent-text)] hover:bg-[var(--imd-accent-hover)]"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              {t.saveBtn}
            </button>

            <button
              type="button"
              onClick={handleNewProject}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]"
            >
              <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
              {t.newProjectBtn}
            </button>
          </div>
        </div>

        {/* Portable .imd Project & .json Theme Template Import/Export */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div className="flex flex-col gap-2 rounded-lg border border-[var(--imd-border-subtle)] bg-[var(--imd-bg-surface)] p-3">
            <h2 className="text-xs font-semibold text-[var(--imd-text-primary)]">
              {t.portableProjectTitle}
            </h2>
            <p className="text-[11px] text-[var(--imd-text-muted)]">{t.portableProjectDesc}</p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const filename = exportProjectFile(project);
                  setFeedback({
                    kind: 'ok',
                    text:
                      locale === 'en'
                        ? `File ${filename} downloaded.`
                        : `Berkas ${filename} berhasil diunduh.`,
                  });
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                {t.exportImdBtn}
              </button>
              <button
                type="button"
                onClick={() => projectFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                {t.importImdBtn}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2 rounded-lg border border-[var(--imd-border-subtle)] bg-[var(--imd-bg-surface)] p-3">
            <h2 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--imd-text-primary)]">
              <Palette className="h-3.5 w-3.5 text-[var(--imd-accent)]" aria-hidden="true" />
              {t.themeTemplateTitle}
            </h2>
            <p className="text-[11px] text-[var(--imd-text-muted)]">{t.themeTemplateDesc}</p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const filename = exportThemeTemplateFile(project);
                  setFeedback({
                    kind: 'ok',
                    text:
                      locale === 'en'
                        ? `Theme template ${filename} downloaded.`
                        : `Template tema ${filename} berhasil diunduh.`,
                  });
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                {t.exportThemeBtn}
              </button>
              <button
                type="button"
                onClick={() => themeFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                {t.applyThemeBtn}
              </button>
            </div>
          </div>
        </div>

        {feedback ? (
          <p
            role={feedback.kind === 'err' ? 'alert' : 'status'}
            className={`text-xs font-medium ${
              feedback.kind === 'err'
                ? 'text-red-600 dark:text-red-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {feedback.text}
          </p>
        ) : null}

        {/* Saved IndexedDB Projects List */}
        <div>
          <h2 className="mb-2 text-xs font-semibold text-[var(--imd-text-primary)]">
            {t.savedProjectsHeading} ({savedProjects?.length ?? 0})
          </h2>

          {!savedProjects || savedProjects.length === 0 ? (
            <p className="rounded-lg border border-dashed border-[var(--imd-border)] p-4 text-center text-xs text-[var(--imd-text-muted)]">
              {t.noSavedProjects}
            </p>
          ) : (
            <ul className="flex max-h-52 flex-col gap-1.5 overflow-y-auto pr-1">
              {savedProjects.map((record) => {
                const isCurrent = record.id === project.meta.id;
                return (
                  <li
                    key={record.id}
                    className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-xs ${
                      isCurrent
                        ? 'border-[var(--imd-accent)] bg-[var(--imd-bg-active)]/40'
                        : 'border-[var(--imd-border-subtle)] bg-[var(--imd-bg-surface)]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 font-semibold text-[var(--imd-text-primary)]">
                        <span className="truncate">{record.name}</span>
                        {isCurrent ? (
                          <span className="rounded bg-[var(--imd-accent)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--imd-accent-text)]">
                            {t.activeBadge}
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[var(--imd-text-muted)]">
                        {record.project.dataset.rows.length}{' '}
                        {locale === 'en' ? 'rows' : 'baris'} · {record.project.charts.length}{' '}
                        {locale === 'en' ? 'charts' : 'grafik'} ·{' '}
                        {locale === 'en' ? 'Updated ' : 'Diubah '}
                        {new Date(record.updatedAt).toLocaleString(
                          locale === 'en' ? 'en-US' : 'id-ID',
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {!isCurrent ? (
                        <button
                          type="button"
                          onClick={() => {
                            loadProject(record.project);
                            setActiveChartId(record.project.charts[0]?.id ?? 'chart_1');
                            setProjectsModalOpen(false);
                            announceStatus(
                              locale === 'en'
                                ? `Project "${record.name}" opened`
                                : `Proyek "${record.name}" dibuka`,
                            );
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-[var(--imd-border)] bg-[var(--imd-bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--imd-text-primary)] hover:bg-[var(--imd-bg-hover)]"
                        >
                          <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                          {t.openBtn}
                        </button>
                      ) : null}

                      <button
                        type="button"
                        onClick={async () => {
                          await deleteSavedProject(record.id);
                          announceStatus(`Proyek "${record.name}" dihapus dari penyimpanan lokal`);
                        }}
                        aria-label={`Hapus proyek ${record.name}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--imd-text-muted)] hover:bg-red-500/15 hover:text-red-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </ModalDialog>
  );
}
