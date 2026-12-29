/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect } from 'react';
import { AssetManifestDrawer } from './components/AssetManifestDrawer';
import { AudioControlButton } from './components/AudioControlButton';
import { ChapterOneInvitation } from './components/ChapterOneInvitation';
import { ChapterPanel } from './components/ChapterPanel';
import { ChapterTwoDialogue } from './components/ChapterTwoDialogue';
import { ControlDock } from './components/ControlDock';
import { FinaleHUD } from './components/FinaleHUD';
import { FunZoneHUD } from './components/FunZoneHUD';
import { LoadingScreen } from './components/LoadingScreen';
import { PhotoReveal } from './components/PhotoReveal';
import { TopBar } from './components/TopBar';
import { WebGLFallback } from './components/WebGLFallback';
import { WishingTreeHUD } from './components/WishingTreeHUD';
import { experienceController } from './controller/ExperienceController';
import { memoryRegistry } from './controller/MemoryRegistry';
import { useFinaleState } from './controller/FinaleController';
import { useFunZoneState } from './controller/FunZoneController';
import { useWishingTreeState } from './controller/WishingTreeController';
import { useExperienceState, useMemoryRegistryState } from './controller/useExperience';
import { EXPERIENCE_CONFIG } from './data/experienceConfig';
import { ExperienceCanvas } from './scene/ExperienceCanvas';

export default function App() {
  const state = useExperienceState();
  const memoryState = useMemoryRegistryState();
  const funZone = useFunZoneState();
  const wishingTree = useWishingTreeState();
  const finale = useFinaleState();

  // Boot loading lifecycle once on mount and gently warm photo cache in background
  useEffect(() => {
    experienceController.startBootstrap();
    const preloadTimer = window.setTimeout(() => {
      memoryRegistry.preloadAllQuietly(2);
    }, 600);
    return () => {
      window.clearTimeout(preloadTimer);
      // Do not dispose singleton controller in React StrictMode double-invoke;
      // audio safely unlocks only on user gesture.
    };
  }, []);

  // Automatically glide straight into Chapter 1 once loading finishes so the
  // enchanted wooden door & "Let's Begin" invitation are the immediate first impression
  useEffect(() => {
    if (state.mode === 'intro' && state.loading.isComplete && state.capabilities.supported) {
      const id = window.setTimeout(() => {
        experienceController.enterExperience();
      }, 280);
      return () => window.clearTimeout(id);
    }
  }, [state.mode, state.loading.isComplete, state.capabilities.supported]);

  // Keyboard shortcuts during main journey
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (state.mode === 'intro' || state.storyPhase !== 'journey') return;

      if (e.key === 'h' || e.key === 'H') {
        experienceController.toggleControlsCollapsed();
      } else if (e.key === 'ArrowRight') {
        experienceController.nextChapter();
      } else if (e.key === 'ArrowLeft') {
        experienceController.prevChapter();
      } else if (e.key === ' ') {
        e.preventDefault();
        experienceController.togglePlayback();
      } else if (e.key === 'Escape' && state.manifestOpen) {
        experienceController.setManifestOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.mode, state.storyPhase, state.manifestOpen]);

  const show3DCanvas = state.capabilities.supported && !state.useFallback2D;
  const inOpeningStory = state.mode !== 'intro' && state.storyPhase !== 'journey';
  const inJourney = state.mode !== 'intro' && state.storyPhase === 'journey';

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0b1120] text-[#f5efe4]">
      {/* Persistent 3D Canvas or graceful 2D fallback */}
      {show3DCanvas ? (
        <ExperienceCanvas />
      ) : (
        <WebGLFallback
          state={state}
          onSelectChapter={(idx) => experienceController.goToChapter(idx, true)}
          onRetry3D={() => experienceController.setUseFallback2D(false)}
        />
      )}

      {/* Minimal top-right audio control popover during Chapter 1 & Chapter 2 opening sequence */}
      {inOpeningStory && (
        <div className="fixed right-4 top-4 z-30 sm:right-6 sm:top-5">
          <AudioControlButton compact />
        </div>
      )}

      {/* Chapter 1: The Mysterious Invitation */}
      {state.mode !== 'intro' && <ChapterOneInvitation />}

      {/* Chapter 2: Our Little Adventure */}
      {state.mode !== 'intro' && <ChapterTwoDialogue />}

      {/* Persistent floating HUD shell once Chapter 2 transitions into automated walking */}
      {inJourney && (
        <>
          {!finale.active && (
            <TopBar
              activeChapterIndex={state.activeChapterIndex}
              totalChapters={EXPERIENCE_CONFIG.chapters.length}
              revealedMemories={memoryState.revealedIds.length}
              totalMemories={memoryState.orderedIds.length}
              onReplay={() => experienceController.replayAdventure()}
            />
          )}

          {finale.active && (
            <div className="fixed right-4 top-4 z-40 sm:right-6 sm:top-5">
              <AudioControlButton compact />
            </div>
          )}

          {show3DCanvas && !funZone.active && !wishingTree.active && !finale.active && (
            <ChapterPanel
              activeChapterIndex={state.activeChapterIndex}
              arrival={state.arrival}
              visible={!state.controlsCollapsed}
              onOpenManifest={() => experienceController.setManifestOpen(true)}
            />
          )}

          {!funZone.active && !wishingTree.active && !finale.active && (
            <ControlDock
              mode={state.mode}
              arrival={state.arrival}
              activeChapterIndex={state.activeChapterIndex}
              progress={state.progress}
              cameraPreset={state.cameraPreset}
              lightingPreset={state.lightingPreset}
              collapsed={state.controlsCollapsed}
              useFallback2D={state.useFallback2D}
              onTogglePlay={() => experienceController.togglePlayback()}
              onPrev={() => experienceController.prevChapter()}
              onNext={() => experienceController.moveToNextWaypoint()}
              onScrub={(v) => experienceController.setProgress(v, false)}
              onCameraPreset={(preset) => experienceController.triggerCameraTransition(preset)}
              onLightingPreset={(preset) => experienceController.setLightingPreset(preset)}
              onToggleCollapsed={() => experienceController.toggleControlsCollapsed()}
            />
          )}

          <FunZoneHUD />
          <WishingTreeHUD />
          <FinaleHUD />
        </>
      )}

      {/* Initial brief twilight loading screen */}
      {state.mode === 'intro' && (
        <LoadingScreen
          loading={state.loading}
          assets={state.assets}
          onEnter={() => experienceController.enterExperience()}
          onRetry={() => experienceController.startBootstrap()}
          onOpenManifest={() => experienceController.setManifestOpen(true)}
        />
      )}

      {/* Choreographed animated PhotoReveal component */}
      <PhotoReveal />

      {/* Asset manifest & character pipeline side drawer */}
      <AssetManifestDrawer
        open={state.manifestOpen}
        assets={state.assets}
        state={state}
        onClose={() => experienceController.setManifestOpen(false)}
      />
    </div>
  );
}
