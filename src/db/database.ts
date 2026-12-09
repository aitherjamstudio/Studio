import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import {
  createDemoProjectBundle,
  createId,
  DEFAULT_SETTINGS,
} from '../models/defaults';
import type {
  AppSettings,
  Project,
  ProjectBundle,
  ReferenceItem,
  Scene,
  Script,
  ScriptBlock,
  Shot,
  WorkspaceBackup,
} from '../models/types';

interface AitherJamDB extends DBSchema {
  projects: {
    key: string;
    value: Project;
    indexes: { updatedAt: number };
  };
  scripts: {
    key: string;
    value: Script;
    indexes: { projectId: string };
  };
  scenes: {
    key: string;
    value: Scene;
    indexes: { projectId: string; scriptId: string };
  };
  blocks: {
    key: string;
    value: ScriptBlock;
    indexes: { projectId: string; scriptId: string; sceneId: string };
  };
  shots: {
    key: string;
    value: Shot;
    indexes: { projectId: string; scriptId: string; sceneId: string };
  };
  references: {
    key: string;
    value: ReferenceItem;
    indexes: { projectId: string; sceneId: string; shotId: string };
  };
  settings: {
    key: string;
    value: AppSettings;
  };
}

const DB_NAME = 'aitherjam_film_studio_db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<AitherJamDB>> | null = null;

export function getDB(): Promise<IDBPDatabase<AitherJamDB>> {
  if (!dbPromise) {
    dbPromise = openDB<AitherJamDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('projects')) {
          const store = db.createObjectStore('projects', { keyPath: 'id' });
          store.createIndex('updatedAt', 'updatedAt');
        }
        if (!db.objectStoreNames.contains('scripts')) {
          const store = db.createObjectStore('scripts', { keyPath: 'id' });
          store.createIndex('projectId', 'projectId');
        }
        if (!db.objectStoreNames.contains('scenes')) {
          const store = db.createObjectStore('scenes', { keyPath: 'id' });
          store.createIndex('projectId', 'projectId');
          store.createIndex('scriptId', 'scriptId');
        }
        if (!db.objectStoreNames.contains('blocks')) {
          const store = db.createObjectStore('blocks', { keyPath: 'id' });
          store.createIndex('projectId', 'projectId');
          store.createIndex('scriptId', 'scriptId');
          store.createIndex('sceneId', 'sceneId');
        }
        if (!db.objectStoreNames.contains('shots')) {
          const store = db.createObjectStore('shots', { keyPath: 'id' });
          store.createIndex('projectId', 'projectId');
          store.createIndex('scriptId', 'scriptId');
          store.createIndex('sceneId', 'sceneId');
        }
        if (!db.objectStoreNames.contains('references')) {
          const store = db.createObjectStore('references', { keyPath: 'id' });
          store.createIndex('projectId', 'projectId');
          store.createIndex('sceneId', 'sceneId');
          store.createIndex('shotId', 'shotId');
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
}

export interface WorkspaceSnapshot {
  projects: Project[];
  scripts: Script[];
  scenes: Scene[];
  blocks: ScriptBlock[];
  shots: Shot[];
  references: ReferenceItem[];
  settings: AppSettings;
}

export async function initializeAndLoadWorkspace(): Promise<WorkspaceSnapshot> {
  const db = await getDB();
  let projects = await db.getAll('projects');
  let settings = (await db.get('settings', 'app_settings')) ?? null;

  // Seed initial demo project only when DB is completely empty on first visit
  if (projects.length === 0 && !settings) {
    const demo = createDemoProjectBundle();
    await saveProjectBundleToDB(demo);
    settings = {
      ...DEFAULT_SETTINGS,
      activeProjectId: demo.project.id,
      activeScriptId: demo.scripts[0]?.id ?? null,
    };
    await db.put('settings', settings);
    projects = await db.getAll('projects');
  }

  if (!settings) {
    settings = { ...DEFAULT_SETTINGS };
    await db.put('settings', settings);
  }

  const [scripts, scenes, blocks, shots, references] = await Promise.all([
    db.getAll('scripts'),
    db.getAll('scenes'),
    db.getAll('blocks'),
    db.getAll('shots'),
    db.getAll('references'),
  ]);

  return {
    projects: projects.sort((a, b) => b.updatedAt - a.updatedAt),
    scripts,
    scenes: scenes.sort((a, b) => a.order - b.order),
    blocks: blocks.sort((a, b) => a.order - b.order),
    shots: shots.sort((a, b) => a.order - b.order),
    references: references.sort((a, b) => b.updatedAt - a.updatedAt),
    settings,
  };
}

export async function putProject(project: Project): Promise<void> {
  const db = await getDB();
  await db.put('projects', project);
}

export async function putScript(script: Script): Promise<void> {
  const db = await getDB();
  await db.put('scripts', script);
}

export async function putScene(scene: Scene): Promise<void> {
  const db = await getDB();
  await db.put('scenes', scene);
}

export async function putScenes(scenes: Scene[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('scenes', 'readwrite');
  await Promise.all([...scenes.map((s) => tx.store.put(s)), tx.done]);
}

export async function deleteSceneRecord(sceneId: string): Promise<void> {
  const db = await getDB();
  await db.delete('scenes', sceneId);
}

export async function putBlock(block: ScriptBlock): Promise<void> {
  const db = await getDB();
  await db.put('blocks', block);
}

export async function putBlocks(blocks: ScriptBlock[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('blocks', 'readwrite');
  await Promise.all([...blocks.map((b) => tx.store.put(b)), tx.done]);
}

export async function deleteBlockRecord(blockId: string): Promise<void> {
  const db = await getDB();
  await db.delete('blocks', blockId);
}

export async function putShot(shot: Shot): Promise<void> {
  const db = await getDB();
  await db.put('shots', shot);
}

export async function putShots(shots: Shot[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('shots', 'readwrite');
  await Promise.all([...shots.map((s) => tx.store.put(s)), tx.done]);
}

export async function deleteShotRecord(shotId: string): Promise<void> {
  const db = await getDB();
  await db.delete('shots', shotId);
}

export async function putReference(ref: ReferenceItem): Promise<void> {
  const db = await getDB();
  await db.put('references', ref);
}

export async function deleteReferenceRecord(refId: string): Promise<void> {
  const db = await getDB();
  await db.delete('references', refId);
}

export async function putSettings(settings: AppSettings): Promise<void> {
  const db = await getDB();
  await db.put('settings', settings);
}

export async function saveProjectBundleToDB(bundle: ProjectBundle): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(
    ['projects', 'scripts', 'scenes', 'blocks', 'shots', 'references'],
    'readwrite'
  );
  await tx.objectStore('projects').put(bundle.project);
  for (const s of bundle.scripts) await tx.objectStore('scripts').put(s);
  for (const sc of bundle.scenes) await tx.objectStore('scenes').put(sc);
  for (const b of bundle.blocks) await tx.objectStore('blocks').put(b);
  for (const sh of bundle.shots) await tx.objectStore('shots').put(sh);
  for (const r of bundle.references) await tx.objectStore('references').put(r);
  await tx.done;
}

export async function deleteProjectCascade(projectId: string): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(
    ['projects', 'scripts', 'scenes', 'blocks', 'shots', 'references'],
    'readwrite'
  );

  await tx.objectStore('projects').delete(projectId);

  const storeNames = ['scripts', 'scenes', 'blocks', 'shots', 'references'] as const;
  for (const storeName of storeNames) {
    const store = tx.objectStore(storeName);
    const keys = await store.index('projectId').getAllKeys(projectId);
    for (const k of keys) {
      await store.delete(k);
    }
  }
  await tx.done;
}

export async function exportProjectBundle(projectId: string): Promise<ProjectBundle | null> {
  const db = await getDB();
  const project = await db.get('projects', projectId);
  if (!project) return null;

  const [scripts, scenes, blocks, shots, references] = await Promise.all([
    db.getAllFromIndex('scripts', 'projectId', projectId),
    db.getAllFromIndex('scenes', 'projectId', projectId),
    db.getAllFromIndex('blocks', 'projectId', projectId),
    db.getAllFromIndex('shots', 'projectId', projectId),
    db.getAllFromIndex('references', 'projectId', projectId),
  ]);

  return {
    schemaVersion: 1,
    exportedAt: Date.now(),
    type: 'aitherjam_project',
    project,
    scripts,
    scenes: scenes.sort((a, b) => a.order - b.order),
    blocks: blocks.sort((a, b) => a.order - b.order),
    shots: shots.sort((a, b) => a.order - b.order),
    references,
  };
}

export async function exportFullWorkspace(): Promise<WorkspaceBackup> {
  const snap = await initializeAndLoadWorkspace();
  return {
    schemaVersion: 1,
    exportedAt: Date.now(),
    type: 'aitherjam_workspace',
    projects: snap.projects,
    scripts: snap.scripts,
    scenes: snap.scenes,
    blocks: snap.blocks,
    shots: snap.shots,
    references: snap.references,
    settings: snap.settings,
  };
}

export function remapProjectBundleIds(
  bundle: ProjectBundle,
  titleSuffix = ''
): ProjectBundle {
  const now = Date.now();
  const newProjectId = createId('proj');
  const scriptMap = new Map<string, string>();
  const sceneMap = new Map<string, string>();
  const blockMap = new Map<string, string>();
  const shotMap = new Map<string, string>();

  for (const s of bundle.scripts) scriptMap.set(s.id, createId('scr'));
  for (const sc of bundle.scenes) sceneMap.set(sc.id, createId('scn'));
  for (const b of bundle.blocks) blockMap.set(b.id, createId('blk'));
  for (const sh of bundle.shots) shotMap.set(sh.id, createId('shot'));

  const project: Project = {
    ...bundle.project,
    id: newProjectId,
    title: titleSuffix ? `${bundle.project.title}${titleSuffix}` : bundle.project.title,
    createdAt: now,
    updatedAt: now,
  };

  const scripts: Script[] = bundle.scripts.map((s) => ({
    ...s,
    id: scriptMap.get(s.id) ?? createId('scr'),
    projectId: newProjectId,
    updatedAt: now,
  }));

  const scenes: Scene[] = bundle.scenes.map((sc) => ({
    ...sc,
    id: sceneMap.get(sc.id) ?? createId('scn'),
    projectId: newProjectId,
    scriptId: scriptMap.get(sc.scriptId) ?? scripts[0]?.id ?? '',
    updatedAt: now,
  }));

  const blocks: ScriptBlock[] = bundle.blocks.map((b) => ({
    ...b,
    id: blockMap.get(b.id) ?? createId('blk'),
    projectId: newProjectId,
    scriptId: scriptMap.get(b.scriptId) ?? scripts[0]?.id ?? '',
    sceneId: sceneMap.get(b.sceneId) ?? scenes[0]?.id ?? '',
    updatedAt: now,
  }));

  const shots: Shot[] = bundle.shots.map((sh) => ({
    ...sh,
    id: shotMap.get(sh.id) ?? createId('shot'),
    projectId: newProjectId,
    scriptId: scriptMap.get(sh.scriptId) ?? scripts[0]?.id ?? '',
    sceneId: sceneMap.get(sh.sceneId) ?? scenes[0]?.id ?? '',
    scriptBlockIds: (sh.scriptBlockIds ?? [])
      .map((bid) => blockMap.get(bid))
      .filter((x): x is string => Boolean(x)),
    updatedAt: now,
  }));

  const references: ReferenceItem[] = bundle.references.map((r) => ({
    ...r,
    id: createId('ref'),
    projectId: newProjectId,
    sceneId: r.sceneId ? sceneMap.get(r.sceneId) ?? null : null,
    shotId: r.shotId ? shotMap.get(r.shotId) ?? null : null,
    updatedAt: now,
  }));

  return {
    schemaVersion: 1,
    exportedAt: now,
    type: 'aitherjam_project',
    project,
    scripts,
    scenes,
    blocks,
    shots,
    references,
  };
}

export async function duplicateProjectInDB(projectId: string): Promise<ProjectBundle | null> {
  const existing = await exportProjectBundle(projectId);
  if (!existing) return null;
  const cloned = remapProjectBundleIds(existing, ' (Copy)');
  await saveProjectBundleToDB(cloned);
  return cloned;
}

export interface ImportResult {
  ok: boolean;
  message: string;
  importedProjectIds: string[];
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}

export async function importJsonData(raw: unknown): Promise<ImportResult> {
  if (!isObject(raw)) {
    return { ok: false, message: 'Invalid JSON structure: expected an object.', importedProjectIds: [] };
  }

  const db = await getDB();

  // Case 1: Single Project Bundle
  if (raw.type === 'aitherjam_project' && isObject(raw.project)) {
    const projectObj = raw.project as unknown as Project;
    if (!projectObj.id || typeof projectObj.title !== 'string') {
      return { ok: false, message: 'Invalid project bundle: missing project id or title.', importedProjectIds: [] };
    }

    const bundle: ProjectBundle = {
      schemaVersion: typeof raw.schemaVersion === 'number' ? raw.schemaVersion : 1,
      exportedAt: typeof raw.exportedAt === 'number' ? raw.exportedAt : Date.now(),
      type: 'aitherjam_project',
      project: {
        id: String(projectObj.id),
        title: projectObj.title || 'Imported Project',
        description: typeof projectObj.description === 'string' ? projectObj.description : '',
        coverImage: typeof projectObj.coverImage === 'string' ? projectObj.coverImage : '',
        status: projectObj.status ?? 'planning',
        createdAt: typeof projectObj.createdAt === 'number' ? projectObj.createdAt : Date.now(),
        updatedAt: Date.now(),
      },
      scripts: Array.isArray(raw.scripts) ? (raw.scripts as Script[]) : [],
      scenes: Array.isArray(raw.scenes) ? (raw.scenes as Scene[]) : [],
      blocks: Array.isArray(raw.blocks) ? (raw.blocks as ScriptBlock[]) : [],
      shots: Array.isArray(raw.shots) ? (raw.shots as Shot[]) : [],
      references: Array.isArray(raw.references) ? (raw.references as ReferenceItem[]) : [],
    };

    const existing = await db.get('projects', bundle.project.id);
    // Never silently overwrite an existing project: remap IDs if collision exists
    const finalBundle = existing ? remapProjectBundleIds(bundle, ' (Imported)') : bundle;
    await saveProjectBundleToDB(finalBundle);

    return {
      ok: true,
      message: existing
        ? `Imported "${finalBundle.project.title}" as a new copy (existing project preserved).`
        : `Imported project "${finalBundle.project.title}".`,
      importedProjectIds: [finalBundle.project.id],
    };
  }

  // Case 2: Full Workspace Backup
  if (raw.type === 'aitherjam_workspace' && Array.isArray(raw.projects)) {
    const projects = raw.projects as Project[];
    const scripts = Array.isArray(raw.scripts) ? (raw.scripts as Script[]) : [];
    const scenes = Array.isArray(raw.scenes) ? (raw.scenes as Scene[]) : [];
    const blocks = Array.isArray(raw.blocks) ? (raw.blocks as ScriptBlock[]) : [];
    const shots = Array.isArray(raw.shots) ? (raw.shots as Shot[]) : [];
    const references = Array.isArray(raw.references) ? (raw.references as ReferenceItem[]) : [];

    const importedIds: string[] = [];
    for (const p of projects) {
      if (!p?.id || typeof p.title !== 'string') continue;
      const bundle: ProjectBundle = {
        schemaVersion: 1,
        exportedAt: Date.now(),
        type: 'aitherjam_project',
        project: p,
        scripts: scripts.filter((s) => s.projectId === p.id),
        scenes: scenes.filter((sc) => sc.projectId === p.id),
        blocks: blocks.filter((b) => b.projectId === p.id),
        shots: shots.filter((sh) => sh.projectId === p.id),
        references: references.filter((r) => r.projectId === p.id),
      };
      const existing = await db.get('projects', p.id);
      const finalBundle = existing ? remapProjectBundleIds(bundle, ' (Restored)') : bundle;
      await saveProjectBundleToDB(finalBundle);
      importedIds.push(finalBundle.project.id);
    }

    if (importedIds.length === 0) {
      return { ok: false, message: 'No valid projects found in workspace backup.', importedProjectIds: [] };
    }

    return {
      ok: true,
      message: `Restored ${importedIds.length} project(s) safely without overwriting existing data.`,
      importedProjectIds: importedIds,
    };
  }

  return {
    ok: false,
    message: 'Unrecognized JSON format. Please select an AitherJam project or workspace backup file.',
    importedProjectIds: [],
  };
}
