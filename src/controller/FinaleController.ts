import { useSyncExternalStore } from 'react';
import type { MemoryItem } from '../types/memory';
import { characterAnimationController } from './CharacterAnimationController';
import { memoryRegistry } from './MemoryRegistry';

export type FinalePhase = 'idle' | 'final-walk' | 'countdown' | 'fireworks' | 'letter';

export const FINAL_WALK_MESSAGES: ReadonlyArray<string> = [
  'Funny how a year can be filled with so many little moments.',
  'Some make us laugh.',
  'Some make us think.',
  'And some remind us how lucky we are to have certain people around.',
];

export const FINALE_LETTER_PARAGRAPHS: ReadonlyArray<string> = [
  'Dear Aswathy,',
  'Another year, another chapter, and hopefully a whole lot of beautiful memories waiting to happen.',
  'I hope 2027 brings you endless reasons to smile, the courage to chase everything you dream about, and the happiness you truly deserve.',
  'Stay the same wonderful person, keep smiling, keep laughing and never lose that little spark that makes you... you.',
  "Here's to a beautiful year ahead!",
  'Happy New Year, Aswathy!',
  '— Sreejith',
];

export interface FinaleSnapshot {
  active: boolean;
  phase: FinalePhase;
  messageIndex: number;
  montageQueueIds: string[];
  montageIndex: number;
  activeMontageId: string | null;
  countdownValue: number;
  fireworksBurstCount: number;
  letterVisible: boolean;
}

type Listener = () => void;
type SoundHandler = (cueId: string) => void;
type ClimaxHandler = (enabled: boolean) => void;
type HilltopCallback = () => void;

/**
 * Orchestrates Chapter 6 (The Final Walk) and Chapter 7 (New Year Finale):
 * - Automated final walk toward the hilltop overlook with rear tracking camera.
 * - Progressive 4-line reflective narration + floating montage revealing EVERY
 *   remaining unrevealed photograph before the countdown begins.
 * - Warm music climax transition, 5..4..3..2..1 countdown, synchronized Three.js
 *   fireworks celebration, "HAPPY NEW YEAR 2027" reveal, full personalized letter
 *   from Sreejith to Aswathy, and waving finale pose.
 */
export class FinaleController {
  private active = false;
  private phase: FinalePhase = 'idle';
  private messageIndex = 0;
  private montageQueue: MemoryItem[] = [];
  private montageIndex = -1;
  private countdownValue = 5;
  private fireworksBurstCount = 0;
  private letterVisible = false;

  private timers: number[] = [];
  private listeners = new Set<Listener>();
  private soundHandler: SoundHandler | null = null;
  private climaxHandler: ClimaxHandler | null = null;
  private hilltopCallback: HilltopCallback | null = null;
  private cachedSnapshot: FinaleSnapshot;

  constructor() {
    this.cachedSnapshot = this.buildSnapshot();
  }

  private buildSnapshot(): FinaleSnapshot {
    const activeItem =
      this.montageIndex >= 0 && this.montageIndex < this.montageQueue.length
        ? this.montageQueue[this.montageIndex]
        : null;
    return {
      active: this.active,
      phase: this.phase,
      messageIndex: this.messageIndex,
      montageQueueIds: this.montageQueue.map((m) => m.id),
      montageIndex: this.montageIndex,
      activeMontageId: activeItem?.id ?? null,
      countdownValue: this.countdownValue,
      fireworksBurstCount: this.fireworksBurstCount,
      letterVisible: this.letterVisible,
    };
  }

  private emit(): void {
    this.cachedSnapshot = this.buildSnapshot();
    this.listeners.forEach((l) => l());
  }

  private clearTimers(): void {
    for (const id of this.timers) {
      window.clearTimeout(id);
    }
    this.timers = [];
  }

  public subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public getSnapshot = (): FinaleSnapshot => this.cachedSnapshot;

  public setSoundHandler(handler: SoundHandler): void {
    this.soundHandler = handler;
  }

  public setClimaxHandler(handler: ClimaxHandler): void {
    this.climaxHandler = handler;
  }

  public setHilltopCallback(handler: HilltopCallback): void {
    this.hilltopCallback = handler;
  }

  /**
   * Begins Chapter 6: The Final Walk toward the hilltop viewpoint.
   * Collects every remaining unrevealed photograph so 100% of photos appear
   * in the floating-memory montage before Chapter 7 starts.
   */
  public startFinalWalk(): void {
    this.clearTimers();
    memoryRegistry.closeViewer();

    const unrevealed = memoryRegistry.getUnrevealedMemories();
    this.montageQueue = unrevealed;
    this.montageIndex = unrevealed.length > 0 ? 0 : -1;
    this.active = true;
    this.phase = 'final-walk';
    this.messageIndex = 0;
    this.countdownValue = 5;
    this.fireworksBurstCount = 0;
    this.letterVisible = false;

    // Preload montage images smoothly
    unrevealed.forEach((m) => memoryRegistry.preloadMemoryImage(m.id));
    if (unrevealed[0]) {
      memoryRegistry.markRevealed(unrevealed[0].id);
    }

    characterAnimationController.setAllWalkPaused(false);
    characterAnimationController.requestState('sreejith', 'walk', {
      fadeDuration: 0.4,
      playbackSpeed: 0.92,
    });
    characterAnimationController.requestState('aswathy', 'walk', {
      fadeDuration: 0.4,
      playbackSpeed: 0.92,
    });
    characterAnimationController.setLookTarget('sreejith', null, 'path');
    characterAnimationController.setLookTarget('aswathy', null, 'path');

    this.soundHandler?.('chime-warm');
    this.emit();

    this.scheduleFinalWalkProgression();
  }

  private scheduleFinalWalkProgression(): void {
    // 4 progressive reflective messages across ~14.4s
    const msgDuration = 3600;
    FINAL_WALK_MESSAGES.forEach((_, idx) => {
      if (idx === 0) return;
      const t = window.setTimeout(() => {
        if (!this.active || this.phase !== 'final-walk') return;
        this.messageIndex = idx;
        this.soundHandler?.('chime-soft');
        this.emit();
      }, idx * msgDuration);
      this.timers.push(t);
    });

    // Pace remaining unrevealed montage photos evenly across the final walk
    const totalWalkMs = FINAL_WALK_MESSAGES.length * msgDuration + 1200;
    const count = this.montageQueue.length;
    if (count > 1) {
      const perPhotoMs = Math.max(1500, Math.floor((totalWalkMs - 1400) / count));
      for (let i = 1; i < count; i += 1) {
        const t = window.setTimeout(() => {
          if (!this.active || this.phase !== 'final-walk') return;
          this.montageIndex = i;
          const item = this.montageQueue[i];
          if (item) {
            memoryRegistry.markRevealed(item.id);
          }
          this.emit();
        }, i * perPhotoMs);
        this.timers.push(t);
      }
    }

    const totalMontageMs =
      count > 0 ? Math.max(totalWalkMs, count * 1650 + 1200) : totalWalkMs;

    const toCountdown = window.setTimeout(() => {
      if (!this.active || this.phase !== 'final-walk') return;
      this.startCountdown();
    }, totalMontageMs);
    this.timers.push(toCountdown);
  }

  /**
   * Transitions directly into Chapter 7: hilltop viewpoint, climax music,
   * ensuring every remaining photo has been marked revealed, then 5..4..3..2..1.
   */
  public startCountdown(): void {
    this.clearTimers();

    // Guarantee every uploaded photograph is accounted for before fireworks begin
    const remaining = memoryRegistry.getUnrevealedMemories();
    remaining.forEach((m) => memoryRegistry.markRevealed(m.id));

    this.active = true;
    this.phase = 'countdown';
    this.montageIndex = -1;
    this.countdownValue = 5;
    this.letterVisible = false;

    this.climaxHandler?.(true);
    this.hilltopCallback?.();

    characterAnimationController.requestState('sreejith', 'lookAround', { fadeDuration: 0.35 });
    characterAnimationController.requestState('aswathy', 'surprised', { fadeDuration: 0.35 });
    characterAnimationController.setLookTarget('sreejith', null, 'path');
    characterAnimationController.setLookTarget('aswathy', null, 'path');

    this.soundHandler?.('countdown-tick');
    this.emit();

    const stepTick = (nextVal: number) => {
      const t = window.setTimeout(() => {
        if (!this.active || this.phase !== 'countdown') return;
        if (nextVal >= 1) {
          this.countdownValue = nextVal;
          this.soundHandler?.('countdown-tick');
          this.emit();
          stepTick(nextVal - 1);
        } else {
          this.startFireworks();
        }
      }, 1000);
      this.timers.push(t);
    };

    stepTick(4);
  }

  public startFireworks(): void {
    this.clearTimers();
    this.active = true;
    this.phase = 'fireworks';
    this.fireworksBurstCount += 1;
    this.letterVisible = false;

    this.climaxHandler?.(true);
    this.hilltopCallback?.();
    this.soundHandler?.('chime-finale');
    this.soundHandler?.('firework-burst');

    characterAnimationController.requestState('sreejith', 'celebrate', { fadeDuration: 0.32 });
    characterAnimationController.requestState('aswathy', 'celebrate', { fadeDuration: 0.32 });
    this.emit();

    // Gently transition into Sreejith's heartfelt letter after the grand banner shines
    const letterTimer = window.setTimeout(() => {
      if (!this.active || this.phase !== 'fireworks') return;
      this.showLetter();
    }, 4800);
    this.timers.push(letterTimer);
  }

  public showLetter(): void {
    this.clearTimers();
    this.active = true;
    this.phase = 'letter';
    this.letterVisible = true;
    this.soundHandler?.('chime-warm');

    // Finish with both characters warmly waving at the viewer
    characterAnimationController.requestState('sreejith', 'wave', { fadeDuration: 0.38 });
    characterAnimationController.requestState('aswathy', 'wave', { fadeDuration: 0.38 });
    characterAnimationController.setLookTarget('sreejith', null, 'path');
    characterAnimationController.setLookTarget('aswathy', null, 'path');
    this.emit();
  }

  public toggleLetterVisibility(visible: boolean): void {
    if (!this.active || (this.phase !== 'letter' && this.phase !== 'fireworks')) return;
    this.letterVisible = visible;
    if (visible) {
      this.phase = 'letter';
      characterAnimationController.requestState('sreejith', 'wave', { fadeDuration: 0.35 });
      characterAnimationController.requestState('aswathy', 'wave', { fadeDuration: 0.35 });
    } else {
      this.phase = 'fireworks';
      characterAnimationController.requestState('sreejith', 'celebrate', { fadeDuration: 0.35 });
      characterAnimationController.requestState('aswathy', 'celebrate', { fadeDuration: 0.35 });
    }
    this.emit();
  }

  public reset(): void {
    this.clearTimers();
    this.active = false;
    this.phase = 'idle';
    this.messageIndex = 0;
    this.montageQueue = [];
    this.montageIndex = -1;
    this.countdownValue = 5;
    this.fireworksBurstCount = 0;
    this.letterVisible = false;
    this.climaxHandler?.(false);
    this.emit();
  }
}

export const finaleController = new FinaleController();

export function useFinaleState(): FinaleSnapshot {
  return useSyncExternalStore(
    finaleController.subscribe,
    finaleController.getSnapshot,
    finaleController.getSnapshot,
  );
}
