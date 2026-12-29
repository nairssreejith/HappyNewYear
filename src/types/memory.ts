import type { CharacterAnimationState, CharacterId } from './experience';

/**
 * The six supported animated reveal frame styles for Aswathy's photographs.
 */
export type MemoryFrameType =
  | 'polaroid'
  | 'golden-frame'
  | 'glass-bubble'
  | 'magical-book'
  | 'lantern'
  | 'treasure-chest';

/**
 * Gentle synthesized audio cue identifiers played on memory reveal.
 */
export type MemorySoundId =
  | 'chime-soft'
  | 'chime-warm'
  | 'chime-bell'
  | 'chime-sparkle'
  | 'chime-page'
  | 'chime-chest'
  | 'chime-finale';

export interface MemoryTransitionConfig {
  /** Reveal animation duration in milliseconds */
  durationMs: number;
  /** Motion character for the reveal entrance */
  style?: 'gentle' | 'float' | 'bloom' | 'flip' | 'unfold';
  /** Optional delay before the frame begins revealing (ms) */
  enterDelayMs?: number;
}

/**
 * Data-driven schema for a single photograph memory.
 * Add, reorder, edit captions, or reassign chapters purely in `src/data/memories.ts`
 * without modifying any 3D scene or UI component code.
 */
export interface MemoryItem {
  /** Globally unique memory identifier */
  id: string;
  /** Runtime URL (e.g. "/assets/photos/aswathy-01.webp") or null while awaiting upload */
  imageSrc: string | null;
  /** Workspace-relative target path documented for drop-in asset production */
  expectedPath: string;
  /** Deterministic sequence order across the whole journey (1..N) */
  displayOrder: number;
  /** Chapter ID where this memory is assigned (matches ExperienceConfig.chapters[].id) */
  chapterId: string;
  /** Personalized message shown with the revealed photograph */
  caption: string;
  /** Optional short subtitle or place/moment note */
  subCaption?: string;
  /** Optional date or year tag (e.g. "Summer 2026") */
  dateLabel?: string;
  /** Animated reveal frame presentation */
  frameType: MemoryFrameType;
  /** Audio cue triggered when this photograph reveals */
  revealSound: MemorySoundId;
  /** Optional reaction poses triggered on Sreejith and/or Aswathy when revealed */
  characterReaction?: Partial<Record<CharacterId, CharacterAnimationState>>;
  /** Optional per-memory reveal transition timing */
  transition?: MemoryTransitionConfig;
  /** Hint used ONLY before the real image loads so awaiting slots match expected framing */
  orientationHint: 'portrait' | 'landscape' | 'square';
  /** Width / height fallback ratio used strictly before natural image dimensions load */
  aspectRatioHint: number;
  /** Accessible description for screen readers */
  alt: string;
}

export type MemoryAssetLoadStatus = 'awaiting' | 'loading' | 'loaded' | 'error';

export interface MemoryRecordState {
  status: MemoryAssetLoadStatus;
  revealed: boolean;
  revealedAt: number | null;
  naturalWidth?: number;
  naturalHeight?: number;
  naturalAspectRatio?: number;
  errorMessage?: string;
}

/**
 * Ordered steps driving the synchronized 3D MemoryStation glow & PhotoReveal
 * choreography (approach -> glow -> sound -> frame emerge -> photo -> caption -> ready).
 */
export type RevealSequencePhase =
  | 'idle'
  | 'glowing'
  | 'emerging'
  | 'photo'
  | 'caption'
  | 'ready';

export interface MemoryRegistrySnapshot {
  orderedIds: string[];
  revealedIds: string[];
  activeMemoryId: string | null;
  viewerOpen: boolean;
  revealPhase: RevealSequencePhase;
  revealRunId: number;
  glowingChapterId: string | null;
  autoContinueOnComplete: boolean;
  previewUrls: Record<string, string>;
  records: Record<string, MemoryRecordState>;
}
