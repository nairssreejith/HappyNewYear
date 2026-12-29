import { EXPERIENCE_CONFIG } from '../data/experienceConfig';
import { MEMORIES_CONFIG } from '../data/memories';
import type { CharacterId } from '../types/experience';
import type {
  MemoryItem,
  MemoryRecordState,
  MemoryRegistrySnapshot,
  MemorySoundId,
  RevealSequencePhase,
} from '../types/memory';
import { characterAnimationController } from './CharacterAnimationController';

type Listener = () => void;
type RevealSoundHandler = (soundId: MemorySoundId) => void;
type PhotoFocusHandler = (chapterId: string, active: boolean) => void;

/**
 * Centralized Memory Registry, Preloader & Reveal Sequence Sequencer.
 *
 * - Reads strictly from the data-driven `MEMORIES_CONFIG` sorted by `displayOrder`.
 * - Tracks revealed photographs so every configured photo is surfaced before
 *   the finale montage completes.
 * - Orchestrates the individual 10-step reveal timing:
 *   glow (3D station) -> sound -> frame emerge -> photo -> caption + character reaction -> ready (Continue).
 * - Preloads the next photograph asynchronously during the current reveal.
 * - Caches natural image dimensions to preserve exact portrait/landscape aspect ratios.
 * - Exposes a React 19 `useSyncExternalStore`-safe cached immutable snapshot.
 */
/**
 * Contiguously partitions all memories in exact `displayOrder` across the
 * walkable Memory Trail stations so:
 * - Zero photographs are skipped when the pair walks forward from the entrance.
 * - Zero photographs are duplicated across stops.
 * - Photographs reveal strictly in chronological order (1 → N).
 *
 * Uses varied balanced shares across stops (e.g. [5, 5, 4, 4] for 18 photos).
 */
function distributeMemoriesInOrder(
  items: MemoryItem[],
  trailChapterIds: string[],
): MemoryItem[] {
  if (trailChapterIds.length === 0 || items.length === 0) return items;

  const sorted = [...items].sort((a, b) => a.displayOrder - b.displayOrder);
  const stopCount = trailChapterIds.length;
  const baseCount = Math.floor(sorted.length / stopCount);
  const remainder = sorted.length % stopCount;

  const assigned: MemoryItem[] = [];
  let cursor = 0;

  trailChapterIds.forEach((chapterId, idx) => {
    const share = baseCount + (idx < remainder ? 1 : 0);
    const slice = sorted
      .slice(cursor, cursor + share)
      .map((item) => ({ ...item, chapterId }));
    assigned.push(...slice);
    cursor += share;
  });

  return assigned;
}

export class MemoryRegistry {
  private readonly orderedMemories: MemoryItem[];
  private readonly byId: Map<string, MemoryItem>;
  private revealedIds = new Set<string>();
  private activeMemoryId: string | null = null;
  private viewerOpen = false;
  private revealPhase: RevealSequencePhase = 'idle';
  private revealRunId = 0;
  private glowingChapterId: string | null = null;
  private autoContinueOnComplete = false;
  private previewUrls: Record<string, string> = {};
  private records: Record<string, MemoryRecordState> = {};
  private inFlightPreloads = new Set<string>();
  private sequenceTimers: number[] = [];
  private listeners = new Set<Listener>();
  private soundHandler: RevealSoundHandler | null = null;
  private photoFocusHandler: PhotoFocusHandler | null = null;
  private cachedSnapshot: MemoryRegistrySnapshot;

  constructor(items: MemoryItem[]) {
    // Skip chapter 0 ('forest-entrance', Chapter 1–2 arrival archway) so every
    // photograph sits on a walkable station reached automatically after Chapter 2.
    const trailChapterIds = EXPERIENCE_CONFIG.chapters
      .filter((c) => c.index > 0)
      .map((c) => c.id);
    this.orderedMemories = distributeMemoriesInOrder(items, trailChapterIds);
    this.byId = new Map(this.orderedMemories.map((m) => [m.id, m]));

    for (const item of this.orderedMemories) {
      this.records[item.id] = {
        status: item.imageSrc ? 'loading' : 'awaiting',
        revealed: false,
        revealedAt: null,
      };
    }

    this.cachedSnapshot = this.buildSnapshot();
  }

  /**
   * Internal verification helper ensuring zero skipped, duplicated, or
   * out-of-order photographs across the entire trail.
   */
  public verifyIntegrity(): {
    valid: boolean;
    total: number;
    uniqueCount: number;
    strictlyOrdered: boolean;
    perChapter: Record<string, string[]>;
  } {
    const seen = new Set<string>();
    const perChapter: Record<string, string[]> = {};
    let strictlyOrdered = true;

    for (let i = 0; i < this.orderedMemories.length; i += 1) {
      const m = this.orderedMemories[i];
      seen.add(m.id);
      if (i > 0 && m.displayOrder <= this.orderedMemories[i - 1].displayOrder) {
        strictlyOrdered = false;
      }
      if (!perChapter[m.chapterId]) perChapter[m.chapterId] = [];
      perChapter[m.chapterId].push(m.id);
    }

    const total = this.orderedMemories.length;
    return {
      valid: total === seen.size && strictlyOrdered,
      total,
      uniqueCount: seen.size,
      strictlyOrdered,
      perChapter,
    };
  }

  private buildSnapshot(): MemoryRegistrySnapshot {
    const recordsCopy: Record<string, MemoryRecordState> = {};
    for (const [id, rec] of Object.entries(this.records)) {
      recordsCopy[id] = { ...rec };
    }
    return {
      orderedIds: this.orderedMemories.map((m) => m.id),
      revealedIds: Array.from(this.revealedIds),
      activeMemoryId: this.activeMemoryId,
      viewerOpen: this.viewerOpen,
      revealPhase: this.revealPhase,
      revealRunId: this.revealRunId,
      glowingChapterId: this.glowingChapterId,
      autoContinueOnComplete: this.autoContinueOnComplete,
      previewUrls: { ...this.previewUrls },
      records: recordsCopy,
    };
  }

  private emit(): void {
    this.cachedSnapshot = this.buildSnapshot();
    this.listeners.forEach((listener) => listener());
  }

  private clearSequenceTimers(): void {
    for (const id of this.sequenceTimers) {
      window.clearTimeout(id);
    }
    this.sequenceTimers = [];
  }

  private prefersReducedMotion(): boolean {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  public subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public getSnapshot = (): MemoryRegistrySnapshot => this.cachedSnapshot;

  public setRevealSoundHandler(handler: RevealSoundHandler): void {
    this.soundHandler = handler;
  }

  public setPhotoFocusHandler(handler: PhotoFocusHandler): void {
    this.photoFocusHandler = handler;
  }

  public getOrderedMemories(): MemoryItem[] {
    return this.orderedMemories;
  }

  public getMemoryById(id: string | null | undefined): MemoryItem | null {
    if (!id) return null;
    return this.byId.get(id) ?? null;
  }

  public getEffectiveImageSrc(id: string): string | null {
    return this.previewUrls[id] ?? this.byId.get(id)?.imageSrc ?? null;
  }

  public getMemoriesForChapter(chapterId: string): MemoryItem[] {
    return this.orderedMemories.filter((m) => m.chapterId === chapterId);
  }

  public getUnrevealedForChapter(chapterId: string): MemoryItem[] {
    return this.orderedMemories.filter(
      (m) => m.chapterId === chapterId && !this.revealedIds.has(m.id),
    );
  }

  public getUnrevealedMemories(): MemoryItem[] {
    return this.orderedMemories.filter((m) => !this.revealedIds.has(m.id));
  }

  /**
   * Returns the next unrevealed memory strictly inside `chapterId` when supplied
   * (never leaking another stop's photos into the active station).
   */
  public getNextAvailableMemory(chapterId?: string): MemoryItem | null {
    if (chapterId) {
      return (
        this.orderedMemories.find(
          (m) => m.chapterId === chapterId && !this.revealedIds.has(m.id),
        ) ?? null
      );
    }

    return this.orderedMemories.find((m) => !this.revealedIds.has(m.id)) ?? null;
  }

  /**
   * Returns the first unrevealed memory that is NOT in the finale chapter.
   */
  public getNextUnrevealedBeforeChapter(finaleChapterId: string): MemoryItem | null {
    return (
      this.orderedMemories.find(
        (m) => m.chapterId !== finaleChapterId && !this.revealedIds.has(m.id),
      ) ?? null
    );
  }

  public getNextMemoryInChapter(memoryId: string): MemoryItem | null {
    const current = this.byId.get(memoryId);
    if (!current) return null;
    const list = this.getMemoriesForChapter(current.chapterId);
    const idx = list.findIndex((m) => m.id === memoryId);
    if (idx === -1) return null;
    return list[idx + 1] ?? null;
  }

  public getPrevMemoryInChapter(memoryId: string): MemoryItem | null {
    const current = this.byId.get(memoryId);
    if (!current) return null;
    const list = this.getMemoriesForChapter(current.chapterId);
    const idx = list.findIndex((m) => m.id === memoryId);
    if (idx <= 0) return null;
    return list[idx - 1] ?? null;
  }

  public getNextMemoryAfter(memoryId: string): MemoryItem | null {
    const idx = this.orderedMemories.findIndex((m) => m.id === memoryId);
    if (idx === -1) return this.orderedMemories[0] ?? null;
    return this.orderedMemories[idx + 1] ?? null;
  }

  public getPrevMemoryBefore(memoryId: string): MemoryItem | null {
    const idx = this.orderedMemories.findIndex((m) => m.id === memoryId);
    if (idx <= 0) return null;
    return this.orderedMemories[idx - 1] ?? null;
  }

  public getCoverage(): { revealed: number; total: number; percent: number } {
    const total = this.orderedMemories.length;
    const revealed = this.revealedIds.size;
    return {
      revealed,
      total,
      percent: total === 0 ? 100 : Math.round((revealed / total) * 100),
    };
  }

  public allRevealed(): boolean {
    return this.orderedMemories.length > 0 && this.revealedIds.size >= this.orderedMemories.length;
  }

  public preloadMemoryImage(memoryId: string): void {
    const src = this.getEffectiveImageSrc(memoryId);
    if (!src || typeof Image === 'undefined') return;

    const current = this.records[memoryId];
    if (current?.status === 'loaded' && current.naturalAspectRatio) return;
    if (this.inFlightPreloads.has(`${memoryId}:${src}`)) return;

    this.inFlightPreloads.add(`${memoryId}:${src}`);
    this.records[memoryId] = {
      ...current,
      status: 'loading',
      errorMessage: undefined,
    };
    this.emit();

    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      this.inFlightPreloads.delete(`${memoryId}:${src}`);
      if (this.getEffectiveImageSrc(memoryId) !== src) return;
      const w = img.naturalWidth || 1;
      const h = img.naturalHeight || 1;
      this.records[memoryId] = {
        ...this.records[memoryId],
        status: 'loaded',
        naturalWidth: w,
        naturalHeight: h,
        naturalAspectRatio: w / h,
        errorMessage: undefined,
      };
      this.emit();
    };
    img.onerror = () => {
      this.inFlightPreloads.delete(`${memoryId}:${src}`);
      if (this.getEffectiveImageSrc(memoryId) !== src) return;
      this.records[memoryId] = {
        ...this.records[memoryId],
        status: 'error',
        errorMessage: `Image unavailable at ${this.byId.get(memoryId)?.expectedPath ?? src}`,
      };
      this.emit();
    };
    img.src = src;
  }

  public preloadNext(currentMemoryId: string): void {
    const next = this.getNextMemoryInChapter(currentMemoryId);
    if (next) {
      this.preloadMemoryImage(next.id);
    }
  }

  private backgroundPreloadStarted = false;

  /**
   * Quietly preloads all configured photographs in small batches (2 at a time)
   * so Memory Lane reveals appear instantaneously without blocking startup.
   */
  public preloadAllQuietly(concurrency = 2): void {
    if (this.backgroundPreloadStarted || typeof window === 'undefined' || typeof Image === 'undefined') {
      return;
    }
    this.backgroundPreloadStarted = true;

    const queue = this.orderedMemories
      .map((m) => m.id)
      .filter((id) => Boolean(this.getEffectiveImageSrc(id)));
    let cursor = 0;

    const pump = () => {
      if (cursor >= queue.length) return;
      const id = queue[cursor++];
      const src = this.getEffectiveImageSrc(id);
      if (!src) {
        pump();
        return;
      }
      const existing = this.records[id];
      if (existing?.status === 'loaded') {
        pump();
        return;
      }
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (this.getEffectiveImageSrc(id) === src) {
          const w = img.naturalWidth || 1;
          const h = img.naturalHeight || 1;
          this.records[id] = {
            ...this.records[id],
            status: 'loaded',
            naturalWidth: w,
            naturalHeight: h,
            naturalAspectRatio: w / h,
            errorMessage: undefined,
          };
          this.emit();
        }
        pump();
      };
      img.onerror = () => {
        // Keep silent during background warmup so PhotoReveal can still retry on arrival
        pump();
      };
      img.src = src;
    };

    const workers = Math.max(1, Math.min(concurrency, queue.length));
    for (let i = 0; i < workers; i += 1) {
      pump();
    }
  }

  public markRevealed(memoryId: string): void {
    if (!this.byId.has(memoryId)) return;
    const already = this.revealedIds.has(memoryId);
    this.revealedIds.add(memoryId);

    const prev = this.records[memoryId];
    this.records[memoryId] = {
      ...prev,
      revealed: true,
      revealedAt: prev.revealedAt ?? Date.now(),
    };

    if (!already) {
      this.emit();
    }
  }

  private triggerCharacterReaction(item: MemoryItem): void {
    this.photoFocusHandler?.(item.chapterId, true);
    if (!item.characterReaction) return;

    (['sreejith', 'aswathy'] as CharacterId[]).forEach((charId) => {
      const pose = item.characterReaction?.[charId];
      if (pose) {
        characterAnimationController.requestState(charId, pose, {
          fadeDuration: 0.35,
        });
      }
    });
  }

  /**
   * Executes the choreographed individual reveal sequence for a memory:
   * - Step 4: 3D MemoryStation object begins glowing (`glowing`)
   * - Step 5: Magical sound effect plays (`revealSound`)
   * - Step 6: Photo frame emerges & rotates toward viewer (`emerging`)
   * - Step 7: Unaltered real photograph fades into frame (`photo`)
   * - Step 8 & 9: Caption animates in & characters react naturally (`caption`)
   * - Step 10: Continue button becomes available (`ready`)
   */
  private runRevealSequence(item: MemoryItem, initialGlowDelayMs = 0): void {
    this.clearSequenceTimers();
    this.revealRunId += 1;
    const runId = this.revealRunId;

    this.activeMemoryId = item.id;
    this.glowingChapterId = item.chapterId;
    this.revealedIds.add(item.id);
    this.records[item.id] = {
      ...this.records[item.id],
      revealed: true,
      revealedAt: this.records[item.id]?.revealedAt ?? Date.now(),
    };

    // Preload current & next upcoming photograph right away
    this.preloadMemoryImage(item.id);
    this.preloadNext(item.id);

    if (this.prefersReducedMotion()) {
      this.viewerOpen = true;
      this.revealPhase = 'ready';
      this.soundHandler?.(item.revealSound);
      this.triggerCharacterReaction(item);
      this.emit();
      return;
    }

    // Step 4: MemoryStation glows first inside the 3D scene
    this.revealPhase = 'glowing';
    this.viewerOpen = initialGlowDelayMs === 0;
    this.photoFocusHandler?.(item.chapterId, true);
    this.emit();

    const baseDelay = initialGlowDelayMs;
    const durationScale = Math.max(0.75, Math.min(1.25, (item.transition?.durationMs ?? 800) / 800));

    // Step 5 & 6: Sound effect + frame emerges & rotates smoothly toward viewer
    const tEmerge = window.setTimeout(() => {
      if (this.revealRunId !== runId) return;
      this.soundHandler?.(item.revealSound);
      this.viewerOpen = true;
      this.revealPhase = 'emerging';
      this.emit();
    }, baseDelay + Math.round(320 * durationScale));

    // Step 7: Real unaltered photograph appears clearly inside the emerged frame
    const tPhoto = window.setTimeout(() => {
      if (this.revealRunId !== runId) return;
      this.revealPhase = 'photo';
      this.emit();
    }, baseDelay + Math.round(780 * durationScale));

    // Step 8 & 9: Personalized caption animates in + characters react naturally
    const tCaption = window.setTimeout(() => {
      if (this.revealRunId !== runId) return;
      this.revealPhase = 'caption';
      this.triggerCharacterReaction(item);
      this.emit();
    }, baseDelay + Math.round(1220 * durationScale));

    // Step 10: Continue button unlocks smoothly
    const tReady = window.setTimeout(() => {
      if (this.revealRunId !== runId) return;
      this.revealPhase = 'ready';
      this.emit();
    }, baseDelay + Math.round(1620 * durationScale));

    this.sequenceTimers.push(tEmerge, tPhoto, tCaption, tReady);
  }

  /**
   * Opens a specific memory immediately with its full individual reveal sequence.
   */
  public openMemory(memoryId: string, preserveAutoContinue = false): void {
    const item = this.byId.get(memoryId);
    if (!item) return;
    if (!preserveAutoContinue) {
      this.autoContinueOnComplete = false;
    }
    this.runRevealSequence(item, 0);
  }

  /**
   * Invoked automatically when both characters arrive & stop at a MemoryStation.
   * Only shows photos associated with `chapterId`, and enables auto-continue once
   * all photos attached to this spot finish displaying.
   */
  public startStationArrivalReveal(chapterId: string): void {
    const chapterMemories = this.getMemoriesForChapter(chapterId);
    if (chapterMemories.length === 0) return;
    const next = this.getUnrevealedForChapter(chapterId)[0] ?? chapterMemories[0];
    this.autoContinueOnComplete = true;
    // Allow brief cinematic pause for camera focus & 3D station glow to register
    this.runRevealSequence(next, 420);
  }

  /**
   * Replays the active memory's full reveal sequence (glow -> sound -> frame -> photo -> caption -> reaction).
   */
  public replayCurrentReveal(): void {
    const item = this.getMemoryById(this.activeMemoryId);
    if (!item) return;
    this.runRevealSequence(item, 0);
  }

  /**
   * Opens the next unrevealed memory strictly for `chapterId`; if every photo
   * at that stop has been revealed, cycles through that stop's list only.
   */
  public openNextForChapter(chapterId: string): void {
    const chapterMemories = this.getMemoriesForChapter(chapterId);
    if (chapterMemories.length === 0) return;

    this.autoContinueOnComplete = true;
    const unrevealed = chapterMemories.find((m) => !this.revealedIds.has(m.id));
    if (unrevealed) {
      this.openMemory(unrevealed.id, true);
      return;
    }

    const currentIdx = chapterMemories.findIndex((m) => m.id === this.activeMemoryId);
    const next = chapterMemories[(currentIdx + 1) % chapterMemories.length];
    this.openMemory(next.id, true);
  }

  public openNextInChapter(preserveAutoContinue = false): boolean {
    if (!this.activeMemoryId) return false;
    const next = this.getNextMemoryInChapter(this.activeMemoryId);
    if (!next) return false;
    this.openMemory(next.id, preserveAutoContinue);
    return true;
  }

  public openPrevInChapter(): boolean {
    if (!this.activeMemoryId) return false;
    const prev = this.getPrevMemoryInChapter(this.activeMemoryId);
    if (!prev) return false;
    this.openMemory(prev.id, this.autoContinueOnComplete);
    return true;
  }

  public openNextMemory(): void {
    if (!this.openNextInChapter(this.autoContinueOnComplete)) {
      this.closeViewer();
    }
  }

  public openPrevMemory(): void {
    this.openPrevInChapter();
  }

  /**
   * Closes the overlay cleanly and settles the 3D station glow.
   */
  public closeViewer(): void {
    this.clearSequenceTimers();
    this.revealRunId += 1;
    this.autoContinueOnComplete = false;
    if (!this.viewerOpen && this.revealPhase === 'idle' && this.glowingChapterId === null) {
      return;
    }
    this.viewerOpen = false;
    this.revealPhase = 'idle';
    this.glowingChapterId = null;
    this.emit();
  }

  /**
   * Immediately jumps a running reveal forward to the interactive ready state
   * (used if a user taps/clicks during the entrance wanting instant access).
   */
  public skipRevealAnimation(): void {
    const item = this.getMemoryById(this.activeMemoryId);
    if (!item || this.revealPhase === 'ready') return;
    this.clearSequenceTimers();
    this.viewerOpen = true;
    this.revealPhase = 'ready';
    this.triggerCharacterReaction(item);
    this.emit();
  }

  public setPreviewPhoto(memoryId: string, blobUrl: string): void {
    if (!this.byId.has(memoryId)) return;
    const prev = this.previewUrls[memoryId];
    if (prev && prev.startsWith('blob:') && prev !== blobUrl) {
      URL.revokeObjectURL(prev);
    }
    this.previewUrls[memoryId] = blobUrl;
    this.records[memoryId] = {
      ...this.records[memoryId],
      status: 'loading',
      errorMessage: undefined,
    };
    this.emit();
    this.preloadMemoryImage(memoryId);
  }

  public clearPreviewPhoto(memoryId: string): void {
    const prev = this.previewUrls[memoryId];
    if (prev && prev.startsWith('blob:')) {
      URL.revokeObjectURL(prev);
    }
    delete this.previewUrls[memoryId];
    const baseSrc = this.byId.get(memoryId)?.imageSrc ?? null;
    this.records[memoryId] = {
      ...this.records[memoryId],
      status: baseSrc ? 'loading' : 'awaiting',
      naturalWidth: undefined,
      naturalHeight: undefined,
      naturalAspectRatio: undefined,
      errorMessage: undefined,
    };
    this.emit();
    if (baseSrc) {
      this.preloadMemoryImage(memoryId);
    }
  }

  public reportImageLoaded(memoryId: string, width: number, height: number): void {
    if (!this.byId.has(memoryId)) return;
    const rec = this.records[memoryId];
    const ratio = width > 0 && height > 0 ? width / height : undefined;
    if (
      rec.status === 'loaded' &&
      rec.naturalWidth === width &&
      rec.naturalHeight === height
    ) {
      return;
    }
    this.records[memoryId] = {
      ...rec,
      status: 'loaded',
      naturalWidth: width,
      naturalHeight: height,
      naturalAspectRatio: ratio,
      errorMessage: undefined,
    };
    this.emit();
  }

  public reportImageError(memoryId: string, message?: string): void {
    if (!this.byId.has(memoryId)) return;
    const rec = this.records[memoryId];
    if (rec.status === 'error') return;
    this.records[memoryId] = {
      ...rec,
      status: 'error',
      errorMessage: message ?? `Failed to load ${this.byId.get(memoryId)?.expectedPath ?? memoryId}`,
    };
    this.emit();
  }

  public resetRevealed(): void {
    this.clearSequenceTimers();
    this.revealedIds.clear();
    this.activeMemoryId = null;
    this.viewerOpen = false;
    this.revealPhase = 'idle';
    this.glowingChapterId = null;
    this.autoContinueOnComplete = false;
    for (const item of this.orderedMemories) {
      this.records[item.id] = {
        ...this.records[item.id],
        revealed: false,
        revealedAt: null,
      };
    }
    this.emit();
  }
}

export const memoryRegistry = new MemoryRegistry(MEMORIES_CONFIG);
