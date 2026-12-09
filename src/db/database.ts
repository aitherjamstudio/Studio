import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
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
import { firestore } from './firebase';

const COLLECTIONS = {
  projects: 'projects',
  scripts: 'scripts',
  scenes: 'scenes',
  blocks: 'blocks',
  shots: 'shots',
  references: 'references',
  settings: 'settings',
} as const;

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

type BatchOp =
  | { type: 'set'; col: string; id: string; data: unknown }
  | { type: 'delete'; col: string; id: string };

async function commitOpsInChunks(ops: BatchOp[]): Promise<void> {
  const CHUNK_SIZE = 450;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const chunk = ops.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(firestore);
    for (const op of chunk) {
      const ref = doc(firestore, op.col, op.id);
      if (op.type === 'set') {
        batch.set(ref, stripUndefined(op.data));
      } else {
        batch.delete(ref);
      }
    }
    await batch.commit();
  }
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

export async function loadAllCollectionsFromFirestore(): Promise<WorkspaceSnapshot> {
  const [projSnap, scrSnap, scnSnap, blkSnap, shotSnap, refSnap, setSnap] =
    await Promise.all([
      getDocs(collection(firestore, COLLECTIONS.projects)),
      getDocs(collection(firestore, COLLECTIONS.scripts)),
      getDocs(collection(firestore, COLLECTIONS.scenes)),
      getDocs(collection(firestore, COLLECTIONS.blocks)),
      getDocs(collection(firestore, COLLECTIONS.shots)),
      getDocs(collection(firestore, COLLECTIONS.references)),
      getDoc(doc(firestore, COLLECTIONS.settings, 'app_settings')),
    ]);

  const projects = projSnap.docs.map((d) => d.data() as Project);
  const scripts = scrSnap.docs.map((d) => d.data() as Script);
  const scenes = scnSnap.docs.map((d) => d.data() as Scene);
  const blocks = blkSnap.docs.map((d) => d.data() as ScriptBlock);
  const shots = shotSnap.docs.map((d) => d.data() as Shot);
  const references = refSnap.docs.map((d) => d.data() as ReferenceItem);
  const settings = setSnap.exists()
    ? ({ ...DEFAULT_SETTINGS, ...(setSnap.data() as Partial<AppSettings>) } as AppSettings)
    : { ...DEFAULT_SETTINGS };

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

export async function initializeAndLoadWorkspace(): Promise<WorkspaceSnapshot> {
  let snap = await loadAllCollectionsFromFirestore();

  // Seed starter project only when Firestore is completely empty on first setup
  if (snap.projects.length === 0) {
    const demo = createDemoProjectBundle();
    await saveProjectBundleToDB(demo);
    const initialSettings: AppSettings = {
      ...DEFAULT_SETTINGS,
      activeProjectId: demo.project.id,
      activeScriptId: demo.scripts[0]?.id ?? null,
    };
    await putSettings(initialSettings);
    snap = await loadAllCollectionsFromFirestore();
  }

  return snap;
}

export function subscribeToWorkspaceChanges(
  handlers: {
    onProjects: (items: Project[]) => void;
    onScripts: (items: Script[]) => void;
    onScenes: (items: Scene[]) => void;
    onBlocks: (items: ScriptBlock[]) => void;
    onShots: (items: Shot[]) => void;
    onReferences: (items: ReferenceItem[]) => void;
    onError?: (err: Error) => void;
  }
): Unsubscribe {
  const unsubs: Unsubscribe[] = [
    onSnapshot(
      collection(firestore, COLLECTIONS.projects),
      (s) => handlers.onProjects(s.docs.map((d) => d.data() as Project).sort((a, b) => b.updatedAt - a.updatedAt)),
      handlers.onError
    ),
    onSnapshot(
      collection(firestore, COLLECTIONS.scripts),
      (s) => handlers.onScripts(s.docs.map((d) => d.data() as Script)),
      handlers.onError
    ),
    onSnapshot(
      collection(firestore, COLLECTIONS.scenes),
      (s) => handlers.onScenes(s.docs.map((d) => d.data() as Scene).sort((a, b) => a.order - b.order)),
      handlers.onError
    ),
    onSnapshot(
      collection(firestore, COLLECTIONS.blocks),
      (s) => handlers.onBlocks(s.docs.map((d) => d.data() as ScriptBlock).sort((a, b) => a.order - b.order)),
      handlers.onError
    ),
    onSnapshot(
      collection(firestore, COLLECTIONS.shots),
      (s) => handlers.onShots(s.docs.map((d) => d.data() as Shot).sort((a, b) => a.order - b.order)),
      handlers.onError
    ),
    onSnapshot(
      collection(firestore, COLLECTIONS.references),
      (s) => handlers.onReferences(s.docs.map((d) => d.data() as ReferenceItem).sort((a, b) => b.updatedAt - a.updatedAt)),
      handlers.onError
    ),
  ];

  return () => {
    for (const u of unsubs) u();
  };
}

export async function putProject(project: Project): Promise<void> {
  await setDoc(doc(firestore, COLLECTIONS.projects, project.id), stripUndefined(project));
}

export async function putScript(script: Script): Promise<void> {
  await setDoc(doc(firestore, COLLECTIONS.scripts, script.id), stripUndefined(script));
}

export async function putScene(scene: Scene): Promise<void> {
  await setDoc(doc(firestore, COLLECTIONS.scenes, scene.id), stripUndefined(scene));
}

export async function putScenes(scenes: Scene[]): Promise<void> {
  await commitOpsInChunks(
    scenes.map((s) => ({ type: 'set', col: COLLECTIONS.scenes, id: s.id, data: s }))
  );
}

export async function deleteSceneRecord(sceneId: string): Promise<void> {
  await deleteDoc(doc(firestore, COLLECTIONS.scenes, sceneId));
}

export async function putBlock(block: ScriptBlock): Promise<void> {
  await setDoc(doc(firestore, COLLECTIONS.blocks, block.id), stripUndefined(block));
}

export async function putBlocks(blocks: ScriptBlock[]): Promise<void> {
  await commitOpsInChunks(
    blocks.map((b) => ({ type: 'set', col: COLLECTIONS.blocks, id: b.id, data: b }))
  );
}

export async function deleteBlockRecord(blockId: string): Promise<void> {
  await deleteDoc(doc(firestore, COLLECTIONS.blocks, blockId));
}

export async function putShot(shot: Shot): Promise<void> {
  await setDoc(doc(firestore, COLLECTIONS.shots, shot.id), stripUndefined(shot));
}

export async function putShots(shots: Shot[]): Promise<void> {
  await commitOpsInChunks(
    shots.map((s) => ({ type: 'set', col: COLLECTIONS.shots, id: s.id, data: s }))
  );
}

export async function deleteShotRecord(shotId: string): Promise<void> {
  await deleteDoc(doc(firestore, COLLECTIONS.shots, shotId));
}

export async function putReference(ref: ReferenceItem): Promise<void> {
  await setDoc(doc(firestore, COLLECTIONS.references, ref.id), stripUndefined(ref));
}

export async function deleteReferenceRecord(refId: string): Promise<void> {
  await deleteDoc(doc(firestore, COLLECTIONS.references, refId));
}

export async function putSettings(settings: AppSettings): Promise<void> {
  await setDoc(doc(firestore, COLLECTIONS.settings, 'app_settings'), stripUndefined(settings));
}

export async function saveProjectBundleToDB(bundle: ProjectBundle): Promise<void> {
  const ops: BatchOp[] = [
    { type: 'set', col: COLLECTIONS.projects, id: bundle.project.id, data: bundle.project },
    ...bundle.scripts.map((s): BatchOp => ({ type: 'set', col: COLLECTIONS.scripts, id: s.id, data: s })),
    ...bundle.scenes.map((sc): BatchOp => ({ type: 'set', col: COLLECTIONS.scenes, id: sc.id, data: sc })),
    ...bundle.blocks.map((b): BatchOp => ({ type: 'set', col: COLLECTIONS.blocks, id: b.id, data: b })),
    ...bundle.shots.map((sh): BatchOp => ({ type: 'set', col: COLLECTIONS.shots, id: sh.id, data: sh })),
    ...bundle.references.map((r): BatchOp => ({ type: 'set', col: COLLECTIONS.references, id: r.id, data: r })),
  ];
  await commitOpsInChunks(ops);
}

export async function deleteProjectCascade(projectId: string): Promise<void> {
  const ops: BatchOp[] = [{ type: 'delete', col: COLLECTIONS.projects, id: projectId }];

  const childCols = [
    COLLECTIONS.scripts,
    COLLECTIONS.scenes,
    COLLECTIONS.blocks,
    COLLECTIONS.shots,
    COLLECTIONS.references,
  ];

  const snaps = await Promise.all(
    childCols.map((col) =>
      getDocs(query(collection(firestore, col), where('projectId', '==', projectId)))
    )
  );

  snaps.forEach((snap, idx) => {
    const col = childCols[idx];
    for (const d of snap.docs) {
      ops.push({ type: 'delete', col, id: d.id });
    }
  });

  await commitOpsInChunks(ops);
}

export async function exportProjectBundle(projectId: string): Promise<ProjectBundle | null> {
  const projDoc = await getDoc(doc(firestore, COLLECTIONS.projects, projectId));
  if (!projDoc.exists()) return null;
  const project = projDoc.data() as Project;

  const [scriptsSnap, scenesSnap, blocksSnap, shotsSnap, refsSnap] = await Promise.all([
    getDocs(query(collection(firestore, COLLECTIONS.scripts), where('projectId', '==', projectId))),
    getDocs(query(collection(firestore, COLLECTIONS.scenes), where('projectId', '==', projectId))),
    getDocs(query(collection(firestore, COLLECTIONS.blocks), where('projectId', '==', projectId))),
    getDocs(query(collection(firestore, COLLECTIONS.shots), where('projectId', '==', projectId))),
    getDocs(query(collection(firestore, COLLECTIONS.references), where('projectId', '==', projectId))),
  ]);

  return {
    schemaVersion: 1,
    exportedAt: Date.now(),
    type: 'aitherjam_project',
    project,
    scripts: scriptsSnap.docs.map((d) => d.data() as Script),
    scenes: scenesSnap.docs.map((d) => d.data() as Scene).sort((a, b) => a.order - b.order),
    blocks: blocksSnap.docs.map((d) => d.data() as ScriptBlock).sort((a, b) => a.order - b.order),
    shots: shotsSnap.docs.map((d) => d.data() as Shot).sort((a, b) => a.order - b.order),
    references: refsSnap.docs.map((d) => d.data() as ReferenceItem),
  };
}

export async function exportFullWorkspace(): Promise<WorkspaceBackup> {
  const snap = await loadAllCollectionsFromFirestore();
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

    const existing = await getDoc(doc(firestore, COLLECTIONS.projects, bundle.project.id));
    const finalBundle = existing.exists() ? remapProjectBundleIds(bundle, ' (Imported)') : bundle;
    await saveProjectBundleToDB(finalBundle);

    return {
      ok: true,
      message: existing.exists()
        ? `Imported "${finalBundle.project.title}" as a new copy (existing project preserved).`
        : `Imported project "${finalBundle.project.title}" to Firebase.`,
      importedProjectIds: [finalBundle.project.id],
    };
  }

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
      const existing = await getDoc(doc(firestore, COLLECTIONS.projects, p.id));
      const finalBundle = existing.exists() ? remapProjectBundleIds(bundle, ' (Restored)') : bundle;
      await saveProjectBundleToDB(finalBundle);
      importedIds.push(finalBundle.project.id);
    }

    if (importedIds.length === 0) {
      return { ok: false, message: 'No valid projects found in workspace backup.', importedProjectIds: [] };
    }

    return {
      ok: true,
      message: `Restored ${importedIds.length} project(s) to Firebase without overwriting existing data.`,
      importedProjectIds: importedIds,
    };
  }

  return {
    ok: false,
    message: 'Unrecognized JSON format. Please select an AitherJam project or workspace backup file.',
    importedProjectIds: [],
  };
}
