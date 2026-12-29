import { useSyncExternalStore } from 'react';
import { audioManager } from '../audio/AudioManager';
import { characterAnimationController } from './CharacterAnimationController';
import { memoryRegistry } from './MemoryRegistry';

export interface FunZoneToast {
  id: number;
  kind: 'balloon' | 'gift' | 'star' | 'complete';
  title: string;
  text: string;
  accent: string;
}

export type GiftBoxState = 'closed' | 'shaking' | 'opened';

export interface FunZoneSnapshot {
  active: boolean;
  poppedBalloonIds: string[];
  collectedStarIds: string[];
  giftState: GiftBoxState;
  giftMemoryId: string | null;
  toast: FunZoneToast | null;
  allCompleted: boolean;
  confettiBurstId: number;
  confettiOrigin: [number, number, number];
  confettiColor: string;
}

export const BALLOON_SPECS: Array<{
  id: string;
  offset: [number, number, number];
  color: string;
  phase: number;
}> = [
  { id: 'bal-1', offset: [-2.45, 2.35, 1.35], color: '#ff7fa0', phase: 0.2 },
  { id: 'bal-2', offset: [-1.4, 2.95, 2.15], color: '#ffd166', phase: 1.1 },
  { id: 'bal-3', offset: [1.85, 2.55, 1.75], color: '#64d2ff', phase: 2.3 },
  { id: 'bal-4', offset: [2.75, 2.2, 0.45], color: '#b794f4', phase: 3.1 },
  { id: 'bal-5', offset: [-2.8, 2.75, -0.55], color: '#6de5b6', phase: 4.0 },
  { id: 'bal-6', offset: [0.95, 3.15, -1.05], color: '#ff9f7f', phase: 5.2 },
];

export const STAR_SPECS: Array<{
  id: string;
  offset: [number, number, number];
  color: string;
  phase: number;
}> = [
  { id: 'star-1', offset: [-1.95, 1.65, 2.25], color: '#ffe57f', phase: 0.3 },
  { id: 'star-2', offset: [-0.25, 2.45, 2.45], color: '#fff3a8', phase: 1.2 },
  { id: 'star-3', offset: [2.15, 1.85, 1.1], color: '#ffd166', phase: 2.1 },
  { id: 'star-4', offset: [-2.25, 2.05, 0.25], color: '#a8e6ff', phase: 3.2 },
  { id: 'star-5', offset: [1.25, 2.75, -0.75], color: '#f4c0ff', phase: 4.4 },
  { id: 'star-6', offset: [-0.85, 1.95, -1.25], color: '#ffd889', phase: 5.3 },
];

const BALLOON_MESSAGES = [
  'May your problems be smaller than your shopping list!',
  'May your selfies always be Instagram-worthy!',
  'Unlimited happiness and unlimited snacks!',
  'May your coffee always hit just right and your Wi-Fi never drop!',
  'Zero Mondays energy, 100% weekend smiles all 2027!',
  'May your favorite outfits always be clean when you need them!',
];

const STAR_WISHES = [
  'Wishing you bold adventures and effortless peace in 2027.',
  'May every dream you quietly carry find its brightest moment.',
  'Here is to laughter that makes your cheeks hurt all year long.',
  'May kindness, good health, and golden days follow you everywhere.',
  'Wishing you proud milestones and gentle evenings in equal measure.',
  'May 2027 surprise you with more joy than you ever imagined.',
];

const FUNNY_GIFT_CAPTIONS = [
  'Plot twist: the real treasure is still your ability to steal every frame effortlessly!',
  'Certified 2027 mood booster — no assembly required, just smile!',
  'Warning: opening this box releases dangerous levels of nostalgia and giggles!',
];

type SoundHandler = (cue: string) => void;
type Listener = () => void;

/**
 * Lightweight external store coordinating Chapter 4: The Magical Fun Zone.
 * - Tracks popped balloons, caught stars, mystery gift state, and confetti bursts.
 * - Links the Mystery Gift reveal directly to the centralized `memoryRegistry`.
 * - Fires playful character reactions without mutating global journey state.
 */
class FunZoneController {
  private active = false;
  private poppedBalloonIds = new Set<string>();
  private collectedStarIds = new Set<string>();
  private giftState: GiftBoxState = 'closed';
  private giftMemoryId: string | null = null;
  private toast: FunZoneToast | null = null;
  private toastSeq = 0;
  private confettiBurstId = 0;
  private confettiOrigin: [number, number, number] = [0, 2, 0];
  private confettiColor = '#ffd166';
  private timers: number[] = [];
  private listeners = new Set<Listener>();
  private soundHandler: SoundHandler | null = null;
  private autoProceedHandler: (() => void) | null = null;
  private cachedSnapshot: FunZoneSnapshot;

  constructor() {
    this.cachedSnapshot = this.buildSnapshot();
  }

  private buildSnapshot(): FunZoneSnapshot {
    const allCompleted =
      this.poppedBalloonIds.size >= BALLOON_SPECS.length &&
      this.collectedStarIds.size >= STAR_SPECS.length &&
      this.giftState === 'opened';

    return {
      active: this.active,
      poppedBalloonIds: Array.from(this.poppedBalloonIds),
      collectedStarIds: Array.from(this.collectedStarIds),
      giftState: this.giftState,
      giftMemoryId: this.giftMemoryId,
      toast: this.toast,
      allCompleted,
      confettiBurstId: this.confettiBurstId,
      confettiOrigin: this.confettiOrigin,
      confettiColor: this.confettiColor,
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

  private pushToast(
    kind: FunZoneToast['kind'],
    title: string,
    text: string,
    accent: string,
    durationMs = 3800,
  ): void {
    this.toastSeq += 1;
    const id = this.toastSeq;
    this.toast = { id, kind, title, text, accent };
    this.emit();

    const timer = window.setTimeout(() => {
      if (this.toast?.id === id) {
        this.toast = null;
        this.emit();
      }
    }, durationMs);
    this.timers.push(timer);
  }

  private reactPlayfully(
    sreejithPose: 'laugh' | 'celebrate' | 'point' | 'surprised' | 'wave',
    aswathyPose: 'laugh' | 'celebrate' | 'point' | 'surprised' | 'wave',
  ): void {
    characterAnimationController.requestState('sreejith', sreejithPose, { fadeDuration: 0.28 });
    characterAnimationController.requestState('aswathy', aswathyPose, { fadeDuration: 0.28 });
  }

  private checkAutoComplete(): void {
    const done =
      this.poppedBalloonIds.size >= BALLOON_SPECS.length &&
      this.collectedStarIds.size >= STAR_SPECS.length &&
      this.giftState === 'opened';

    if (!done) return;

    this.pushToast(
      'complete',
      'Fun Zone Complete!',
      'Time to wander onward to the Wishing Tree clearing…',
      '#f0b35e',
      2900,
    );
    this.reactPlayfully('celebrate', 'celebrate');

    const t = window.setTimeout(() => {
      if (this.active && this.autoProceedHandler) {
        this.autoProceedHandler();
      }
    }, 3200);
    this.timers.push(t);
  }

  public subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public getSnapshot = (): FunZoneSnapshot => this.cachedSnapshot;

  public setSoundHandler(handler: SoundHandler): void {
    this.soundHandler = handler;
  }

  public setAutoProceedHandler(handler: () => void): void {
    this.autoProceedHandler = handler;
  }

  public enterFunZone(): void {
    this.active = true;
    audioManager.setMood('fun-zone');
    // Choose a memory strictly from the configured registry for the Mystery Gift
    if (!this.giftMemoryId) {
      const playgroundMems = memoryRegistry.getMemoriesForChapter('magical-playground');
      const allMems = memoryRegistry.getOrderedMemories();
      const chosen =
        playgroundMems[Math.floor(playgroundMems.length / 2)] ??
        allMems[Math.floor(allMems.length / 2)] ??
        null;
      this.giftMemoryId = chosen?.id ?? null;
    }
    this.reactPlayfully('wave', 'laugh');
    this.pushToast(
      'complete',
      'Chapter 4 · The Magical Fun Zone',
      'Pop balloons, open the mystery gift, catch stars — or skip anytime to visit the Wishing Tree!',
      '#ffd166',
      4600,
    );
    this.emit();
  }

  public exitFunZone(): void {
    this.clearTimers();
    this.active = false;
    this.toast = null;
    audioManager.setMood('memory-trail');
    this.emit();
  }

  public reset(): void {
    this.clearTimers();
    this.active = false;
    this.poppedBalloonIds.clear();
    this.collectedStarIds.clear();
    this.giftState = 'closed';
    this.giftMemoryId = null;
    this.toast = null;
    this.confettiBurstId = 0;
    this.emit();
  }

  public popBalloon(balloonId: string): void {
    if (this.poppedBalloonIds.has(balloonId)) return;
    const spec = BALLOON_SPECS.find((b) => b.id === balloonId);
    if (!spec) return;

    this.poppedBalloonIds.add(balloonId);
    this.confettiBurstId += 1;
    this.confettiOrigin = spec.offset;
    this.confettiColor = spec.color;

    const msg =
      BALLOON_MESSAGES[Math.floor(Math.random() * BALLOON_MESSAGES.length)] ??
      BALLOON_MESSAGES[0];

    this.soundHandler?.('balloon-pop');
    this.reactPlayfully('laugh', 'celebrate');
    this.pushToast('balloon', `Balloon Popped (${this.poppedBalloonIds.size}/${BALLOON_SPECS.length})`, msg, spec.color, 3600);
    this.checkAutoComplete();
  }

  public popNextBalloon(): void {
    const next = BALLOON_SPECS.find((b) => !this.poppedBalloonIds.has(b.id));
    if (next) this.popBalloon(next.id);
  }

  public respawnBalloons(): void {
    this.poppedBalloonIds.clear();
    this.emit();
  }

  public catchStar(starId: string): void {
    if (this.collectedStarIds.has(starId)) return;
    const spec = STAR_SPECS.find((s) => s.id === starId);
    if (!spec) return;

    this.collectedStarIds.add(starId);
    this.confettiBurstId += 1;
    this.confettiOrigin = spec.offset;
    this.confettiColor = spec.color;

    const wish =
      STAR_WISHES[(this.collectedStarIds.size - 1) % STAR_WISHES.length] ?? STAR_WISHES[0];

    this.soundHandler?.('star-catch');
    this.reactPlayfully('point', 'surprised');
    this.pushToast('star', `Star Caught (${this.collectedStarIds.size}/${STAR_SPECS.length})`, wish, spec.color, 3800);
    this.checkAutoComplete();
  }

  public catchNextStar(): void {
    const next = STAR_SPECS.find((s) => !this.collectedStarIds.has(s.id));
    if (next) this.catchStar(next.id);
  }

  public openMysteryGift(): void {
    if (this.giftState === 'shaking') return;

    if (this.giftState === 'opened' && this.giftMemoryId) {
      memoryRegistry.openMemory(this.giftMemoryId, false);
      return;
    }

    this.giftState = 'shaking';
    this.soundHandler?.('chime-sparkle');
    this.reactPlayfully('surprised', 'surprised');
    this.emit();

    const shakeTimer = window.setTimeout(() => {
      this.giftState = 'opened';
      this.confettiBurstId += 1;
      this.confettiOrigin = [0.25, 1.05, 1.75];
      this.confettiColor = '#ffd166';
      this.soundHandler?.('gift-open');
      this.reactPlayfully('celebrate', 'laugh');

      const funnyCaption =
        FUNNY_GIFT_CAPTIONS[Math.floor(Math.random() * FUNNY_GIFT_CAPTIONS.length)] ??
        FUNNY_GIFT_CAPTIONS[0];

      // Ensure the revealed photograph is tracked inside the centralized memory registry
      const chosenId =
        this.giftMemoryId ??
        memoryRegistry.getOrderedMemories()[0]?.id ??
        null;

      if (chosenId) {
        this.giftMemoryId = chosenId;
        memoryRegistry.markRevealed(chosenId);
        this.pushToast('gift', 'Mystery Gift Opened!', funnyCaption, '#ff7fa0', 4800);
        // Open PhotoReveal slightly after lid pops so viewer sees the gift animation first
        const openTimer = window.setTimeout(() => {
          memoryRegistry.openMemory(chosenId, false);
        }, 620);
        this.timers.push(openTimer);
      } else {
        this.pushToast('gift', 'Mystery Gift Opened!', funnyCaption, '#ff7fa0', 4200);
      }

      this.emit();
      this.checkAutoComplete();
    }, 680);

    this.timers.push(shakeTimer);
  }

  public resetAll(): void {
    this.clearTimers();
    this.poppedBalloonIds.clear();
    this.collectedStarIds.clear();
    this.giftState = 'closed';
    this.toast = null;
    this.emit();
  }
}

export const funZoneController = new FunZoneController();

export function useFunZoneState(): FunZoneSnapshot {
  return useSyncExternalStore(
    funZoneController.subscribe,
    funZoneController.getSnapshot,
    funZoneController.getSnapshot,
  );
}
