export type Vec3Tuple = [number, number, number];

export type ExperienceMode = 'intro' | 'playing' | 'paused' | 'manual' | 'finale';

export type StoryPhase =
  | 'chapter1-invitation'
  | 'door-opening'
  | 'chapter2-intro'
  | 'journey';

export type CameraPreset =
  | 'establishing'
  | 'tracking'
  | 'side'
  | 'closeup'
  | 'focus'
  | 'overview';

export type LightingPresetId = 'auto' | 'twilight' | 'moonlit' | 'golden-glow' | 'finale-midnight';

export type EnvironmentZoneId =
  | 'forest-entrance'
  | 'memory-pathway'
  | 'magical-playground'
  | 'wishing-tree'
  | 'fireworks-overlook';

export type CharacterId = 'sreejith' | 'aswathy';

/**
 * Standardized skeletal animation clip names expected in supplied GLB character files.
 * Exact clip aliases can be remapped per character in CharacterConfig.clipMap.
 */
export type CharacterAnimationState =
  | 'idle'
  | 'walk'
  | 'wave'
  | 'lookAround'
  | 'turnTowardPartner'
  | 'laugh'
  | 'point'
  | 'surprised'
  | 'celebrate';

/**
 * Standardized facial expression morph target (blendshape) groups.
 * Maps gracefully onto Blender shape keys, ARKit, or VRM presets when present.
 */
export type FacialExpressionKey =
  | 'neutral'
  | 'smile'
  | 'laugh'
  | 'surprised'
  | 'blink'
  | 'browRaise';

export type AssetCategory = 'character' | 'environment' | 'photo' | 'audio' | 'texture';

export type AssetStatus = 'procedural-ready' | 'awaiting-asset' | 'loading' | 'loaded' | 'error';

export type QualityTier = 'high' | 'balanced' | 'limited' | 'unavailable';

export interface CameraKeyframe {
  position: Vec3Tuple;
  target: Vec3Tuple;
  fov?: number;
}

export interface ChapterPhotoConfig {
  /** Expected public URL once the real photo is supplied, e.g. /assets/photos/memory-01.webp */
  src: string | null;
  expectedPath: string;
  alt: string;
  caption: string;
  dateLabel?: string;
  aspectRatio: '3:4' | '4:3' | '1:1';
}

export interface ChapterConfig {
  id: string;
  index: number;
  zoneId: EnvironmentZoneId;
  chapterNumber: string;
  title: string;
  subtitle: string;
  message: string;
  authorNote?: string;
  /** Normalized progress along the story spline [0, 1] */
  splineProgress: number;
  /** Lateral side of the path where the chapter frame pedestal is placed */
  side: 'left' | 'right';
  /** Distance from path centerline in meters */
  lateralOffset: number;
  /** Accent hex used subtly by the chapter's lantern glow */
  accentHex: string;
  /** Preferred environmental lighting mood when in Auto preset */
  lightingMood: Exclude<LightingPresetId, 'auto'>;
  /** Target skeletal animation states when actors arrive at this chapter */
  characterPoses: Record<CharacterId, CharacterAnimationState>;
  /** Optional custom camera framing when focused on this stop */
  cameraFocus?: CameraKeyframe;
  /** Photo slot metadata (null src keeps honest awaiting-asset state) */
  photo: ChapterPhotoConfig | null;
  /** Optional audio cue ID triggered on arrival */
  audioCueId?: string;
}

export interface CharacterConfig {
  id: CharacterId;
  displayName: string;
  roleLabel: string;
  /** Reviewed reference photo supplied by the user */
  referencePhotoUrl: string;
  /** Public URL to the Draco/Meshopt-compressed GLB once supplied; null keeps slot in awaiting state */
  modelUrl: string | null;
  /** Runtime URL served by Vite/static host (e.g. /assets/characters/sreejith.png) */
  runtimePath: string;
  /** Workspace-relative expected file path for asset production */
  expectedPath: string;
  /** Lateral offset from the path centerline so both walk side-by-side */
  laneOffset: number;
  /** Uniform scale multiplier applied after loading the GLB */
  scale: number;
  /** Target character height in meters for proportion validation */
  targetHeightMeters: number;
  /** Y-axis rotation offset (radians) if the exported GLB does not face +Z */
  headingOffsetRad: number;
  /** Accent ring color for the awaiting-asset ground marker */
  markerColor: string;
  /** Maps canonical state names to actual clip names inside the supplied GLB */
  clipMap: Record<CharacterAnimationState, string[]>;
  /** Maps canonical facial expression keys to morph target / blendshape aliases */
  morphMap: Record<Exclude<FacialExpressionKey, 'neutral'>, string[]>;
}

export interface GLBValidationReport {
  characterId: CharacterId;
  sourceLabel: string;
  meshCount: number;
  triangleCount: number;
  withinTriangleBudget: boolean;
  hasSkeleton: boolean;
  boneCount: number;
  heightMeters: number;
  groundedAtOrigin: boolean;
  detectedClips: string[];
  matchedStates: CharacterAnimationState[];
  missingStates: CharacterAnimationState[];
  detectedMorphTargets: string[];
  matchedExpressions: Array<Exclude<FacialExpressionKey, 'neutral'>>;
  textureCount: number;
  warnings: string[];
}

export interface CharacterOutfitSwatch {
  item: string;
  description: string;
  hex: string;
}

export interface CharacterSpecProfile {
  id: CharacterId;
  displayName: string;
  referencePhotoUrl: string;
  photoStatus: 'reviewed' | 'awaiting-photo';
  visualDirection: string;
  likenessFeatures: string[];
  hairAndFacialHair: string;
  skinToneNote: string;
  expressionDirection: string;
  outfitConcept: string;
  outfitPalette: CharacterOutfitSwatch[];
  signatureDetails: string[];
  targetHeightMeters: number;
}

export interface ExperienceMeta {
  title: string;
  subtitle: string;
  creator: string;
  recipient: string;
  targetYear: number;
  dedication: string;
}

export interface ExperienceConfig {
  meta: ExperienceMeta;
  /** Control points forming the CatmullRomCurve3 walking trail */
  pathWaypoints: Vec3Tuple[];
  /** Number of seconds to travel from 0 -> 1 in continuous playback */
  journeyDurationSeconds: number;
  /** Lantern spacing along the curve */
  lanternCount: number;
  /** Default camera configurations per preset */
  cameras: Record<'establishing' | 'tracking' | 'overview', CameraKeyframe>;
  /** Data-driven character rig configurations */
  characters: Record<CharacterId, CharacterConfig>;
  /** Ordered story chapters along the trail */
  chapters: ChapterConfig[];
  /** Optional background soundtrack configuration */
  soundtrack: {
    url: string | null;
    expectedPath: string;
    title: string;
    volume: number;
  };
}

export interface AssetManifestItem {
  id: string;
  label: string;
  category: AssetCategory;
  expectedPath: string;
  required: boolean;
  status: AssetStatus;
  formatSpec: string;
  budgetNote: string;
  notes: string;
  runtimeUrl: string | null;
  errorMessage?: string;
}

export interface LoadingState {
  phase: 'initializing' | 'probing' | 'loading-assets' | 'ready' | 'error';
  progress: number; // 0..100
  message: string;
  isComplete: boolean;
  loadedCount: number;
  totalCount: number;
  errors: string[];
}

export interface AudioState {
  enabled: boolean;
  muted: boolean;
  volume: number;
  trackStatus: 'awaiting-asset' | 'loading' | 'ready' | 'error';
  lastCue: string | null;
}

export interface WebGLCapabilities {
  supported: boolean;
  isSoftwareGl: boolean;
  tier: QualityTier;
  rendererName: string;
  maxTextureSize: number;
  prefersReducedMotion: boolean;
  contextLost: boolean;
  reason?: string;
}

export interface ActorRuntimeState {
  position: Vec3Tuple;
  rotationY: number;
  animation: CharacterAnimationState;
}

export interface StationArrivalState {
  atStation: boolean;
  stationIndex: number | null;
  awaitingContinue: boolean;
  interactionCompleted: boolean;
  visitedIndices: number[];
}

export interface ExperienceState {
  mode: ExperienceMode;
  storyPhase: StoryPhase;
  dialogueIndex: number;
  activeChapterIndex: number;
  /** Continuous normalized progress along the path [0, 1] */
  progress: number;
  /** Constant walking speed in world meters per second */
  walkSpeedMps: number;
  cameraPreset: CameraPreset;
  customCameraFocus: CameraKeyframe | null;
  cameraTransitionId: number;
  arrival: StationArrivalState;
  lastArrivalEventId: number;
  lightingPreset: LightingPresetId;
  activeCardId: string | null;
  controlsCollapsed: boolean;
  manifestOpen: boolean;
  useFallback2D: boolean;
  actors: Record<CharacterId, ActorRuntimeState>;
  /** Optional blob URLs attached via the local GLB test importer before committing files */
  previewModelUrls: Partial<Record<CharacterId, string>>;
  /** Live GLB diagnostics populated once a model is imported or loaded */
  characterReports: Partial<Record<CharacterId, GLBValidationReport>>;
  audio: AudioState;
  loading: LoadingState;
  capabilities: WebGLCapabilities;
  assets: Record<string, AssetManifestItem>;
}
