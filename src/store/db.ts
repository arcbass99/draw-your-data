import Dexie, { type EntityTable } from 'dexie';
import type { ProjectSchema } from '@/types/project';

export interface StoredProjectRecord {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  project: ProjectSchema;
}

class DrawYourDataDB extends Dexie {
  projects!: EntityTable<StoredProjectRecord, 'id'>;

  constructor() {
    super('DrawYourDataDB');
    this.version(1).stores({
      projects: '&id, updatedAt, name',
    });
  }
}

export function isIndexedDbAvailable(): boolean {
  return typeof indexedDB !== 'undefined';
}

let dbInstance: DrawYourDataDB | null = null;

export function getProjectsDb(): DrawYourDataDB | null {
  if (!isIndexedDbAvailable()) return null;
  if (!dbInstance) {
    dbInstance = new DrawYourDataDB();
  }
  return dbInstance;
}

/**
 * Persists a project locally in IndexedDB keyed by `project.meta.id`.
 * Never overwrites other saved projects.
 */
export async function saveProjectToDb(project: ProjectSchema): Promise<boolean> {
  const db = getProjectsDb();
  if (!db) return false;
  try {
    const record: StoredProjectRecord = {
      id: project.meta.id,
      name: project.meta.name || 'Proyek Tanpa Judul',
      createdAt: project.meta.createdAt,
      updatedAt: project.meta.updatedAt,
      project,
    };
    await db.projects.put(record);
    return true;
  } catch {
    return false;
  }
}

export async function listSavedProjects(): Promise<StoredProjectRecord[]> {
  const db = getProjectsDb();
  if (!db) return [];
  try {
    return await db.projects.orderBy('updatedAt').reverse().toArray();
  } catch {
    return [];
  }
}

export async function getSavedProject(id: string): Promise<StoredProjectRecord | undefined> {
  const db = getProjectsDb();
  if (!db) return undefined;
  try {
    return await db.projects.get(id);
  } catch {
    return undefined;
  }
}

export async function deleteSavedProject(id: string): Promise<boolean> {
  const db = getProjectsDb();
  if (!db) return false;
  try {
    await db.projects.delete(id);
    return true;
  } catch {
    return false;
  }
}
