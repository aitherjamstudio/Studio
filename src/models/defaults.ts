import type {
  AppSettings,
  ProductionChecklistItem,
  ProductionStatus,
  Project,
  ProjectBundle,
  ReferenceItem,
  Scene,
  Script,
  ScriptBlock,
  ScriptBlockType,
  Shot,
} from './types';

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export const DEFAULT_SETTINGS: AppSettings = {
  id: 'app_settings',
  activeProjectId: null,
  activeScriptId: null,
  defaultFontSize: 15,
  autosaveDelayMs: 450,
  showBlockIds: false,
  compactMode: false,
  accentColor: '#d49b54',
};

export const PRODUCTION_STATUS_LABELS: Record<ProductionStatus, string> = {
  not_started: 'Not started',
  planning: 'Planning',
  in_progress: 'In progress',
  completed: 'Completed',
};

export const SCRIPT_BLOCK_TYPE_LABELS: Record<ScriptBlockType, string> = {
  scene_heading: 'Scene Heading',
  action: 'Action',
  character: 'Character',
  dialogue: 'Dialogue',
  parenthetical: 'Parenthetical',
  transition: 'Transition',
  heading: 'Heading',
  paragraph: 'Paragraph',
};

export const SHOT_SIZE_OPTIONS = [
  'Extreme Wide',
  'Wide',
  'Full',
  'Medium Wide',
  'Medium',
  'Medium Close-Up',
  'Close-Up',
  'Extreme Close-Up',
  'Insert',
  'Two-Shot',
];

export const CAMERA_ANGLE_OPTIONS = [
  'Eye Level',
  'Low Angle',
  'High Angle',
  'Over-the-Shoulder',
  'POV',
  'Dutch Angle',
  "Overhead / Bird's Eye",
  "Worm's Eye",
];

export const CAMERA_MOVEMENT_OPTIONS = [
  'Static Virtual Camera',
  'Cinemachine Dolly Track',
  'Cinemachine FreeLook / Orbit',
  'Cinemachine Target Group',
  'Timeline Keyframed Path',
  'Handheld Noise (Perlin)',
  'First-Person / POV Rig',
  'Spline Fly-Through',
  'Push-In (FOV / Dolly)',
  'Pull-Out (FOV / Dolly)',
];

export const BLEND_TYPE_OPTIONS = [
  'Cut',
  'EaseInOut (0.5s)',
  'EaseInOut (1.0s)',
  'Linear',
  'HardIn',
  'HardOut',
];

export function createDefaultShotChecklist(): ProductionChecklistItem[] {
  return [
    { id: createId('chk'), label: 'Unity scene & blockout ready', done: false },
    { id: createId('chk'), label: '3D assets, characters & animations imported', done: false },
    { id: createId('chk'), label: 'Lighting, fog & Volume profile set', done: false },
    { id: createId('chk'), label: 'Cinemachine camera & Timeline keyframed', done: false },
    { id: createId('chk'), label: 'VFX Graph & shaders completed', done: false },
    { id: createId('chk'), label: 'Audio & SFX synced on Timeline', done: false },
    { id: createId('chk'), label: 'Rendered via Unity Recorder & final edit', done: false },
  ];
}

export function createEmptyShot(
  projectId: string,
  scriptId: string,
  sceneId: string,
  order: number,
  scriptBlockIds: string[] = []
): Shot {
  const now = Date.now();
  const num = String(order + 1).padStart(2, '0');
  return {
    id: createId('shot'),
    projectId,
    scriptId,
    sceneId,
    scriptBlockIds,
    order,
    shotNumber: num,
    title: `Shot ${num}`,
    description: '',
    shotSize: 'Medium',
    cameraAngle: 'Eye Level',
    cameraMovement: 'Static Virtual Camera',
    lensFocalLength: '35mm f/2.0',
    cameraPosition: '',
    lightingSetup: '',
    colorGradingNotes: '',
    environmentDetails: '',
    propsAndObjects: '',
    visualEffects: '',
    audioNotes: '',
    unityInstructions: '',
    renderPipeline: 'HDRP',
    fps: 24,
    durationSec: 4,
    blendType: 'EaseInOut (0.5s)',
    referenceUrls: [],
    productionStatus: 'not_started',
    checklist: createDefaultShotChecklist(),
    createdAt: now,
    updatedAt: now,
  };
}

export function createDemoProjectBundle(): ProjectBundle {
  const now = Date.now();
  const projectId = createId('proj');
  const scriptId = createId('scr');
  const scene1Id = createId('scn');
  const scene2Id = createId('scn');

  const b1 = createId('blk');
  const b2 = createId('blk');
  const b3 = createId('blk');
  const b4 = createId('blk');
  const b5 = createId('blk');
  const b6 = createId('blk');

  const s1 = createId('shot');
  const s2 = createId('shot');
  const s3 = createId('shot');

  const project: Project = {
    id: projectId,
    title: 'The Quiet Corridor',
    description:
      'Atmospheric sci-fi short film exploring memory, brutalist architecture, and volumetric tungsten lighting in Unity HDRP.',
    coverImage:
      'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80',
    status: 'in_progress',
    createdAt: now - 86400000 * 3,
    updatedAt: now - 3600000,
  };

  const scripts: Script[] = [
    {
      id: scriptId,
      projectId,
      title: 'Episode 01 — Shooting Script',
      description: 'Locked draft for Unity blockout and virtual camera pass.',
      createdAt: now - 86400000 * 3,
      updatedAt: now - 3600000,
    },
  ];

  const scenes: Scene[] = [
    {
      id: scene1Id,
      projectId,
      scriptId,
      order: 0,
      heading: 'INT. ABANDONED CORRIDOR - NIGHT',
      summary: 'Kael enters the flooded concrete wing, searching for the power relay.',
      createdAt: now - 86400000 * 3,
      updatedAt: now - 3600000,
    },
    {
      id: scene2Id,
      projectId,
      scriptId,
      order: 1,
      heading: 'INT. RELAY CHAMBER - CONTINUOUS',
      summary: 'The auxiliary terminal flickers to life, revealing an old log.',
      createdAt: now - 86400000 * 2,
      updatedAt: now - 3600000,
    },
  ];

  const blocks: ScriptBlock[] = [
    {
      id: b1,
      projectId,
      scriptId,
      sceneId: scene1Id,
      order: 0,
      type: 'action',
      contentHtml:
        '<p>A man slowly walks through an <strong>abandoned corridor</strong>. Shallow water mirrors the dying amber emergency strips overhead.</p>',
      plainText:
        'A man slowly walks through an abandoned corridor. Shallow water mirrors the dying amber emergency strips overhead.',
      updatedAt: now - 3600000,
    },
    {
      id: b2,
      projectId,
      scriptId,
      sceneId: scene1Id,
      order: 1,
      type: 'action',
      contentHtml:
        '<p>His gloved hand trails along the damp concrete wall, brushing past rusted conduit pipes.</p>',
      plainText:
        'His gloved hand trails along the damp concrete wall, brushing past rusted conduit pipes.',
      updatedAt: now - 3600000,
    },
    {
      id: b3,
      projectId,
      scriptId,
      sceneId: scene1Id,
      order: 2,
      type: 'character',
      contentHtml: '<p>KAEL</p>',
      plainText: 'KAEL',
      updatedAt: now - 3600000,
    },
    {
      id: b4,
      projectId,
      scriptId,
      sceneId: scene1Id,
      order: 3,
      type: 'dialogue',
      contentHtml: '<p>Relay three should still be drawing reserve power...</p>',
      plainText: 'Relay three should still be drawing reserve power...',
      updatedAt: now - 3600000,
    },
    {
      id: b5,
      projectId,
      scriptId,
      sceneId: scene1Id,
      order: 4,
      type: 'transition',
      contentHtml: '<p>CUT TO:</p>',
      plainText: 'CUT TO:',
      updatedAt: now - 3600000,
    },
    {
      id: b6,
      projectId,
      scriptId,
      sceneId: scene2Id,
      order: 0,
      type: 'action',
      contentHtml:
        '<p>A heavy blast door yawns open. Dust motes drift through a single shaft of cold cyan light.</p>',
      plainText:
        'A heavy blast door yawns open. Dust motes drift through a single shaft of cold cyan light.',
      updatedAt: now - 3600000,
    },
  ];

  const c1 = createDefaultShotChecklist();
  c1[0].done = true;
  c1[1].done = true;
  c1[2].done = true;
  c1[3].done = true;

  const c2 = createDefaultShotChecklist();
  c2[0].done = true;
  c2[1].done = true;

  const shots: Shot[] = [
    {
      id: s1,
      projectId,
      scriptId,
      sceneId: scene1Id,
      scriptBlockIds: [b1],
      order: 0,
      shotNumber: '01',
      title: 'Wide establishing shot',
      description: 'Symmetrical one-point perspective down the flooded corridor as Kael enters from deep shadow.',
      shotSize: 'Wide',
      cameraAngle: 'Eye Level',
      cameraMovement: 'Static Virtual Camera',
      lensFocalLength: '24mm Anamorphic f/2.8',
      renderPipeline: 'HDRP',
      fps: 24,
      durationSec: 5,
      blendType: 'Cut',
      cameraPosition: 'Locked tripod at 1.4m height, centered on corridor axis.',
      lightingSetup: 'Overhead flickering 2700K sodium tubes, volumetric fog density 0.04, rim bounce off wet floor.',
      colorGradingNotes: 'Crushed blacks, warm amber highlights, desaturated teal shadows.',
      environmentDetails: 'Brutalist concrete ribs, 2cm standing water plane with planar reflection.',
      propsAndObjects: 'Rusted wall conduits, warning stencil decals, fallen ceiling tiles.',
      visualEffects: 'Subtle dust particles + subtle lens bloom on overhead practicals.',
      audioNotes: 'Distant water drips, low 60Hz electrical hum, echoing footsteps.',
      unityInstructions: 'HDRP CinemachineVirtualCamera_01; enable PlanarReflectionProbe on floor mesh; Fog volume attenuation 18m.',
      referenceUrls: [],
      productionStatus: 'in_progress',
      checklist: c1,
      createdAt: now - 86400000 * 2,
      updatedAt: now - 3600000,
    },
    {
      id: s2,
      projectId,
      scriptId,
      sceneId: scene1Id,
      scriptBlockIds: [b1],
      order: 1,
      shotNumber: '02',
      title: 'Tracking shot from behind',
      description: 'Slow dolly follow 1.5m behind Kael’s right shoulder as he moves deeper into the corridor.',
      shotSize: 'Medium Wide',
      cameraAngle: 'Over-the-Shoulder',
      cameraMovement: 'Cinemachine Dolly Track',
      lensFocalLength: '35mm f/2.0',
      renderPipeline: 'HDRP',
      fps: 24,
      durationSec: 4.5,
      blendType: 'EaseInOut (0.5s)',
      cameraPosition: 'Cinemachine Dolly Cart on spline track, slight Dutch 2°.',
      lightingSetup: 'Practical rim light grazing Kael’s jacket; background falls off into darkness.',
      colorGradingNotes: 'Match Shot 01 LUT; lift midtones slightly on jacket texture.',
      environmentDetails: 'Same corridor spline; add condensation droplets near foreground.',
      propsAndObjects: 'Kael backpack beacon (dim red LED).',
      visualEffects: 'Shallow DOF focus pull from back of neck to distant doorway.',
      audioNotes: 'Closer cloth rustle and steady breathing.',
      unityInstructions: 'Animate CinemachineDollyCart speed 0.85 m/s; TrackTarget = Kael_Spine_02.',
      referenceUrls: [],
      productionStatus: 'planning',
      checklist: c2,
      createdAt: now - 86400000 * 2,
      updatedAt: now - 3600000,
    },
    {
      id: s3,
      projectId,
      scriptId,
      sceneId: scene1Id,
      scriptBlockIds: [b2],
      order: 2,
      shotNumber: '03',
      title: 'Close-up of his hand touching the wall',
      description: 'Intimate macro-style profile of Kael’s gloved fingertips skimming wet concrete.',
      shotSize: 'Close-Up',
      cameraAngle: 'Eye Level',
      cameraMovement: 'Cinemachine Dolly Track',
      lensFocalLength: '85mm Macro f/1.8',
      renderPipeline: 'HDRP',
      fps: 24,
      durationSec: 3,
      blendType: 'EaseInOut (0.5s)',
      cameraPosition: '15cm off wall surface, tracking laterally at hand speed.',
      lightingSetup: 'Side raking key light to emphasize concrete pores and moisture sheen.',
      colorGradingNotes: 'High micro-contrast; cool-neutral concrete vs warm skin/glove highlights.',
      environmentDetails: 'High-res tessellated wall decal section.',
      propsAndObjects: 'Tactical worn leather glove, exposed copper conduit.',
      visualEffects: 'Water droplets catching specular highlight.',
      audioNotes: 'Tactile scrape of glove against damp concrete.',
      unityInstructions: 'Use 85mm physical camera preset; enable Contact Shadows on directional/spot light.',
      referenceUrls: [],
      productionStatus: 'not_started',
      checklist: createDefaultShotChecklist(),
      createdAt: now - 86400000,
      updatedAt: now - 3600000,
    },
  ];

  const references: ReferenceItem[] = [
    {
      id: createId('ref'),
      projectId,
      sceneId: scene1Id,
      shotId: s1,
      kind: 'palette',
      title: 'Sodium & Concrete Nocturne',
      description: 'Primary corridor palette: deep charcoal shadows, oxidized rust, and 2700K amber practicals.',
      url: '',
      thumbnailUrl: '',
      colors: ['#0E1014', '#1C222B', '#3E4C59', '#9E6234', '#E09F5A'],
      tags: ['lighting', 'corridor', 'palette'],
      createdAt: now - 86400000,
      updatedAt: now - 3600000,
    },
    {
      id: createId('ref'),
      projectId,
      sceneId: scene1Id,
      shotId: null,
      kind: 'image',
      title: 'Brutalist Concrete Corridor Study',
      description: 'Reference for wet floor specular reflections and overhead ceiling rib spacing.',
      url: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80',
      thumbnailUrl:
        'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=70',
      colors: [],
      tags: ['architecture', 'unity', 'mood'],
      createdAt: now - 86400000,
      updatedAt: now - 3600000,
    },
  ];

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
