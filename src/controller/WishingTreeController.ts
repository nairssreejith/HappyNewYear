import { useSyncExternalStore } from 'react';
import { audioManager } from '../audio/AudioManager';
import { characterAnimationController } from './CharacterAnimationController';

export type WishId = 'gold' | 'blue' | 'pink' | 'purple' | 'white';
export type WishingTreePhase = 'idle' | 'exploring' | 'ascending' | 'dialogue' | 'complete';

export interface WishSpec {
  id: WishId;
  label: string;
  color: string;
  glowColor: string;
  message: string;
  chimeCue: string;
  /** Idle floating position relative to Wishing Tree center */
  idleOffset: [number, number, number];
  /** Target position tucked into the glowing tree branches when all wishes ascend */
  branchOffset: [number, number, number];
  phaseOffset: number;
  reaction: {
    sreejith: 'lookAround' | 'turnTowardPartner' | 'point' | 'surprised' | 'celebrate';
    aswathy: 'lookAround' | 'turnTowardPartner' | 'laugh' | 'surprised' | 'celebrate';
  };
}

export const WISH_SPECS: WishSpec[] = [
  {
    id: 'gold',
    label: 'Gold',
    color: '#ffd166',
    glowColor: '#ffe599',
    message: 'May happiness find you everywhere.',
    chimeCue: 'wish-gold',
    idleOffset: [-2.65, 2.15, 2.2],
    branchOffset: [-1.55, 5.25, 1.35],
    phaseOffset: 0.2,
    reaction: { sreejith: 'point', aswathy: 'laugh' },
  },
  {
    id: 'blue',
    label: 'Blue',
    color: '#72c8ff',
    glowColor: '#bce6ff',
    message: 'May you find peace even on difficult days.',
    chimeCue: 'wish-blue',
    idleOffset: [-1.35, 2.85, 3.1],
    branchOffset: [1.65, 5.45, 1.15],
    phaseOffset: 1.4,
    reaction: { sreejith: 'turnTowardPartner', aswathy: 'lookAround' },
  },
  {
    id: 'pink',
    label: 'Pink',
    color: '#ff94c2',
    glowColor: '#ffc9e1',
    message: 'May you always feel loved and appreciated.',
    chimeCue: 'wish-pink',
    idleOffset: [0.35, 2.35, 3.35],
    branchOffset: [-0.95, 6.25, -0.85],
    phaseOffset: 2.6,
    reaction: { sreejith: 'turnTowardPartner', aswathy: 'laugh' },
  },
  {
    id: 'purple',
    label: 'Purple',
    color: '#c29dff',
    glowColor: '#e2d1ff',
    message: 'May you never run out of dreams.',
    chimeCue: 'wish-purple',
    idleOffset: [1.95, 2.7, 2.45],
    branchOffset: [1.15, 6.1, -1.05],
    phaseOffset: 3.9,
    reaction: { sreejith: 'lookAround', aswathy: 'surprised' },
  },
  {
    id: 'white',
    label: 'White',
    color: '#f7f9ff',
    glowColor: '#ffffff',
    message: 'May beautiful surprises find their way to you.',
    chimeCue: 'wish-white',
    idleOffset: [2.85, 2.05, 1.1],
    branchOffset: [0.25, 7.1, 0.2],
    phaseOffset: 5.1,
    reaction: { sreejith: 'celebrate', aswathy: 'surprised' },
  },
];

export const WISHING_TREE_DIALOGUE = [
  { speaker: 'Sreejith', text: 'You know what?', holdMs: 2200 },
  {
    speaker: 'Sreejith',
    text: 'I genuinely hope the coming year is kind to you.',
    holdMs: 3200,
  },
  {
    speaker: 'Sreejith',
    text: 'You deserve lots of beautiful moments.',
    holdMs: 3100,
  },
];

export interface WishingTreeSnapshot {
  active: boolean;
  phase: WishingTreePhase;
  revealedIds: WishId[];
  focusedWishId: WishId | null;
  dialogueIndex: number;
  allRevealed: boolean;
  treeLit: boolean;
}

type SoundHandler = (cue: string) => void;
type Listener = () => void;

/**
 * External store coordinating Chapter 5: The Wishing Tree.
 * Manages the 5 interactive floating wish lights, camera-zoom glow focus,
 * branch ascension, full-tree luminous bloom, Sreejith's sequential dialogue,
 * and automatic transition into the final walking sequence.
 */
class WishingTreeController {
  private active = false;
  private phase: WishingTreePhase = 'idle';
  private revealedIds = new Set<WishId>();
  private focusedWishId: WishId | null = null;
  private dialogueIndex = 0;
  private timers: number[] = [];
  private listeners = new Set<Listener>();
  private soundHandler: SoundHandler | null = null;
  private autoProceedHandler: (() => void) | null = null;
  private cachedSnapshot: WishingTreeSnapshot;

  constructor() {
    this.cachedSnapshot = this.buildSnapshot();
  }

  private buildSnapshot(): WishingTreeSnapshot {
    const allRevealed = this.revealedIds.size >= WISH_SPECS.length;
    return {
      active: this.active,
      phase: this.phase,
      revealedIds: Array.from(this.revealedIds),
      focusedWishId: this.focusedWishId,
      dialogueIndex: this.dialogueIndex,
      allRevealed,
      treeLit:
        allRevealed &&
        (this.phase === 'ascending' || this.phase === 'dialogue' || this.phase === 'complete'),
    };
  }

  private emit(): void {
    this.cachedSnapshot = this.buildSnapshot();
    this.listeners.forEach((l) => l());
  }

  private clearTimers(): void {
    this.timers.forEach((id) => window.clearTimeout(id));
    this.timers = [];
  }

  public subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public getSnapshot = (): WishingTreeSnapshot => this.cachedSnapshot;

  public setSoundHandler(handler: SoundHandler): void {
    this.soundHandler = handler;
  }

  public setAutoProceedHandler(handler: () => void): void {
    this.autoProceedHandler = handler;
  }

  public enterWishingTree(): void {
    this.clearTimers();
    this.active = true;
    audioManager.setMood('wishing-tree');
    this.phase = this.revealedIds.size >= WISH_SPECS.length ? 'dialogue' : 'exploring';
    this.focusedWishId = null;
    if (this.phase === 'dialogue') {
      this.startDialogueSequence();
    } else {
      characterAnimationController.requestState('sreejith', 'lookAround', { fadeDuration: 0.4 });
      characterAnimationController.requestState('aswathy', 'lookAround', { fadeDuration: 0.4 });
      this.emit();
    }
  }

  public exitWishingTree(): void {
    this.clearTimers();
    this.active = false;
    this.focusedWishId = null;
    if (this.phase !== 'complete') {
      this.phase = 'idle';
    }
    this.emit();
  }

  public revealWish(id: WishId): void {
    if (!this.active || this.phase === 'ascending' || this.phase === 'dialogue') return;
    const spec = WISH_SPECS.find((w) => w.id === id);
    if (!spec) return;

    this.clearTimers();
    this.revealedIds.add(id);
    this.focusedWishId = id;
    this.soundHandler?.(spec.chimeCue);

    characterAnimationController.requestState('sreejith', spec.reaction.sreejith, {
      fadeDuration: 0.32,
    });
    characterAnimationController.requestState('aswathy', spec.reaction.aswathy, {
      fadeDuration: 0.32,
    });

    this.emit();

    // If all 5 wishes have been revealed, give the viewer a warm moment to read
    // the 5th wish, then ascend all lights into the Wishing Tree branches!
    if (this.revealedIds.size >= WISH_SPECS.length) {
      const ascendTimer = window.setTimeout(() => {
        this.beginAscension();
      }, 3300);
      this.timers.push(ascendTimer);
    } else {
      // Gently let the focused light float back after ~4.5s if untouched
      const settleTimer = window.setTimeout(() => {
        if (this.focusedWishId === id && this.phase === 'exploring') {
          this.focusedWishId = null;
          this.emit();
        }
      }, 4500);
      this.timers.push(settleTimer);
    }
  }

  public dismissFocusedWish(): void {
    if (!this.focusedWishId) return;
    this.focusedWishId = null;
    if (this.revealedIds.size >= WISH_SPECS.length && this.phase === 'exploring') {
      this.beginAscension();
      return;
    }
    this.emit();
  }

  public revealNextUnrevealedWish(): void {
    const next = WISH_SPECS.find((w) => !this.revealedIds.has(w.id));
    if (next) {
      this.revealWish(next.id);
    } else if (this.phase === 'exploring') {
      this.beginAscension();
    }
  }

  public beginAscension(): void {
    this.clearTimers();
    this.focusedWishId = null;
    this.phase = 'ascending';
    this.soundHandler?.('wish-ascend');

    characterAnimationController.requestState('sreejith', 'lookAround', { fadeDuration: 0.4 });
    characterAnimationController.requestState('aswathy', 'surprised', { fadeDuration: 0.4 });
    this.emit();

    const dialogueTimer = window.setTimeout(() => {
      this.startDialogueSequence();
    }, 2400);
    this.timers.push(dialogueTimer);
  }

  private startDialogueSequence(): void {
    this.clearTimers();
    this.phase = 'dialogue';
    this.dialogueIndex = 0;
    this.soundHandler?.('chime-warm');
    characterAnimationController.requestState('sreejith', 'turnTowardPartner', {
      fadeDuration: 0.36,
    });
    characterAnimationController.requestState('aswathy', 'turnTowardPartner', {
      fadeDuration: 0.36,
    });
    this.emit();

    this.scheduleNextDialogueLine(0);
  }

  private scheduleNextDialogueLine(idx: number): void {
    const line = WISHING_TREE_DIALOGUE[idx];
    if (!line) return;

    const t = window.setTimeout(() => {
      if (!this.active || this.phase !== 'dialogue') return;
      if (idx < WISHING_TREE_DIALOGUE.length - 1) {
        this.dialogueIndex = idx + 1;
        this.soundHandler?.('chime-soft');
        if (idx + 1 === 2) {
          characterAnimationController.requestState('aswathy', 'laugh', { fadeDuration: 0.35 });
        }
        this.emit();
        this.scheduleNextDialogueLine(idx + 1);
      } else {
        this.phase = 'complete';
        this.emit();
        this.autoProceedHandler?.();
      }
    }, line.holdMs);
    this.timers.push(t);
  }

  public advanceDialogueOrFinish(): void {
    if (this.phase === 'dialogue') {
      this.clearTimers();
      if (this.dialogueIndex < WISHING_TREE_DIALOGUE.length - 1) {
        this.dialogueIndex += 1;
        this.soundHandler?.('chime-soft');
        this.emit();
        this.scheduleNextDialogueLine(this.dialogueIndex);
      } else {
        this.phase = 'complete';
        this.emit();
        this.autoProceedHandler?.();
      }
    } else if (this.phase === 'exploring' || this.phase === 'ascending') {
      this.clearTimers();
      this.phase = 'complete';
      this.emit();
      this.autoProceedHandler?.();
    }
  }

  public reset(): void {
    this.clearTimers();
    this.revealedIds.clear();
    this.focusedWishId = null;
    this.dialogueIndex = 0;
    this.phase = 'idle';
    this.active = false;
    this.emit();
  }
}

export const wishingTreeController = new WishingTreeController();

export function useWishingTreeState(): WishingTreeSnapshot {
  return useSyncExternalStore(
    wishingTreeController.subscribe,
    wishingTreeController.getSnapshot,
    wishingTreeController.getSnapshot,
  );
}
