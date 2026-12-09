export type ProductionStatus = 'not_started' | 'planning' | 'in_progress' | 'completed';

export type ScriptBlockType =
  | 'scene_heading'
  | 'action'
  | 'character'
  | 'dialogue'
  | 'parenthetical'
  | 'transition'
  | 'paragraph'
  | 'heading';

export interface Project {
  id: string;
  title: string;
  description: string;
  coverImage: string;
  status: ProductionStatus;
  createdAt: number;
  updatedAt: number;
}

export interface Script {
  id: string;
  projectId: string;
  title: string;
  description: string;
  createdAt: number;
  updatedAt: number;
}

export interface Scene {
  id: string;
  projectId: string;
  scriptId: string;
  order: number;
  heading: string;
  summary: string;
  createdAt: number;
  updatedAt: number;
}

export interface ScriptBlock {
  id: string;
  projectId: string;
  scriptId: string;
  sceneId: string;
  order: number;
  type: ScriptBlockType;
  contentHtml: string;
  plainText: string;
  updatedAt: number;
}

export interface ShotReferenceLink {
  id: string;
  title: string;
  url: string;
  type: 'image' | 'video' | 'other';
}

export interface ProductionChecklistItem {
  id: string;
  label: string;
  done: boolean;
  isCustom?: boolean;
}

export interface Shot {
  id: string;
  projectId: string;
  scriptId: string;
  sceneId: string;
  scriptBlockIds: string[];
  order: number;
  shotNumber: string;
  title: string;
  description: string;
  shotSize: string;
  cameraAngle: string;
  cameraMovement: string;
  lensFocalLength: string;
  cameraPosition: string;
  lightingSetup: string;
  colorGradingNotes: string;
  environmentDetails: string;
  propsAndObjects: string;
  visualEffects: string;
  audioNotes: string;
  unityInstructions: string;
  renderPipeline?: 'HDRP' | 'URP' | 'Built-in';
  fps?: number;
  durationSec?: number;
  blendType?: string;
  referenceUrls: ShotReferenceLink[];
  productionStatus: ProductionStatus;
  checklist: ProductionChecklistItem[];
  createdAt: number;
  updatedAt: number;
}

export type ReferenceKind = 'image' | 'youtube' | 'video' | 'website' | 'palette' | 'note';

export interface ReferenceItem {
  id: string;
  projectId: string;
  sceneId: string | null;
  shotId: string | null;
  kind: ReferenceKind;
  title: string;
  description: string;
  url: string;
  thumbnailUrl: string;
  colors: string[];
  tags: string[];
  createdAt: number;
  updatedAt: number;
}

export interface AppSettings {
  id: 'app_settings';
  activeProjectId: string | null;
  activeScriptId: string | null;
  defaultFontSize: number;
  autosaveDelayMs: number;
  showBlockIds: boolean;
  compactMode: boolean;
  accentColor: string;
}

export type NavSection =
  | 'projects'
  | 'scripts'
  | 'cinematography'
  | 'references'
  | 'production'
  | 'split'
  | 'settings';

export interface ProjectBundle {
  schemaVersion: number;
  exportedAt: number;
  type: 'aitherjam_project';
  project: Project;
  scripts: Script[];
  scenes: Scene[];
  blocks: ScriptBlock[];
  shots: Shot[];
  references: ReferenceItem[];
}

export interface WorkspaceBackup {
  schemaVersion: number;
  exportedAt: number;
  type: 'aitherjam_workspace';
  projects: Project[];
  scripts: Script[];
  scenes: Scene[];
  blocks: ScriptBlock[];
  shots: Shot[];
  references: ReferenceItem[];
  settings?: AppSettings;
}
