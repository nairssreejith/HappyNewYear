import { REQUIRED_ANIMATION_CLIPS } from '../data/characterSpecs';
import type {
  CharacterAnimationState,
  CharacterId,
  Vec3Tuple,
} from '../types/experience';

/**
 * Canonical transition options used when requesting a character animation clip.
 */
export interface AnimationTransitionOptions {
  /** Crossfade duration in seconds (default: 0.32s) */
  fadeDuration?: number;
  /** Playback speed multiplier (default: 1.0, scaled cleanly during walk cycles) */
  playbackSpeed?: number;
  /** When true, bypasses the same-state deduplication guard */
  force?: boolean;
  /** Optional override controlling whether a one-shot clip returns to idle after completion */
  returnToIdle?: boolean;
}

export interface CharacterAnimationChannel {
  characterId: CharacterId;
  activeState: CharacterAnimationState;
  previousState: CharacterAnimationState | null;
  /** Queued next state held while an active crossfade finishes to prevent overlapping fades */
  queuedState: CharacterAnimationState | null;
  queuedOptions: AnimationTransitionOptions | null;
  transitionInProgress: boolean;
  transitionRemaining: number;
  fadeDuration: number;
  playbackSpeed: number;
  /** Increments strictly when a new animation transition is committed */
  transitionId: number;
  /** True when the clip should loop continuously (idle, walk, celebrate) */
  looping: boolean;
  /** True when the active walk clip is frozen in place without resetting its phase */
  walkPaused: boolean;
  /** World-space position the character should smoothly face (active photo or companion) */
  lookTarget: Vec3Tuple | null;
  /** Context tag explaining the current look target */
  lookTargetKind: 'path' | 'photo' | 'partner';
  /** True while this actor is executing an automated clip sequence test */
  isTestingClips: boolean;
}

export interface ClipTestStatus {
  running: boolean;
  characterId: CharacterId | null;
  currentClip: CharacterAnimationState | null;
  stepIndex: number;
  totalSteps: number;
  results: Array<{
    state: CharacterAnimationState;
    label: string;
    status: 'active' | 'tested' | 'missing-in-glb' | 'queued';
  }>;
}

export interface CharacterAnimationControllerSnapshot {
  channels: Record<CharacterId, CharacterAnimationChannel>;
  clipTest: ClipTestStatus;
}

/** Looping states that must cycle smoothly without abrupt resets */
export const LOOPING_ANIMATION_STATES: ReadonlySet<CharacterAnimationState> = new Set([
  'idle',
  'walk',
  'celebrate',
]);

/** Convenience map supporting either "surprise" or "surprised" callers */
export function normalizeAnimationState(
  input: CharacterAnimationState | 'surprise',
): CharacterAnimationState {
  return input === 'surprise' ? 'surprised' : input;
}

type Listener = () => void;

function createInitialChannel(
  characterId: CharacterId,
  initialState: CharacterAnimationState,
): CharacterAnimationChannel {
  return {
    characterId,
    activeState: initialState,
    previousState: null,
    queuedState: null,
    queuedOptions: null,
    transitionInProgress: false,
    transitionRemaining: 0,
    fadeDuration: 0.32,
    playbackSpeed: 1,
    transitionId: 0,
    looping: LOOPING_ANIMATION_STATES.has(initialState),
    walkPaused: false,
    lookTarget: null,
    lookTargetKind: 'path',
    isTestingClips: false,
  };
}

/**
 * Centralized Character Animation Controller.
 *
 * Manages per-character animation state, smooth crossfade locking (preventing
 * overlapping transitions or abrupt frame-0 resets), looping walk pacing,
 * photo/partner look targets, and sequential clip self-testing.
 */
export class CharacterAnimationController {
  private channels: Record<CharacterId, CharacterAnimationChannel>;
  private clipTest: ClipTestStatus = {
    running: false,
    characterId: null,
    currentClip: null,
    stepIndex: 0,
    totalSteps: REQUIRED_ANIMATION_CLIPS.length,
    results: [],
  };
  private listeners = new Set<Listener>();
  private testTimers: number[] = [];
  private cachedSnapshot: CharacterAnimationControllerSnapshot;

  constructor() {
    this.channels = {
      sreejith: createInitialChannel('sreejith', 'idle'),
      aswathy: createInitialChannel('aswathy', 'idle'),
    };
    this.cachedSnapshot = this.buildSnapshot();
  }

  private buildSnapshot(): CharacterAnimationControllerSnapshot {
    return {
      channels: {
        sreejith: { ...this.channels.sreejith },
        aswathy: { ...this.channels.aswathy },
      },
      clipTest: {
        ...this.clipTest,
        results: [...this.clipTest.results],
      },
    };
  }

  public subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private emit(): void {
    this.cachedSnapshot = this.buildSnapshot();
    this.listeners.forEach((listener) => listener());
  }

  public getSnapshot = (): CharacterAnimationControllerSnapshot => this.cachedSnapshot;

  public getChannel(characterId: CharacterId): CharacterAnimationChannel {
    return this.channels[characterId];
  }

  /**
   * Requests a transition to a target animation state.
   * Deduplicates same-state calls and queues rapid triggers while a crossfade
   * is actively completing so animations never overlap or snap abruptly.
   */
  public requestState(
    characterId: CharacterId,
    rawState: CharacterAnimationState | 'surprise',
    options: AnimationTransitionOptions = {},
  ): boolean {
    const nextState = normalizeAnimationState(rawState);
    const channel = this.channels[characterId];
    const fadeDuration = options.fadeDuration ?? 0.32;
    const playbackSpeed = options.playbackSpeed ?? 1;

    // Prevent abrupt resets when requesting the exact same already-playing clip
    if (
      !options.force &&
      !channel.transitionInProgress &&
      channel.activeState === nextState
    ) {
      if (channel.playbackSpeed !== playbackSpeed) {
        this.channels[characterId] = { ...channel, playbackSpeed };
        this.emit();
      }
      return false;
    }

    // If a crossfade is already active, queue the latest state cleanly instead of stacking fades
    if (channel.transitionInProgress && !options.force) {
      if (channel.activeState === nextState && !channel.queuedState) {
        return false;
      }
      this.channels[characterId] = {
        ...channel,
        queuedState: nextState,
        queuedOptions: options,
      };
      this.emit();
      return false;
    }

    this.commitTransition(characterId, nextState, fadeDuration, playbackSpeed);
    return true;
  }

  private commitTransition(
    characterId: CharacterId,
    nextState: CharacterAnimationState,
    fadeDuration: number,
    playbackSpeed: number,
  ): void {
    const prev = this.channels[characterId];
    this.channels[characterId] = {
      ...prev,
      previousState: prev.activeState,
      activeState: nextState,
      queuedState: null,
      queuedOptions: null,
      transitionInProgress: true,
      transitionRemaining: Math.max(0.05, fadeDuration),
      fadeDuration,
      playbackSpeed,
      transitionId: prev.transitionId + 1,
      looping: LOOPING_ANIMATION_STATES.has(nextState),
      walkPaused: false,
    };
    this.emit();
  }

  /**
   * Freezes or resumes the current walk clip at its exact playback time
   * without calling reset() or interrupting the stride phase.
   */
  public setWalkPaused(characterId: CharacterId, paused: boolean): void {
    const ch = this.channels[characterId];
    if (ch.walkPaused === paused) return;
    this.channels[characterId] = {
      ...ch,
      walkPaused: paused,
    };
    this.emit();
  }

  public setAllWalkPaused(paused: boolean): void {
    let changed = false;
    (['sreejith', 'aswathy'] as CharacterId[]).forEach((id) => {
      const ch = this.channels[id];
      if (ch.walkPaused !== paused) {
        this.channels[id] = { ...ch, walkPaused: paused };
        changed = true;
      }
    });
    if (changed) {
      this.emit();
    }
  }

  /**
   * Advances transition lock timers inside the R3F frame loop (zero allocations).
   * Once the current crossfade completes, commits any queued state cleanly.
   */
  public tick(deltaSeconds: number): void {
    let changed = false;
    (['sreejith', 'aswathy'] as CharacterId[]).forEach((id) => {
      const ch = this.channels[id];
      if (!ch.transitionInProgress) return;

      const remaining = ch.transitionRemaining - deltaSeconds;
      if (remaining > 0) {
        ch.transitionRemaining = remaining;
        return;
      }

      changed = true;
      if (ch.queuedState) {
        const next = ch.queuedState;
        const opts = ch.queuedOptions ?? {};
        this.commitTransition(id, next, opts.fadeDuration ?? 0.32, opts.playbackSpeed ?? 1);
      } else {
        this.channels[id] = {
          ...ch,
          transitionInProgress: false,
          transitionRemaining: 0,
        };
      }
    });

    if (changed) {
      this.emit();
    }
  }

  /**
   * Called by the character rig when a non-looping clip finishes playing.
   * Smoothly transitions back to idle (unless a newer clip or test is active).
   */
  public notifyClipFinished(
    characterId: CharacterId,
    finishedState: CharacterAnimationState,
  ): void {
    const channel = this.channels[characterId];
    if (channel.activeState !== finishedState) return;
    if (channel.looping || channel.isTestingClips) return;
    this.requestState(characterId, 'idle', { fadeDuration: 0.4 });
  }

  /**
   * Sets the world-space position a character should smoothly face (active
   * photograph during photo reveals, companion when interacting, or null to
   * follow the walking path tangent).
   */
  public setLookTarget(
    characterId: CharacterId,
    target: Vec3Tuple | null,
    kind: 'path' | 'photo' | 'partner',
  ): void {
    const ch = this.channels[characterId];
    const samePos =
      (ch.lookTarget === null && target === null) ||
      (ch.lookTarget !== null &&
        target !== null &&
        Math.abs(ch.lookTarget[0] - target[0]) < 0.01 &&
        Math.abs(ch.lookTarget[1] - target[1]) < 0.01 &&
        Math.abs(ch.lookTarget[2] - target[2]) < 0.01);

    if (samePos && ch.lookTargetKind === kind) return;

    this.channels[characterId] = {
      ...ch,
      lookTarget: target,
      lookTargetKind: kind,
    };
    this.emit();
  }

  /**
   * Runs a sequential audit across all 9 required animation states for a given
   * character so clips can be visually verified with zero overlap.
   */
  public startClipSequenceTest(
    characterId: CharacterId,
    availableStates: ReadonlySet<CharacterAnimationState> | null,
    onStepState?: (state: CharacterAnimationState) => void,
    stepDurationMs = 1500,
  ): void {
    this.stopClipSequenceTest();

    const results: ClipTestStatus['results'] = REQUIRED_ANIMATION_CLIPS.map((clip) => ({
      state: clip.state,
      label: clip.label,
      status:
        availableStates && !availableStates.has(clip.state)
          ? 'missing-in-glb'
          : 'queued',
    }));

    this.channels[characterId] = {
      ...this.channels[characterId],
      isTestingClips: true,
    };

    this.clipTest = {
      running: true,
      characterId,
      currentClip: results[0]?.state ?? null,
      stepIndex: 0,
      totalSteps: results.length,
      results,
    };
    this.emit();

    results.forEach((entry, idx) => {
      const timerId = window.setTimeout(() => {
        if (!this.clipTest.running || this.clipTest.characterId !== characterId) return;

        const updatedResults = this.clipTest.results.map((r, rIdx) => {
          if (r.status === 'missing-in-glb') return r;
          if (rIdx < idx) return { ...r, status: 'tested' as const };
          if (rIdx === idx) return { ...r, status: 'active' as const };
          return r;
        });

        this.clipTest = {
          ...this.clipTest,
          currentClip: entry.state,
          stepIndex: idx + 1,
          results: updatedResults,
        };

        if (entry.status !== 'missing-in-glb') {
          this.requestState(characterId, entry.state, { fadeDuration: 0.3, force: false });
          onStepState?.(entry.state);
        } else {
          this.emit();
        }

        // Complete sequence neatly back to idle after last step
        if (idx === results.length - 1) {
          const finishTimer = window.setTimeout(() => {
            if (!this.clipTest.running || this.clipTest.characterId !== characterId) return;
            const finalized = this.clipTest.results.map((r) =>
              r.status === 'active' ? { ...r, status: 'tested' as const } : r,
            );
            this.channels[characterId] = {
              ...this.channels[characterId],
              isTestingClips: false,
            };
            this.clipTest = {
              ...this.clipTest,
              running: false,
              currentClip: null,
              results: finalized,
            };
            this.requestState(characterId, 'idle', { fadeDuration: 0.35 });
            onStepState?.('idle');
            this.emit();
          }, stepDurationMs);
          this.testTimers.push(finishTimer);
        }
      }, idx * stepDurationMs);

      this.testTimers.push(timerId);
    });
  }

  public stopClipSequenceTest(): void {
    this.testTimers.forEach((id) => window.clearTimeout(id));
    this.testTimers = [];

    if (this.clipTest.characterId) {
      const id = this.clipTest.characterId;
      this.channels[id] = {
        ...this.channels[id],
        isTestingClips: false,
      };
    }

    if (this.clipTest.running) {
      this.clipTest = {
        ...this.clipTest,
        running: false,
        currentClip: null,
      };
      this.emit();
    }
  }
}

export const characterAnimationController = new CharacterAnimationController();
