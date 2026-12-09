import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  deleteBlockRecord,
  deleteProjectCascade,
  deleteReferenceRecord,
  deleteSceneRecord,
  deleteShotRecord,
  duplicateProjectInDB,
  exportFullWorkspace,
  exportProjectBundle,
  importJsonData,
  initializeAndLoadWorkspace,
  putBlock,
  putBlocks,
  putProject,
  putReference,
  putScene,
  putScenes,
  putScript,
  putSettings,
  putShot,
  putShots,
  subscribeToWorkspaceChanges,
  type ImportResult,
} from '../db/database';
import {
  createEmptyShot,
  createId,
  DEFAULT_SETTINGS,
} from '../models/defaults';
import type {
  AppSettings,
  NavSection,
  ProductionStatus,
  Project,
  ReferenceItem,
  Scene,
  Script,
  ScriptBlock,
  ScriptBlockType,
  Shot,
} from '../models/types';

export type SaveState = 'saved' | 'saving' | 'error';

interface StudioContextValue {
  loading: boolean;
  saveState: SaveState;
  activeNav: NavSection;
  setActiveNav: (nav: NavSection) => void;
  projects: Project[];
  scripts: Script[];
  scenes: Scene[];
  blocks: ScriptBlock[];
  shots: Shot[];
  references: ReferenceItem[];
  settings: AppSettings;

  activeProject: Project | null;
  activeScript: Script | null;
  projectScripts: Script[];
  scriptScenes: Scene[];
  projectShots: Shot[];
  projectReferences: ReferenceItem[];

  selectedSceneId: string | null;
  setSelectedSceneId: (id: string | null) => void;
  selectedBlockId: string | null;
  setSelectedBlockId: (id: string | null) => void;
  selectedShotId: string | null;
  setSelectedShotId: (id: string | null) => void;

  // Navigation helpers between Script & Cinematography
  focusBlockInScript: (sceneId: string, blockId: string) => void;
  focusShotInCinematography: (sceneId: string, shotId: string) => void;

  // Project actions
  selectProject: (projectId: string, navigateTo?: NavSection) => void;
  createProject: (input: { title: string; description: string; coverImage?: string; status?: ProductionStatus }) => Promise<Project>;
  updateProject: (projectId: string, patch: Partial<Project>) => void;
  duplicateProject: (projectId: string) => Promise<void>;
  deleteProject: (projectId: string) => Promise<void>;

  // Script actions
  selectScript: (scriptId: string) => void;
  createScript: (projectId: string, title: string, description?: string) => Promise<Script>;
  updateScript: (scriptId: string, patch: Partial<Script>) => void;

  // Scene actions
  createScene: (heading?: string, summary?: string) => Promise<Scene | null>;
  updateScene: (sceneId: string, patch: Partial<Scene>) => void;
  deleteScene: (sceneId: string) => Promise<void>;
  reorderScenes: (orderedIds: string[]) => void;

  // ScriptBlock actions
  createBlock: (sceneId: string, type?: ScriptBlockType, afterBlockId?: string, initialHtml?: string) => Promise<ScriptBlock | null>;
  updateBlock: (blockId: string, patch: Partial<ScriptBlock>) => void;
  deleteBlock: (blockId: string) => Promise<void>;
  moveBlock: (blockId: string, direction: 'up' | 'down') => void;

  // Shot actions
  createShot: (sceneId: string, linkedBlockIds?: string[]) => Promise<Shot | null>;
  updateShot: (shotId: string, patch: Partial<Shot>) => void;
  deleteShot: (shotId: string) => Promise<void>;
  reorderShotsInScene: (sceneId: string, orderedShotIds: string[]) => void;
  toggleShotBlockLink: (shotId: string, blockId: string) => void;

  // Reference actions
  createReference: (input: Omit<ReferenceItem, 'id' | 'createdAt' | 'updatedAt'>) => Promise<ReferenceItem>;
  updateReference: (refId: string, patch: Partial<ReferenceItem>) => void;
  deleteReference: (refId: string) => Promise<void>;

  // Settings & Backup
  updateSettings: (patch: Partial<AppSettings>) => void;
  exportProjectJson: (projectId: string) => Promise<string | null>;
  exportWorkspaceJson: () => Promise<string>;
  importJson: (raw: unknown) => Promise<ImportResult>;
  reloadFromDB: () => Promise<void>;
}

const StudioContext = createContext<StudioContextValue | null>(null);

export const StudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [saveState, setSaveState] = useState<SaveState>('saved');
  const [activeNav, setActiveNav] = useState<NavSection>('projects');

  const [projects, setProjects] = useState<Project[]>([]);
  const [scripts, setScripts] = useState<Script[]>([]);
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [blocks, setBlocks] = useState<ScriptBlock[]>([]);
  const [shots, setShots] = useState<Shot[]>([]);
  const [references, setReferences] = useState<ReferenceItem[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(null);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [selectedShotId, setSelectedShotId] = useState<string | null>(null);

  const timersRef = useRef<Map<string, number>>(new Map());

  const reloadFromDB = useCallback(async () => {
    const snap = await initializeAndLoadWorkspace();
    setProjects(snap.projects);
    setScripts(snap.scripts);
    setScenes(snap.scenes);
    setBlocks(snap.blocks);
    setShots(snap.shots);
    setReferences(snap.references);
    setSettings(snap.settings);

    const activeProjId = snap.settings.activeProjectId ?? snap.projects[0]?.id ?? null;
    if (activeProjId) {
      const projScripts = snap.scripts.filter((s) => s.projectId === activeProjId);
      const activeScrId =
        snap.settings.activeScriptId && projScripts.some((s) => s.id === snap.settings.activeScriptId)
          ? snap.settings.activeScriptId
          : projScripts[0]?.id ?? null;

      if (activeScrId) {
        const firstScene = snap.scenes.find((sc) => sc.scriptId === activeScrId);
        setSelectedSceneId(firstScene?.id ?? null);
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void reloadFromDB();
    const unsubscribe = subscribeToWorkspaceChanges({
      onProjects: setProjects,
      onScripts: setScripts,
      onScenes: setScenes,
      onBlocks: setBlocks,
      onShots: setShots,
      onReferences: setReferences,
      onError: () => setSaveState('error'),
    });
    return () => unsubscribe();
  }, [reloadFromDB]);

  useEffect(() => {
    document.documentElement.style.setProperty('--accent', settings.accentColor || '#d49b54');
  }, [settings.accentColor]);

  const schedulePersist = useCallback(
    (key: string, task: () => Promise<void>, delayMs?: number) => {
      setSaveState('saving');
      const existing = timersRef.current.get(key);
      if (existing) window.clearTimeout(existing);
      const delay = delayMs ?? settings.autosaveDelayMs ?? 450;
      const t = window.setTimeout(async () => {
        timersRef.current.delete(key);
        try {
          await task();
          setSaveState('saved');
        } catch {
          setSaveState('error');
        }
      }, delay);
      timersRef.current.set(key, t);
    },
    [settings.autosaveDelayMs]
  );

  const activeProject = useMemo(() => {
    if (projects.length === 0) return null;
    return projects.find((p) => p.id === settings.activeProjectId) ?? projects[0];
  }, [projects, settings.activeProjectId]);

  const projectScripts = useMemo(() => {
    if (!activeProject) return [];
    return scripts.filter((s) => s.projectId === activeProject.id);
  }, [scripts, activeProject]);

  const activeScript = useMemo(() => {
    if (projectScripts.length === 0) return null;
    return projectScripts.find((s) => s.id === settings.activeScriptId) ?? projectScripts[0];
  }, [projectScripts, settings.activeScriptId]);

  const scriptScenes = useMemo(() => {
    if (!activeScript) return [];
    return scenes
      .filter((sc) => sc.scriptId === activeScript.id)
      .sort((a, b) => a.order - b.order);
  }, [scenes, activeScript]);

  const projectShots = useMemo(() => {
    if (!activeProject) return [];
    return shots
      .filter((sh) => sh.projectId === activeProject.id)
      .sort((a, b) => a.order - b.order);
  }, [shots, activeProject]);

  const projectReferences = useMemo(() => {
    if (!activeProject) return [];
    return references.filter((r) => r.projectId === activeProject.id);
  }, [references, activeProject]);

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        schedulePersist('settings', () => putSettings(next), 150);
        return next;
      });
    },
    [schedulePersist]
  );

  const touchProject = useCallback(
    (projectId: string) => {
      const now = Date.now();
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          const updated = { ...p, updatedAt: now };
          schedulePersist(`proj:${projectId}`, () => putProject(updated));
          return updated;
        })
      );
    },
    [schedulePersist]
  );

  const selectProject = useCallback(
    (projectId: string, navigateTo?: NavSection) => {
      const projScripts = scripts.filter((s) => s.projectId === projectId);
      const nextScriptId = projScripts[0]?.id ?? null;
      const firstScene = nextScriptId
        ? scenes.find((sc) => sc.scriptId === nextScriptId)
        : undefined;
      setSelectedSceneId(firstScene?.id ?? null);
      setSelectedBlockId(null);
      setSelectedShotId(null);
      updateSettings({ activeProjectId: projectId, activeScriptId: nextScriptId });
      if (navigateTo) setActiveNav(navigateTo);
    },
    [scripts, scenes, updateSettings]
  );

  const createProject = useCallback(
    async (input: {
      title: string;
      description: string;
      coverImage?: string;
      status?: ProductionStatus;
    }) => {
      const now = Date.now();
      const project: Project = {
        id: createId('proj'),
        title: input.title.trim() || 'Untitled Film Project',
        description: input.description.trim(),
        coverImage: input.coverImage?.trim() ?? '',
        status: input.status ?? 'planning',
        createdAt: now,
        updatedAt: now,
      };
      const defaultScript: Script = {
        id: createId('scr'),
        projectId: project.id,
        title: 'Main Script',
        description: 'Primary screenplay',
        createdAt: now,
        updatedAt: now,
      };
      const defaultScene: Scene = {
        id: createId('scn'),
        projectId: project.id,
        scriptId: defaultScript.id,
        order: 0,
        heading: 'INT. LOCATION - DAY',
        summary: '',
        createdAt: now,
        updatedAt: now,
      };
      const defaultBlock: ScriptBlock = {
        id: createId('blk'),
        projectId: project.id,
        scriptId: defaultScript.id,
        sceneId: defaultScene.id,
        order: 0,
        type: 'action',
        contentHtml: '<p>Describe the opening visual...</p>',
        plainText: 'Describe the opening visual...',
        updatedAt: now,
      };

      setProjects((prev) => [project, ...prev]);
      setScripts((prev) => [...prev, defaultScript]);
      setScenes((prev) => [...prev, defaultScene]);
      setBlocks((prev) => [...prev, defaultBlock]);
      setSelectedSceneId(defaultScene.id);
      setSelectedBlockId(defaultBlock.id);

      await Promise.all([
        putProject(project),
        putScript(defaultScript),
        putScene(defaultScene),
        putBlock(defaultBlock),
      ]);

      updateSettings({ activeProjectId: project.id, activeScriptId: defaultScript.id });
      return project;
    },
    [updateSettings]
  );

  const updateProject = useCallback(
    (projectId: string, patch: Partial<Project>) => {
      const now = Date.now();
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          const updated = { ...p, ...patch, updatedAt: now };
          schedulePersist(`proj:${projectId}`, () => putProject(updated));
          return updated;
        })
      );
    },
    [schedulePersist]
  );

  const duplicateProject = useCallback(
    async (projectId: string) => {
      const cloned = await duplicateProjectInDB(projectId);
      if (!cloned) return;
      await reloadFromDB();
      updateSettings({
        activeProjectId: cloned.project.id,
        activeScriptId: cloned.scripts[0]?.id ?? null,
      });
    },
    [reloadFromDB, updateSettings]
  );

  const deleteProject = useCallback(
    async (projectId: string) => {
      await deleteProjectCascade(projectId);
      const remaining = projects.filter((p) => p.id !== projectId);
      setProjects(remaining);
      setScripts((prev) => prev.filter((s) => s.projectId !== projectId));
      setScenes((prev) => prev.filter((sc) => sc.projectId !== projectId));
      setBlocks((prev) => prev.filter((b) => b.projectId !== projectId));
      setShots((prev) => prev.filter((sh) => sh.projectId !== projectId));
      setReferences((prev) => prev.filter((r) => r.projectId !== projectId));

      if (settings.activeProjectId === projectId) {
        const nextProj = remaining[0] ?? null;
        const nextScr = nextProj
          ? scripts.find((s) => s.projectId === nextProj.id)?.id ?? null
          : null;
        updateSettings({ activeProjectId: nextProj?.id ?? null, activeScriptId: nextScr });
      }
    },
    [projects, scripts, settings.activeProjectId, updateSettings]
  );

  const selectScript = useCallback(
    (scriptId: string) => {
      const firstScene = scenes.find((sc) => sc.scriptId === scriptId);
      setSelectedSceneId(firstScene?.id ?? null);
      setSelectedBlockId(null);
      updateSettings({ activeScriptId: scriptId });
    },
    [scenes, updateSettings]
  );

  const createScript = useCallback(
    async (projectId: string, title: string, description = '') => {
      const now = Date.now();
      const scr: Script = {
        id: createId('scr'),
        projectId,
        title: title.trim() || 'Untitled Script',
        description: description.trim(),
        createdAt: now,
        updatedAt: now,
      };
      const scn: Scene = {
        id: createId('scn'),
        projectId,
        scriptId: scr.id,
        order: 0,
        heading: 'INT. NEW SCENE - DAY',
        summary: '',
        createdAt: now,
        updatedAt: now,
      };
      const blk: ScriptBlock = {
        id: createId('blk'),
        projectId,
        scriptId: scr.id,
        sceneId: scn.id,
        order: 0,
        type: 'action',
        contentHtml: '<p></p>',
        plainText: '',
        updatedAt: now,
      };
      setScripts((prev) => [...prev, scr]);
      setScenes((prev) => [...prev, scn]);
      setBlocks((prev) => [...prev, blk]);
      await Promise.all([putScript(scr), putScene(scn), putBlock(blk)]);
      updateSettings({ activeScriptId: scr.id });
      setSelectedSceneId(scn.id);
      touchProject(projectId);
      return scr;
    },
    [touchProject, updateSettings]
  );

  const updateScript = useCallback(
    (scriptId: string, patch: Partial<Script>) => {
      const now = Date.now();
      setScripts((prev) =>
        prev.map((s) => {
          if (s.id !== scriptId) return s;
          const updated = { ...s, ...patch, updatedAt: now };
          schedulePersist(`scr:${scriptId}`, () => putScript(updated));
          touchProject(s.projectId);
          return updated;
        })
      );
    },
    [schedulePersist, touchProject]
  );

  const createScene = useCallback(
    async (heading = 'INT. NEW SCENE - DAY', summary = '') => {
      if (!activeProject || !activeScript) return null;
      const now = Date.now();
      const maxOrder = scriptScenes.reduce((m, s) => Math.max(m, s.order), -1);
      const scene: Scene = {
        id: createId('scn'),
        projectId: activeProject.id,
        scriptId: activeScript.id,
        order: maxOrder + 1,
        heading,
        summary,
        createdAt: now,
        updatedAt: now,
      };
      const starterBlock: ScriptBlock = {
        id: createId('blk'),
        projectId: activeProject.id,
        scriptId: activeScript.id,
        sceneId: scene.id,
        order: 0,
        type: 'action',
        contentHtml: '<p></p>',
        plainText: '',
        updatedAt: now,
      };
      setScenes((prev) => [...prev, scene]);
      setBlocks((prev) => [...prev, starterBlock]);
      setSelectedSceneId(scene.id);
      setSelectedBlockId(starterBlock.id);
      await Promise.all([putScene(scene), putBlock(starterBlock)]);
      touchProject(activeProject.id);
      return scene;
    },
    [activeProject, activeScript, scriptScenes, touchProject]
  );

  const updateScene = useCallback(
    (sceneId: string, patch: Partial<Scene>) => {
      const now = Date.now();
      setScenes((prev) =>
        prev.map((sc) => {
          if (sc.id !== sceneId) return sc;
          const updated = { ...sc, ...patch, updatedAt: now };
          schedulePersist(`scn:${sceneId}`, () => putScene(updated));
          touchProject(sc.projectId);
          return updated;
        })
      );
    },
    [schedulePersist, touchProject]
  );

  const deleteScene = useCallback(
    async (sceneId: string) => {
      const target = scenes.find((s) => s.id === sceneId);
      if (!target) return;
      const sceneBlocks = blocks.filter((b) => b.sceneId === sceneId);
      const sceneShots = shots.filter((sh) => sh.sceneId === sceneId);

      setScenes((prev) => prev.filter((s) => s.id !== sceneId));
      setBlocks((prev) => prev.filter((b) => b.sceneId !== sceneId));
      setShots((prev) => prev.filter((sh) => sh.sceneId !== sceneId));

      await Promise.all([
        deleteSceneRecord(sceneId),
        ...sceneBlocks.map((b) => deleteBlockRecord(b.id)),
        ...sceneShots.map((sh) => deleteShotRecord(sh.id)),
      ]);
      if (selectedSceneId === sceneId) {
        const next = scriptScenes.find((s) => s.id !== sceneId);
        setSelectedSceneId(next?.id ?? null);
      }
      touchProject(target.projectId);
    },
    [scenes, blocks, shots, selectedSceneId, scriptScenes, touchProject]
  );

  const reorderScenes = useCallback(
    (orderedIds: string[]) => {
      const orderMap = new Map(orderedIds.map((id, idx) => [id, idx]));
      const updatedList: Scene[] = [];
      setScenes((prev) =>
        prev.map((sc) => {
          const nextOrder = orderMap.get(sc.id);
          if (nextOrder === undefined) return sc;
          const u = { ...sc, order: nextOrder };
          updatedList.push(u);
          return u;
        })
      );
      if (updatedList.length > 0) {
        schedulePersist('scenes:reorder', () => putScenes(updatedList), 200);
      }
    },
    [schedulePersist]
  );

  const createBlock = useCallback(
    async (
      sceneId: string,
      type: ScriptBlockType = 'action',
      afterBlockId?: string,
      initialHtml = '<p></p>'
    ) => {
      const scene = scenes.find((s) => s.id === sceneId);
      if (!scene) return null;
      const now = Date.now();
      const sceneBlocks = blocks
        .filter((b) => b.sceneId === sceneId)
        .sort((a, b) => a.order - b.order);

      let insertIndex = sceneBlocks.length;
      if (afterBlockId) {
        const idx = sceneBlocks.findIndex((b) => b.id === afterBlockId);
        if (idx >= 0) insertIndex = idx + 1;
      }

      const newBlock: ScriptBlock = {
        id: createId('blk'),
        projectId: scene.projectId,
        scriptId: scene.scriptId,
        sceneId,
        order: insertIndex,
        type,
        contentHtml: initialHtml,
        plainText: initialHtml.replace(/<[^>]+>/g, '').trim(),
        updatedAt: now,
      };

      const reordered = [...sceneBlocks];
      reordered.splice(insertIndex, 0, newBlock);
      const normalized = reordered.map((b, idx) => ({ ...b, order: idx }));

      setBlocks((prev) => {
        const others = prev.filter((b) => b.sceneId !== sceneId);
        return [...others, ...normalized];
      });
      setSelectedBlockId(newBlock.id);
      await putBlocks(normalized);
      touchProject(scene.projectId);
      return newBlock;
    },
    [scenes, blocks, touchProject]
  );

  const updateBlock = useCallback(
    (blockId: string, patch: Partial<ScriptBlock>) => {
      const now = Date.now();
      setBlocks((prev) =>
        prev.map((b) => {
          if (b.id !== blockId) return b;
          const updated = { ...b, ...patch, updatedAt: now };
          schedulePersist(`blk:${blockId}`, () => putBlock(updated));
          touchProject(b.projectId);
          return updated;
        })
      );
    },
    [schedulePersist, touchProject]
  );

  const deleteBlock = useCallback(
    async (blockId: string) => {
      const target = blocks.find((b) => b.id === blockId);
      if (!target) return;
      setBlocks((prev) => prev.filter((b) => b.id !== blockId));
      // Remove blockId from any linked shots
      const affectedShots: Shot[] = [];
      setShots((prev) =>
        prev.map((sh) => {
          if (!sh.scriptBlockIds.includes(blockId)) return sh;
          const updated = {
            ...sh,
            scriptBlockIds: sh.scriptBlockIds.filter((id) => id !== blockId),
            updatedAt: Date.now(),
          };
          affectedShots.push(updated);
          return updated;
        })
      );
      await Promise.all([
        deleteBlockRecord(blockId),
        affectedShots.length > 0 ? putShots(affectedShots) : Promise.resolve(),
      ]);
      if (selectedBlockId === blockId) setSelectedBlockId(null);
      touchProject(target.projectId);
    },
    [blocks, selectedBlockId, touchProject]
  );

  const moveBlock = useCallback(
    (blockId: string, direction: 'up' | 'down') => {
      const target = blocks.find((b) => b.id === blockId);
      if (!target) return;
      const sceneBlocks = blocks
        .filter((b) => b.sceneId === target.sceneId)
        .sort((a, b) => a.order - b.order);
      const idx = sceneBlocks.findIndex((b) => b.id === blockId);
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (idx < 0 || swapIdx < 0 || swapIdx >= sceneBlocks.length) return;

      const copy = [...sceneBlocks];
      const [moved] = copy.splice(idx, 1);
      copy.splice(swapIdx, 0, moved);
      const normalized = copy.map((b, i) => ({ ...b, order: i }));

      setBlocks((prev) => [...prev.filter((b) => b.sceneId !== target.sceneId), ...normalized]);
      schedulePersist(`blk:move:${target.sceneId}`, () => putBlocks(normalized), 150);
    },
    [blocks, schedulePersist]
  );

  const createShot = useCallback(
    async (sceneId: string, linkedBlockIds: string[] = []) => {
      const scene = scenes.find((s) => s.id === sceneId);
      if (!scene) return null;
      const sceneShots = shots.filter((sh) => sh.sceneId === sceneId);
      const shot = createEmptyShot(
        scene.projectId,
        scene.scriptId,
        sceneId,
        sceneShots.length,
        linkedBlockIds
      );
      setShots((prev) => [...prev, shot]);
      setSelectedShotId(shot.id);
      await putShot(shot);
      touchProject(scene.projectId);
      return shot;
    },
    [scenes, shots, touchProject]
  );

  const updateShot = useCallback(
    (shotId: string, patch: Partial<Shot>) => {
      const now = Date.now();
      setShots((prev) =>
        prev.map((sh) => {
          if (sh.id !== shotId) return sh;
          const updated = { ...sh, ...patch, updatedAt: now };
          schedulePersist(`shot:${shotId}`, () => putShot(updated));
          touchProject(sh.projectId);
          return updated;
        })
      );
    },
    [schedulePersist, touchProject]
  );

  const deleteShot = useCallback(
    async (shotId: string) => {
      const target = shots.find((s) => s.id === shotId);
      if (!target) return;
      setShots((prev) => prev.filter((s) => s.id !== shotId));
      await deleteShotRecord(shotId);
      if (selectedShotId === shotId) setSelectedShotId(null);
      touchProject(target.projectId);
    },
    [shots, selectedShotId, touchProject]
  );

  const reorderShotsInScene = useCallback(
    (sceneId: string, orderedShotIds: string[]) => {
      const orderMap = new Map(orderedShotIds.map((id, idx) => [id, idx]));
      const updatedList: Shot[] = [];
      setShots((prev) =>
        prev.map((sh) => {
          if (sh.sceneId !== sceneId) return sh;
          const nextOrder = orderMap.get(sh.id);
          if (nextOrder === undefined) return sh;
          const updated = { ...sh, order: nextOrder, updatedAt: Date.now() };
          updatedList.push(updated);
          return updated;
        })
      );
      if (updatedList.length > 0) {
        schedulePersist(`shots:reorder:${sceneId}`, () => putShots(updatedList), 150);
      }
    },
    [schedulePersist]
  );

  const toggleShotBlockLink = useCallback(
    (shotId: string, blockId: string) => {
      const shot = shots.find((s) => s.id === shotId);
      if (!shot) return;
      const exists = shot.scriptBlockIds.includes(blockId);
      const nextIds = exists
        ? shot.scriptBlockIds.filter((id) => id !== blockId)
        : [...shot.scriptBlockIds, blockId];
      updateShot(shotId, { scriptBlockIds: nextIds });
    },
    [shots, updateShot]
  );

  const createReference = useCallback(
    async (input: Omit<ReferenceItem, 'id' | 'createdAt' | 'updatedAt'>) => {
      const now = Date.now();
      const ref: ReferenceItem = {
        ...input,
        id: createId('ref'),
        createdAt: now,
        updatedAt: now,
      };
      setReferences((prev) => [ref, ...prev]);
      await putReference(ref);
      touchProject(ref.projectId);
      return ref;
    },
    [touchProject]
  );

  const updateReference = useCallback(
    (refId: string, patch: Partial<ReferenceItem>) => {
      const now = Date.now();
      setReferences((prev) =>
        prev.map((r) => {
          if (r.id !== refId) return r;
          const updated = { ...r, ...patch, updatedAt: now };
          schedulePersist(`ref:${refId}`, () => putReference(updated));
          touchProject(r.projectId);
          return updated;
        })
      );
    },
    [schedulePersist, touchProject]
  );

  const deleteReference = useCallback(
    async (refId: string) => {
      const target = references.find((r) => r.id === refId);
      setReferences((prev) => prev.filter((r) => r.id !== refId));
      await deleteReferenceRecord(refId);
      if (target) touchProject(target.projectId);
    },
    [references, touchProject]
  );

  const focusBlockInScript = useCallback((sceneId: string, blockId: string) => {
    setSelectedSceneId(sceneId);
    setSelectedBlockId(blockId);
    setActiveNav('scripts');
  }, []);

  const focusShotInCinematography = useCallback((sceneId: string, shotId: string) => {
    setSelectedSceneId(sceneId);
    setSelectedShotId(shotId);
    setActiveNav('cinematography');
  }, []);

  const exportProjectJson = useCallback(async (projectId: string) => {
    const bundle = await exportProjectBundle(projectId);
    if (!bundle) return null;
    return JSON.stringify(bundle, null, 2);
  }, []);

  const exportWorkspaceJson = useCallback(async () => {
    const backup = await exportFullWorkspace();
    return JSON.stringify(backup, null, 2);
  }, []);

  const importJson = useCallback(
    async (raw: unknown) => {
      const res = await importJsonData(raw);
      if (res.ok) {
        await reloadFromDB();
      }
      return res;
    },
    [reloadFromDB]
  );

  const value: StudioContextValue = {
    loading,
    saveState,
    activeNav,
    setActiveNav,
    projects,
    scripts,
    scenes,
    blocks,
    shots,
    references,
    settings,
    activeProject,
    activeScript,
    projectScripts,
    scriptScenes,
    projectShots,
    projectReferences,
    selectedSceneId,
    setSelectedSceneId,
    selectedBlockId,
    setSelectedBlockId,
    selectedShotId,
    setSelectedShotId,
    focusBlockInScript,
    focusShotInCinematography,
    selectProject,
    createProject,
    updateProject,
    duplicateProject,
    deleteProject,
    selectScript,
    createScript,
    updateScript,
    createScene,
    updateScene,
    deleteScene,
    reorderScenes,
    createBlock,
    updateBlock,
    deleteBlock,
    moveBlock,
    createShot,
    updateShot,
    deleteShot,
    reorderShotsInScene,
    toggleShotBlockLink,
    createReference,
    updateReference,
    deleteReference,
    updateSettings,
    exportProjectJson,
    exportWorkspaceJson,
    importJson,
    reloadFromDB,
  };

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
};

export function useStudio(): StudioContextValue {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error('useStudio must be used inside StudioProvider');
  return ctx;
}
