import { audioManager } from '../audio/AudioManager';
import { buildInitialAssetManifest } from '../data/assetManifest';
import { EXPERIENCE_CONFIG } from '../data/experienceConfig';
import type {
  AssetStatus,
  CameraKeyframe,
  CameraPreset,
  CharacterAnimationState,
  CharacterId,
  ExperienceMode,
  ExperienceState,
  GLBValidationReport,
  LightingPresetId,
  QualityTier,
  Vec3Tuple,
} from '../types/experience';
import { storyPathSystem } from '../utils/pathSystem';
import { getChapterAnchorPlacement } from '../utils/splinePath';
import { detectWebGLCapabilities } from '../utils/webglCapabilities';
import { characterAnimationController } from './CharacterAnimationController';
import { finaleController } from './FinaleController';
import { funZoneController } from './FunZoneController';
import { memoryRegistry } from './MemoryRegistry';
import { wishingTreeController } from './WishingTreeController';

type Listener = () => void;

/**
 * Centralized Experience Controller (framework-agnostic external store).
 *
 * Orchestrates chapters, character poses along the spline, camera transitions,
 * asset readiness tracking, live GLB preview testing, audio cues, and WebGL
 * capability fallbacks without forcing the persistent R3F `<Canvas>` to remount.
 */
export class ExperienceController {
  private state: ExperienceState;
  private listeners = new Set<Listener>();
  private audioEngine = audioManager;
  private bootTimerIds: number[] = [];
  private storyTimerIds: number[] = [];
  private disposed = false;

  constructor() {
    const initialCapabilities = detectWebGLCapabilities();
    const initialAssets = buildInitialAssetManifest();
    const firstChapter = EXPERIENCE_CONFIG.chapters[0];
    const startProgress = firstChapter?.splineProgress ?? 0;

    this.state = {
      mode: 'intro',
      storyPhase: 'chapter1-invitation',
      dialogueIndex: 0,
      activeChapterIndex: 0,
      progress: startProgress,
      walkSpeedMps: 1.45,
      cameraPreset: 'establishing',
      customCameraFocus: null,
      lightingPreset: 'auto',
      cameraTransitionId: 0,
      arrival: {
        atStation: true,
        stationIndex: 0,
        awaitingContinue: false,
        interactionCompleted: false,
        visitedIndices: [0],
      },
      lastArrivalEventId: 0,
      activeCardId: firstChapter?.id ?? null,
      controlsCollapsed:
        typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches,
      manifestOpen: false,
      useFallback2D: !initialCapabilities.supported,
      actors: this.computeActorsAt(startProgress, firstChapter?.characterPoses),
      previewModelUrls: {},
      characterReports: {},
      audio: {
        enabled: false,
        muted: true,
        volume: EXPERIENCE_CONFIG.soundtrack.volume,
        trackStatus: EXPERIENCE_CONFIG.soundtrack.url ? 'loading' : 'awaiting-asset',
        lastCue: null,
      },
      loading: {
        phase: 'initializing',
        progress: 10,
        message: 'Preparing the twilight trail…',
        isComplete: false,
        loadedCount: 0,
        totalCount: 0,
        errors: [],
      },
      capabilities: initialCapabilities,
      assets: initialAssets,
    };

    this.audioEngine.configureTrack(
      EXPERIENCE_CONFIG.soundtrack.url,
      EXPERIENCE_CONFIG.soundtrack.volume,
    );

    // Route all memory reveal chimes through the single volume/mute-aware AudioEngine
    memoryRegistry.setRevealSoundHandler((soundId) => {
      this.audioEngine.playCue(soundId);
    });

    // Route Fun Zone audio cues and completion transition to Wishing Tree
    funZoneController.setSoundHandler((cueId) => {
      this.audioEngine.playCue(cueId);
    });
    funZoneController.setAutoProceedHandler(() => {
      this.proceedFromFunZoneToWishingTree();
    });

    // Route Wishing Tree chimes & completion transition into Chapter 6 (The Final Walk)
    wishingTreeController.setSoundHandler((cueId) => {
      this.audioEngine.playCue(cueId);
    });
    wishingTreeController.setAutoProceedHandler(() => {
      this.proceedFromWishingTreeToFinale();
    });

    // Route Finale sounds, warm climax music transition & hilltop positioning
    finaleController.setSoundHandler((cueId) => {
      this.audioEngine.playCue(cueId);
    });
    finaleController.setClimaxHandler((enabled) => {
      this.audioEngine.setClimaxMode(enabled);
    });
    finaleController.setHilltopCallback(() => {
      this.moveCharactersToHilltopViewpoint();
    });

    // Turn both characters smoothly toward the glowing MemoryStation during reveals
    // and gently duck background music so reveal chimes stay clear without pausing playback.
    memoryRegistry.setPhotoFocusHandler((chapterId, active) => {
      this.audioEngine.setStationDucking(active);
      const targetChapter = EXPERIENCE_CONFIG.chapters.find((c) => c.id === chapterId);
      const ids: CharacterId[] = ['sreejith', 'aswathy'];
      if (active && targetChapter) {
        const placement = getChapterAnchorPlacement(
          targetChapter.splineProgress,
          targetChapter.side,
          targetChapter.lateralOffset,
        );
        ids.forEach((id) => {
          characterAnimationController.setLookTarget(
            id,
            [placement.position[0], 1.7, placement.position[2]],
            'photo',
          );
        });
      } else {
        ids.forEach((id) => {
          characterAnimationController.setLookTarget(id, null, 'path');
        });
      }
    });
  }

  public getState = (): ExperienceState => this.state;

  public subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private emit(): void {
    if (this.disposed) return;
    this.listeners.forEach((listener) => listener());
  }

  private setState(partial: Partial<ExperienceState>): void {
    this.state = { ...this.state, ...partial };
    this.emit();
  }

  private computeActorsAt(
    progress: number,
    poseOverride?: Record<CharacterId, CharacterAnimationState>,
    headingOverrideRad = 0,
  ): ExperienceState['actors'] {
    const sreejithCfg = EXPERIENCE_CONFIG.characters.sreejith;
    const aswathyCfg = EXPERIENCE_CONFIG.characters.aswathy;

    const formation = storyPathSystem.getFormationPose(
      progress,
      sreejithCfg.laneOffset,
      aswathyCfg.laneOffset,
    );

    const isMoving = this.state?.mode === 'playing';
    const defaultAnim: CharacterAnimationState = isMoving ? 'walk' : 'idle';

    return {
      sreejith: {
        position: formation.sreejith.position,
        rotationY: formation.sreejith.rotationY + sreejithCfg.headingOffsetRad + headingOverrideRad,
        animation: poseOverride?.sreejith ?? defaultAnim,
      },
      aswathy: {
        position: formation.aswathy.position,
        rotationY: formation.aswathy.rotationY + aswathyCfg.headingOffsetRad + headingOverrideRad,
        animation: poseOverride?.aswathy ?? defaultAnim,
      },
    };
  }

  /**
   * Boots the loading lifecycle cleanly. Because GLBs and photos are not yet
   * attached, only procedural systems report ready — missing files remain
   * explicitly marked as `awaiting-asset`.
   */
  public startBootstrap(): void {
    this.clearBootTimers();

    const assetEntries = Object.values(this.state.assets);
    const proceduralReady = assetEntries.filter((a) => a.status === 'procedural-ready').length;

    const steps: Array<{ delay: number; progress: number; phase: ExperienceState['loading']['phase']; message: string }> = [
      {
        delay: 140,
        progress: 35,
        phase: 'probing',
        message: this.state.capabilities.supported
          ? `Checking graphics tier (${this.state.capabilities.tier})…`
          : 'WebGL unavailable — preparing illustrated fallback…',
      },
      {
        delay: 420,
        progress: 70,
        phase: 'loading-assets',
        message: 'Initializing scene controller, path spline, and lantern stage…',
      },
      {
        delay: 760,
        progress: 100,
        phase: 'ready',
        message: 'Stage ready — awaiting final character GLBs and photographs.',
      },
    ];

    this.setState({
      loading: {
        phase: 'initializing',
        progress: 15,
        message: 'Preparing the twilight trail…',
        isComplete: false,
        loadedCount: proceduralReady,
        totalCount: assetEntries.length,
        errors: [],
      },
    });

    for (const step of steps) {
      const id = window.setTimeout(() => {
        if (this.disposed) return;
        this.setState({
          loading: {
            ...this.state.loading,
            phase: step.phase,
            progress: step.progress,
            message: step.message,
            isComplete: step.phase === 'ready',
            loadedCount: step.phase === 'ready' ? assetEntries.length : proceduralReady,
            totalCount: assetEntries.length,
          },
        });
      }, step.delay);
      this.bootTimerIds.push(id);
    }
  }

  public skipLoading(): void {
    this.clearBootTimers();
    this.setState({
      loading: {
        ...this.state.loading,
        phase: 'ready',
        progress: 100,
        message: 'Ready',
        isComplete: true,
      },
    });
  }

  public enterExperience(): void {
    this.skipLoading();
    if (this.state.mode === 'intro') {
      const mobile =
        typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches;
      this.setState({
        mode: 'paused',
        storyPhase: 'chapter1-invitation',
        dialogueIndex: 0,
        controlsCollapsed: mobile ? true : this.state.controlsCollapsed,
      });
    }
  }

  /**
   * Triggered by Chapter 1's "Let's Begin" button:
   * 1. Unlocks & starts the background music immediately.
   * 2. Opens the enchanted wooden entrance doors.
   * 3. Flies the camera smoothly into the forest via GSAP.
   * 4. Begins Chapter 2 character introduction with waving animations.
   */
  public async beginFromInvitation(): Promise<void> {
    this.clearStoryTimers();

    // Start background music & forest ambience strictly after explicit user gesture
    await this.audioEngine.play();
    this.audioEngine.setMood('opening');
    this.audioEngine.playCue('chime-warm');

    const startT = EXPERIENCE_CONFIG.chapters[0]?.splineProgress ?? 0.13;
    const introPoses: Record<CharacterId, CharacterAnimationState> = {
      sreejith: 'wave',
      aswathy: 'wave',
    };
    const actors = this.computeActorsAt(startT, introPoses, Math.PI);

    characterAnimationController.setAllWalkPaused(false);
    (['sreejith', 'aswathy'] as CharacterId[]).forEach((id) => {
      characterAnimationController.requestState(id, 'wave', { fadeDuration: 0.35 });
      characterAnimationController.setLookTarget(id, null, 'path');
    });

    this.setState({
      mode: 'paused',
      storyPhase: 'door-opening',
      dialogueIndex: 0,
      progress: startT,
      activeChapterIndex: 0,
      actors,
      audio: {
        ...this.state.audio,
        enabled: true,
        muted: false,
        lastCue: 'chime-warm',
      },
    });

    const delayMs = this.state.capabilities.prefersReducedMotion ? 250 : 2350;
    const tIntro = window.setTimeout(() => {
      if (this.disposed) return;
      this.setState({
        storyPhase: 'chapter2-intro',
        dialogueIndex: 0,
      });
      this.setChapterTwoDialogueIndex(0);
    }, delayMs);
    this.storyTimerIds.push(tIntro);
  }

  /**
   * Advances Chapter 2 dialogue line & triggers choreographed waving/reactions.
   */
  public setChapterTwoDialogueIndex(index: number): void {
    const clamped = Math.max(0, Math.min(2, index));
    const startT = EXPERIENCE_CONFIG.chapters[0]?.splineProgress ?? 0.13;

    const linePoses: Record<CharacterId, CharacterAnimationState> =
      clamped === 0
        ? { sreejith: 'wave', aswathy: 'idle' }
        : clamped === 1
          ? { sreejith: 'turnTowardPartner', aswathy: 'wave' }
          : { sreejith: 'point', aswathy: 'laugh' };

    const actors = this.computeActorsAt(startT, linePoses, Math.PI);

    (['sreejith', 'aswathy'] as CharacterId[]).forEach((id) => {
      const otherId: CharacterId = id === 'sreejith' ? 'aswathy' : 'sreejith';
      const pose = linePoses[id];
      characterAnimationController.requestState(id, pose, { fadeDuration: 0.32 });
      if (pose === 'turnTowardPartner') {
        characterAnimationController.setLookTarget(id, actors[otherId].position, 'partner');
      } else {
        characterAnimationController.setLookTarget(id, null, 'path');
      }
    });

    this.audioEngine.playCue(clamped === 1 ? 'chime-soft' : 'chime-bell');
    this.setState({
      dialogueIndex: clamped,
      actors,
    });
  }

  /**
   * Completes Chapter 2, smoothly transitions characters to face the forest trail,
   * sweeps the camera behind them, and starts the automated walking journey.
   */
  public finishChapterTwoAndWalk(): void {
    this.clearStoryTimers();
    const startT = EXPERIENCE_CONFIG.chapters[0]?.splineProgress ?? 0.13;
    const actors = this.computeActorsAt(startT, { sreejith: 'walk', aswathy: 'walk' }, 0);

    memoryRegistry.closeViewer();
    this.audioEngine.setMood('memory-trail');
    characterAnimationController.setAllWalkPaused(false);
    (['sreejith', 'aswathy'] as CharacterId[]).forEach((id) => {
      characterAnimationController.requestState(id, 'walk', {
        fadeDuration: 0.4,
        playbackSpeed: 1,
      });
      characterAnimationController.setLookTarget(id, null, 'path');
    });

    this.setState({
      storyPhase: 'journey',
      mode: 'playing',
      progress: startT,
      activeChapterIndex: 0,
      activeCardId: EXPERIENCE_CONFIG.chapters[0]?.id ?? null,
      cameraPreset: 'tracking',
      customCameraFocus: null,
      cameraTransitionId: this.state.cameraTransitionId + 1,
      arrival: {
        atStation: false,
        stationIndex: null,
        awaitingContinue: false,
        interactionCompleted: true,
        visitedIndices: [0],
      },
      actors,
    });
  }

  private syncCharacterAnimationController(
    mode: ExperienceMode,
    chapterIndex: number,
    actors: ExperienceState['actors'],
  ): void {
    const chapter = EXPERIENCE_CONFIG.chapters[chapterIndex];
    if (!chapter) return;

    const ids: CharacterId[] = ['sreejith', 'aswathy'];

    if (mode === 'playing') {
      ids.forEach((id) => {
        characterAnimationController.requestState(id, 'walk', {
          fadeDuration: 0.34,
          playbackSpeed: 1,
        });
        characterAnimationController.setLookTarget(id, null, 'path');
      });
      return;
    }

    // Active photograph world position shared with MemoryStopAnchor
    const hasPhoto = Boolean(chapter.photo);
    const photoPlacement = hasPhoto
      ? getChapterAnchorPlacement(
          chapter.splineProgress,
          chapter.side,
          chapter.lateralOffset,
        )
      : null;

    ids.forEach((id) => {
      const otherId: CharacterId = id === 'sreejith' ? 'aswathy' : 'sreejith';
      const targetState = chapter.characterPoses[id] ?? 'idle';

      characterAnimationController.requestState(id, targetState, {
        fadeDuration: 0.35,
      });

      if (photoPlacement) {
        characterAnimationController.setLookTarget(
          id,
          [photoPlacement.position[0], 1.7, photoPlacement.position[2]],
          'photo',
        );
      } else if (targetState === 'turnTowardPartner') {
        characterAnimationController.setLookTarget(id, actors[otherId].position, 'partner');
      } else {
        characterAnimationController.setLookTarget(id, null, 'path');
      }
    });
  }

  public setMode(mode: ExperienceMode): void {
    const chapter = EXPERIENCE_CONFIG.chapters[this.state.activeChapterIndex];
    const poses =
      mode === 'playing'
        ? { sreejith: 'walk' as const, aswathy: 'walk' as const }
        : chapter?.characterPoses;

    const actors = this.computeActorsAt(this.state.progress, poses);
    characterAnimationController.setAllWalkPaused(false);
    this.syncCharacterAnimationController(mode, this.state.activeChapterIndex, actors);

    this.setState({
      mode,
      actors,
    });
  }

  /**
   * Starts automated synchronized walking from the current trail position (or
   * cleanly restarts from the trailhead if already at the finale).
   */
  public startWalking(): void {
    const firstT = EXPERIENCE_CONFIG.chapters[0]?.splineProgress ?? 0;
    const shouldRestart = this.state.progress >= 0.99;
    const startT = shouldRestart ? firstT : this.state.progress;
    const visited = shouldRestart
      ? [0]
      : Array.from(new Set([...this.state.arrival.visitedIndices, this.state.activeChapterIndex]));

    const nextPreset: CameraPreset =
      this.state.cameraPreset === 'establishing' || this.state.cameraPreset === 'focus'
        ? 'tracking'
        : this.state.cameraPreset;
    const presetChanged = nextPreset !== this.state.cameraPreset;

    const actors = this.computeActorsAt(startT, { sreejith: 'walk', aswathy: 'walk' });
    memoryRegistry.closeViewer();
    characterAnimationController.setAllWalkPaused(false);
    this.syncCharacterAnimationController('playing', shouldRestart ? 0 : this.state.activeChapterIndex, actors);

    this.setState({
      mode: 'playing',
      progress: startT,
      activeChapterIndex: shouldRestart ? 0 : this.state.activeChapterIndex,
      activeCardId: shouldRestart ? EXPERIENCE_CONFIG.chapters[0]?.id ?? null : this.state.activeCardId,
      cameraPreset: nextPreset,
      customCameraFocus: null,
      cameraTransitionId: presetChanged
        ? this.state.cameraTransitionId + 1
        : this.state.cameraTransitionId,
      arrival: {
        atStation: false,
        stationIndex: null,
        awaitingContinue: false,
        interactionCompleted: true,
        visitedIndices: visited,
      },
      actors,
    });
  }

  /**
   * Pauses walking cleanly in place without resetting the characters' walk
   * animation cycle so resuming picks up seamlessly from the exact stride phase.
   */
  public pauseWalking(): void {
    if (this.state.mode !== 'playing') return;
    if (!this.state.arrival.atStation) {
      characterAnimationController.setAllWalkPaused(true);
    }
    this.setState({ mode: 'paused' });
  }

  /**
   * Resumes walking after a mid-path pause or after completing a memory station.
   */
  public resumeWalking(): void {
    if (this.state.progress >= 0.99) {
      this.startWalking();
      return;
    }

    const activeIdx = this.state.activeChapterIndex;
    const visited = Array.from(new Set([...this.state.arrival.visitedIndices, activeIdx]));
    const leavingStation = this.state.arrival.atStation || this.state.arrival.awaitingContinue;
    const nextPreset: CameraPreset =
      leavingStation && (this.state.cameraPreset === 'focus' || this.state.cameraPreset === 'establishing')
        ? 'tracking'
        : this.state.cameraPreset;
    const presetChanged = nextPreset !== this.state.cameraPreset;

    const actors = this.computeActorsAt(this.state.progress, { sreejith: 'walk', aswathy: 'walk' });
    memoryRegistry.closeViewer();
    characterAnimationController.setAllWalkPaused(false);
    (['sreejith', 'aswathy'] as CharacterId[]).forEach((id) => {
      characterAnimationController.requestState(id, 'walk', {
        fadeDuration: 0.34,
        playbackSpeed: 1,
      });
      characterAnimationController.setLookTarget(id, null, 'path');
    });

    this.setState({
      mode: 'playing',
      cameraPreset: nextPreset,
      customCameraFocus: null,
      cameraTransitionId: presetChanged
        ? this.state.cameraTransitionId + 1
        : this.state.cameraTransitionId,
      arrival: {
        atStation: false,
        stationIndex: null,
        awaitingContinue: false,
        interactionCompleted: true,
        visitedIndices: visited,
      },
      actors,
    });
  }

  /**
   * Triggers a formal station arrival event: pauses pair at the waypoint,
   * turns characters toward the active photograph/partner, plays audio cue,
   * and executes a jump-free GSAP focus camera transition.
   */
  public triggerArrivalEvent(waypointIndex: number): void {
    const clamped = Math.max(0, Math.min(EXPERIENCE_CONFIG.chapters.length - 1, waypointIndex));
    const chapter = EXPERIENCE_CONFIG.chapters[clamped];
    if (!chapter) return;

    const isFinale = clamped === EXPERIENCE_CONFIG.chapters.length - 1;
    // If Chapter 6 (The Final Walk) is actively running its montage, let it finish naturally
    // into the hilltop countdown rather than snapping early to the old station photo card.
    if (isFinale && finaleController.getSnapshot().active) {
      const hilltopT = EXPERIENCE_CONFIG.chapters[clamped]?.splineProgress ?? 0.94;
      const actors = this.computeActorsAt(hilltopT, { sreejith: 'lookAround', aswathy: 'surprised' });
      this.setState({
        mode: 'finale',
        activeChapterIndex: clamped,
        progress: hilltopT,
        actors,
        arrival: {
          ...this.state.arrival,
          atStation: true,
          stationIndex: clamped,
          visitedIndices: Array.from(new Set([...this.state.arrival.visitedIndices, clamped])),
        },
      });
      return;
    }

    const mode: ExperienceMode = isFinale ? 'finale' : 'paused';
    this.audioEngine.playCue(chapter.audioCueId ?? 'chime-soft');

    const visited = Array.from(
      new Set([...this.state.arrival.visitedIndices, clamped]),
    );

    characterAnimationController.setAllWalkPaused(false);
    const actors = this.computeActorsAt(chapter.splineProgress, chapter.characterPoses);
    this.syncCharacterAnimationController(mode, clamped, actors);

    // Preload & automatically reveal ONLY the photos associated with this stop
    const chapterMemories = memoryRegistry.getMemoriesForChapter(chapter.id);
    const nextChapterMemory = memoryRegistry.getUnrevealedForChapter(chapter.id)[0] ?? chapterMemories[0];

    if (nextChapterMemory) {
      memoryRegistry.preloadMemoryImage(nextChapterMemory.id);
    }

    this.setState({
      mode,
      activeChapterIndex: clamped,
      progress: chapter.splineProgress,
      activeCardId: chapter.id,
      cameraPreset: 'focus',
      customCameraFocus: null,
      cameraTransitionId: this.state.cameraTransitionId + 1,
      arrival: {
        atStation: true,
        stationIndex: clamped,
        awaitingContinue: !isFinale,
        interactionCompleted: false,
        visitedIndices: visited,
      },
      lastArrivalEventId: this.state.lastArrivalEventId + 1,
      actors,
      audio: {
        ...this.state.audio,
        lastCue: chapter.audioCueId ?? null,
      },
    });

    // Begin choreographed reveal sequence strictly for this stop's photos
    if (isFinale) {
      finaleController.startFinalWalk();
    } else if (chapterMemories.length > 0) {
      memoryRegistry.startStationArrivalReveal(chapter.id);
    }
  }

  public completeStationInteraction(autoResume = false): void {
    this.setState({
      arrival: {
        ...this.state.arrival,
        interactionCompleted: true,
      },
    });
    if (autoResume) {
      this.resumeWalking();
    }
  }

  /**
   * Guides Sreejith & Aswathy smoothly from Chapter 4 (The Magical Fun Zone)
   * onward toward the Wishing Tree Clearing (Chapter index 3).
   */
  public proceedFromFunZoneToWishingTree(): void {
    funZoneController.exitFunZone();
    memoryRegistry.closeViewer();

    const startT = EXPERIENCE_CONFIG.chapters[2]?.splineProgress ?? 0.51;
    const visited = Array.from(new Set([...this.state.arrival.visitedIndices, 0, 1, 2]));
    const actors = this.computeActorsAt(startT, { sreejith: 'walk', aswathy: 'walk' });

    characterAnimationController.setAllWalkPaused(false);
    (['sreejith', 'aswathy'] as CharacterId[]).forEach((id) => {
      characterAnimationController.requestState(id, 'walk', {
        fadeDuration: 0.36,
        playbackSpeed: 1,
      });
      characterAnimationController.setLookTarget(id, null, 'path');
    });

    this.audioEngine.setMood('memory-trail');
    this.audioEngine.playCue('chime-warm');
    this.setState({
      mode: 'playing',
      progress: startT,
      activeChapterIndex: 2,
      activeCardId: EXPERIENCE_CONFIG.chapters[2]?.id ?? null,
      cameraPreset: 'tracking',
      customCameraFocus: null,
      cameraTransitionId: this.state.cameraTransitionId + 1,
      arrival: {
        atStation: false,
        stationIndex: null,
        awaitingContinue: false,
        interactionCompleted: true,
        visitedIndices: visited,
      },
      actors,
    });
  }

  /**
   * Transitions smoothly from Chapter 5 (The Wishing Tree) into Chapter 6
   * (The Final Walk) with rear cinematic tracking camera & floating montage.
   */
  public proceedFromWishingTreeToFinale(): void {
    wishingTreeController.exitWishingTree();
    funZoneController.exitFunZone();
    memoryRegistry.closeViewer();

    const startT = EXPERIENCE_CONFIG.chapters[3]?.splineProgress ?? 0.74;
    const visited = Array.from(new Set([...this.state.arrival.visitedIndices, 0, 1, 2, 3]));
    const actors = this.computeActorsAt(startT, { sreejith: 'walk', aswathy: 'walk' });

    characterAnimationController.setAllWalkPaused(false);
    (['sreejith', 'aswathy'] as CharacterId[]).forEach((id) => {
      characterAnimationController.requestState(id, 'walk', {
        fadeDuration: 0.4,
        playbackSpeed: 0.92,
      });
      characterAnimationController.setLookTarget(id, null, 'path');
    });

    this.setState({
      mode: 'playing',
      walkSpeedMps: 0.85,
      progress: startT,
      activeChapterIndex: 3,
      activeCardId: EXPERIENCE_CONFIG.chapters[3]?.id ?? null,
      cameraPreset: 'tracking',
      customCameraFocus: null,
      cameraTransitionId: this.state.cameraTransitionId + 1,
      arrival: {
        atStation: false,
        stationIndex: null,
        awaitingContinue: false,
        interactionCompleted: true,
        visitedIndices: visited,
      },
      actors,
    });

    finaleController.startFinalWalk();
  }

  /**
   * Places both characters firmly at the hilltop viewpoint overlooking the
   * mirror pond and fireworks stage for Chapter 7.
   */
  public moveCharactersToHilltopViewpoint(): void {
    const hilltopT = 0.952;
    const actors = this.computeActorsAt(hilltopT, {
      sreejith: 'lookAround',
      aswathy: 'surprised',
    });
    this.setState({
      mode: 'finale',
      progress: hilltopT,
      activeChapterIndex: EXPERIENCE_CONFIG.chapters.length - 1,
      activeCardId: EXPERIENCE_CONFIG.chapters[EXPERIENCE_CONFIG.chapters.length - 1]?.id ?? null,
      cameraPreset: 'focus',
      cameraTransitionId: this.state.cameraTransitionId + 1,
      actors,
    });
  }

  /**
   * Completely resets the entire adventure back to Chapter 1 without reloading
   * the browser (controller state, characters, photo reveals, Fun Zone,
   * Wishing Tree, Finale, camera framing, and soundtrack score).
   */
  public replayAdventure(): void {
    this.clearStoryTimers();
    finaleController.reset();
    wishingTreeController.reset();
    funZoneController.reset();
    memoryRegistry.resetRevealed();
    this.audioEngine.resetScore();

    const firstChapter = EXPERIENCE_CONFIG.chapters[0];
    const startT = firstChapter?.splineProgress ?? 0.13;
    const actors = this.computeActorsAt(startT, firstChapter?.characterPoses);

    characterAnimationController.setAllWalkPaused(false);
    (['sreejith', 'aswathy'] as CharacterId[]).forEach((id) => {
      characterAnimationController.requestState(id, 'idle', { fadeDuration: 0.25 });
      characterAnimationController.setLookTarget(id, null, 'path');
    });

    if (!this.state.audio.muted) {
      this.audioEngine.startAmbientMusic();
      this.audioEngine.playCue('chime-soft');
    }

    this.setState({
      mode: 'paused',
      storyPhase: 'chapter1-invitation',
      dialogueIndex: 0,
      activeChapterIndex: 0,
      progress: startT,
      walkSpeedMps: 1.45,
      cameraPreset: 'establishing',
      customCameraFocus: null,
      lightingPreset: 'auto',
      cameraTransitionId: this.state.cameraTransitionId + 1,
      arrival: {
        atStation: true,
        stationIndex: 0,
        awaitingContinue: false,
        interactionCompleted: false,
        visitedIndices: [0],
      },
      activeCardId: firstChapter?.id ?? null,
      actors,
    });
  }

  public togglePlayback(): void {
    if (this.state.mode === 'playing') {
      this.pauseWalking();
    } else if (this.state.arrival.awaitingContinue) {
      this.resumeWalking();
    } else if (this.state.progress > (EXPERIENCE_CONFIG.chapters[0]?.splineProgress ?? 0) && this.state.progress < 0.99) {
      this.resumeWalking();
    } else {
      this.startWalking();
    }
  }

  public goToChapter(index: number, focusStop = true): void {
    const clamped = Math.max(0, Math.min(EXPERIENCE_CONFIG.chapters.length - 1, index));
    const chapter = EXPERIENCE_CONFIG.chapters[clamped];
    if (!chapter) return;

    const isFinale = clamped === EXPERIENCE_CONFIG.chapters.length - 1;
    const mode: ExperienceMode = isFinale ? 'finale' : 'paused';
    this.audioEngine.playCue(chapter.audioCueId ?? 'chime-soft');

    // Treat stations prior to the jump target as visited so forward walking feels coherent
    const visited = EXPERIENCE_CONFIG.chapters
      .filter((ch) => ch.index <= clamped)
      .map((ch) => ch.index);

    memoryRegistry.closeViewer();
    if (chapter.id !== 'magical-playground') {
      funZoneController.exitFunZone();
    }
    if (chapter.id !== 'wishing-tree') {
      wishingTreeController.exitWishingTree();
    }
    characterAnimationController.setAllWalkPaused(false);
    const actors = this.computeActorsAt(chapter.splineProgress, chapter.characterPoses);
    this.syncCharacterAnimationController(mode, clamped, actors);

    this.setState({
      mode,
      activeChapterIndex: clamped,
      progress: chapter.splineProgress,
      activeCardId: chapter.id,
      cameraPreset: focusStop ? 'focus' : this.state.cameraPreset,
      customCameraFocus: null,
      cameraTransitionId: this.state.cameraTransitionId + 1,
      arrival: {
        atStation: true,
        stationIndex: clamped,
        awaitingContinue: clamped > 0 && !isFinale,
        interactionCompleted: false,
        visitedIndices: visited,
      },
      actors,
      audio: {
        ...this.state.audio,
        lastCue: chapter.audioCueId ?? null,
      },
    });
  }

  public moveToNextWaypoint(): void {
    const nextWp = storyPathSystem.getNextWaypoint(this.state.activeChapterIndex);
    if (!nextWp) return;
    this.goToChapter(nextWp.index, true);
  }

  public nextChapter(): void {
    this.moveToNextWaypoint();
  }

  public prevChapter(): void {
    this.goToChapter(this.state.activeChapterIndex - 1, true);
  }

  /**
   * Advances normalized progress along the spline [0, 1].
   * Automatically resolves the closest active chapter when crossing thresholds.
   */
  public setProgress(nextProgress: number, fromPlaybackTick = false): void {
    const progress = Math.max(0, Math.min(1, nextProgress));
    let nearestIndex = 0;
    let minDist = Infinity;

    for (const ch of EXPERIENCE_CONFIG.chapters) {
      const dist = Math.abs(ch.splineProgress - progress);
      if (dist < minDist) {
        minDist = dist;
        nearestIndex = ch.index;
      }
    }

    const chapter = EXPERIENCE_CONFIG.chapters[nearestIndex];
    const reachedEnd = fromPlaybackTick && progress >= 0.999;

    const mode: ExperienceMode = reachedEnd
      ? 'finale'
      : fromPlaybackTick
        ? 'playing'
        : this.state.mode;

    const poses =
      mode === 'playing'
        ? { sreejith: 'walk' as const, aswathy: 'walk' as const }
        : chapter?.characterPoses;

    const actors = this.computeActorsAt(progress, poses);
    if (!fromPlaybackTick) {
      characterAnimationController.setAllWalkPaused(false);
    }
    if (reachedEnd) {
      this.syncCharacterAnimationController(mode, nearestIndex, actors);
    }

    // When scrubbing manually backward/forward, allow re-triggering waypoints strictly ahead of the scrubber
    const nextArrival = fromPlaybackTick
      ? this.state.arrival
      : {
          atStation: false,
          stationIndex: null,
          awaitingContinue: false,
          interactionCompleted: false,
          visitedIndices: EXPERIENCE_CONFIG.chapters
            .filter((ch) => ch.splineProgress < progress - 0.015)
            .map((ch) => ch.index),
        };

    this.setState({
      mode,
      progress,
      activeChapterIndex: nearestIndex,
      activeCardId: chapter?.id ?? this.state.activeCardId,
      arrival: nextArrival,
      actors,
    });
  }

  public triggerCameraTransition(
    preset: CameraPreset,
    customKeyframe: CameraKeyframe | null = null,
  ): void {
    this.setState({
      cameraPreset: preset,
      customCameraFocus: preset === 'focus' ? customKeyframe : null,
      cameraTransitionId: this.state.cameraTransitionId + 1,
    });
  }

  public focusOnWorldObject(
    objectPosition: Vec3Tuple,
    cameraOffset: Vec3Tuple = [3.6, 1.4, 4.2],
  ): void {
    const keyframe: CameraKeyframe = {
      position: [
        objectPosition[0] + cameraOffset[0],
        objectPosition[1] + cameraOffset[1],
        objectPosition[2] + cameraOffset[2],
      ],
      target: objectPosition,
    };
    this.triggerCameraTransition('focus', keyframe);
  }

  public setCameraPreset(preset: CameraPreset): void {
    this.triggerCameraTransition(preset, null);
  }

  public setLightingPreset(lightingPreset: LightingPresetId): void {
    this.setState({ lightingPreset });
  }

  public toggleControlsCollapsed(): void {
    this.setState({ controlsCollapsed: !this.state.controlsCollapsed });
  }

  public setManifestOpen(open: boolean): void {
    this.setState({ manifestOpen: open });
  }

  public setUseFallback2D(useFallback: boolean): void {
    this.setState({ useFallback2D: useFallback });
  }

  public setQualityTier(tier: QualityTier): void {
    this.setState({
      capabilities: {
        ...this.state.capabilities,
        tier,
      },
    });
  }

  public reportContextLost(lost: boolean): void {
    this.setState({
      capabilities: {
        ...this.state.capabilities,
        contextLost: lost,
      },
      useFallback2D: lost ? true : this.state.useFallback2D,
    });
  }

  public updateAssetStatus(id: string, status: AssetStatus, errorMessage?: string): void {
    const existing = this.state.assets[id];
    if (!existing) return;
    if (existing.status === status && existing.errorMessage === errorMessage) return;

    const updatedAssets = {
      ...this.state.assets,
      [id]: {
        ...existing,
        status,
        errorMessage,
      },
    };

    const nextErrors = Object.values(updatedAssets)
      .filter((a) => a.status === 'error' && a.errorMessage)
      .map((a) => `${a.label}: ${a.errorMessage}`);

    this.setState({
      assets: updatedAssets,
      loading: {
        ...this.state.loading,
        errors: nextErrors,
      },
    });
  }

  public setPreviewModelUrl(characterId: CharacterId, url: string): void {
    const prev = this.state.previewModelUrls[characterId];
    if (prev && prev.startsWith('blob:') && prev !== url) {
      URL.revokeObjectURL(prev);
    }
    this.setState({
      previewModelUrls: {
        ...this.state.previewModelUrls,
        [characterId]: url,
      },
    });
    this.updateAssetStatus(`char-${characterId}`, 'loading');
  }

  public clearPreviewModelUrl(characterId: CharacterId): void {
    const prev = this.state.previewModelUrls[characterId];
    if (prev && prev.startsWith('blob:')) {
      URL.revokeObjectURL(prev);
    }
    const nextPreviews = { ...this.state.previewModelUrls };
    delete nextPreviews[characterId];

    const nextReports = { ...this.state.characterReports };
    delete nextReports[characterId];

    this.setState({
      previewModelUrls: nextPreviews,
      characterReports: nextReports,
    });
    const configUrl = EXPERIENCE_CONFIG.characters[characterId].modelUrl;
    this.updateAssetStatus(`char-${characterId}`, configUrl ? 'loading' : 'awaiting-asset');
  }

  public setCharacterReport(report: GLBValidationReport): void {
    this.setState({
      characterReports: {
        ...this.state.characterReports,
        [report.characterId]: report,
      },
    });
  }

  public setActorAnimation(characterId: CharacterId, animation: CharacterAnimationState): void {
    const currentActor = this.state.actors[characterId];
    characterAnimationController.requestState(characterId, animation, {
      fadeDuration: 0.3,
    });
    if (animation === 'turnTowardPartner') {
      const otherId: CharacterId = characterId === 'sreejith' ? 'aswathy' : 'sreejith';
      characterAnimationController.setLookTarget(
        characterId,
        this.state.actors[otherId].position,
        'partner',
      );
    }
    this.setState({
      actors: {
        ...this.state.actors,
        [characterId]: {
          ...currentActor,
          animation,
        },
      },
    });
  }

  public focusCharactersOnActivePhoto(active: boolean): void {
    const chapter = EXPERIENCE_CONFIG.chapters[this.state.activeChapterIndex];
    const hasPhoto = active && Boolean(chapter?.photo);
    const ids: CharacterId[] = ['sreejith', 'aswathy'];

    if (hasPhoto && chapter) {
      const placement = getChapterAnchorPlacement(
        chapter.splineProgress,
        chapter.side,
        chapter.lateralOffset,
      );
      ids.forEach((id) => {
        characterAnimationController.setLookTarget(
          id,
          [placement.position[0], 1.7, placement.position[2]],
          'photo',
        );
      });
    } else {
      ids.forEach((id) => {
        characterAnimationController.setLookTarget(id, null, 'path');
      });
    }
  }

  public async toggleAudioMute(): Promise<void> {
    await this.audioEngine.unlock();
    const nextMuted = !this.state.audio.muted;
    this.audioEngine.setMuted(nextMuted);
    if (!nextMuted) {
      this.audioEngine.playCue('chime-soft');
    }
    this.setState({
      audio: {
        ...this.state.audio,
        enabled: true,
        muted: nextMuted,
      },
    });
  }

  public async toggleAudioPlayback(): Promise<void> {
    await this.audioEngine.togglePlayPause();
    const snap = this.audioEngine.getSnapshot();
    this.setState({
      audio: {
        ...this.state.audio,
        enabled: true,
        muted: snap.muted,
      },
    });
  }

  public setAudioVolume(volume: number): void {
    const clamped = Math.max(0, Math.min(1, volume));
    this.audioEngine.setVolume(clamped);
    this.setState({
      audio: {
        ...this.state.audio,
        volume: clamped,
      },
    });
  }

  public playFootstep(): void {
    if (this.state.audio.muted || !this.state.audio.enabled) return;
    this.audioEngine.playCue('footstep');
  }

  public playFireworkBurst(): void {
    if (this.state.audio.muted || !this.state.audio.enabled) return;
    this.audioEngine.playCue('firework-burst');
  }

  private clearBootTimers(): void {
    for (const id of this.bootTimerIds) {
      window.clearTimeout(id);
    }
    this.bootTimerIds = [];
  }

  private clearStoryTimers(): void {
    for (const id of this.storyTimerIds) {
      window.clearTimeout(id);
    }
    this.storyTimerIds = [];
  }

  public dispose(): void {
    this.disposed = true;
    this.clearBootTimers();
    this.clearStoryTimers();
    this.audioEngine.dispose();
    this.listeners.clear();
  }
}

export const experienceController = new ExperienceController();
