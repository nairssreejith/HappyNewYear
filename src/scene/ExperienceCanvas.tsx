import { Component, useCallback, type ReactNode } from 'react';
import { Canvas, type RootState } from '@react-three/fiber';
import * as THREE from 'three';
import { experienceController } from '../controller/ExperienceController';
import { useExperienceState, useMemoryRegistryState } from '../controller/useExperience';
import { EXPERIENCE_CONFIG } from '../data/experienceConfig';
import { CameraRig } from './components/CameraRig';
import { CharacterPair } from './components/CharacterPair';
import { LightingRig } from './components/LightingRig';
import { MemoryStation } from './components/MemoryStation';
import { EnchantedForest } from './environment/EnchantedForest';
import { LIGHTING_PRESETS } from './environment/lightingPresets';

interface CanvasErrorBoundaryState {
  hasError: boolean;
}

class CanvasErrorBoundary extends Component<{ children: ReactNode }, CanvasErrorBoundaryState> {
  state: CanvasErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): CanvasErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(): void {
    experienceController.reportContextLost(true);
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

/**
 * Persistent full-screen React Three Fiber Canvas.
 * Never unmounts when HUD overlays, drawers, or active chapters update.
 */
export function ExperienceCanvas() {
  const state = useExperienceState();
  const memoryState = useMemoryRegistryState();
  const revealActive = memoryState.revealPhase !== 'idle';
  const { capabilities, actors, activeChapterIndex, lightingPreset } = state;
  const activeChapter = EXPERIENCE_CONFIG.chapters[activeChapterIndex];
  const resolvedPresetKey =
    lightingPreset === 'auto'
      ? (activeChapter?.lightingMood ?? 'twilight')
      : lightingPreset;
  const activeLightingConfig = LIGHTING_PRESETS[resolvedPresetKey];

  const dpr: number | [number, number] = capabilities.isSoftwareGl
    ? 1
    : capabilities.tier === 'high'
      ? [1, 2]
      : [1, 1.5];

  const handleCreated = useCallback((root: RootState) => {
    const domElement = root.gl.domElement;

    const onLost = (event: Event) => {
      event.preventDefault();
      experienceController.reportContextLost(true);
    };
    const onRestored = () => {
      experienceController.reportContextLost(false);
    };

    domElement.addEventListener('webglcontextlost', onLost, false);
    domElement.addEventListener('webglcontextrestored', onRestored, false);
  }, []);

  return (
    <CanvasErrorBoundary>
      <div className="absolute inset-0 h-full w-full" aria-label="3D twilight lantern trail">
        <Canvas
          shadows={!capabilities.isSoftwareGl && capabilities.tier !== 'limited'}
          dpr={dpr}
          camera={{
            position: EXPERIENCE_CONFIG.cameras.establishing.position,
            fov: EXPERIENCE_CONFIG.cameras.establishing.fov ?? 42,
            near: 0.1,
            far: 160,
          }}
          gl={{
            antialias: !capabilities.isSoftwareGl,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
            outputColorSpace: THREE.SRGBColorSpace,
          }}
          onCreated={handleCreated}
        >
          <LightingRig
            tier={capabilities.tier}
            isSoftwareGl={capabilities.isSoftwareGl}
            preset={activeLightingConfig}
            revealActive={revealActive}
          />

          <EnchantedForest preset={activeLightingConfig} revealActive={revealActive} />

          {/* Data-driven animated 3D MemoryStations */}
          {EXPERIENCE_CONFIG.chapters.map((chapter) => (
            <MemoryStation
              key={chapter.id}
              chapter={chapter}
              isActive={chapter.index === activeChapterIndex}
              onSelect={(idx) => experienceController.goToChapter(idx, true)}
            />
          ))}

          {/* Persistent 2.5D transparent cartoon character sprites */}
          <CharacterPair
            actors={actors}
            ambientTintHex={activeLightingConfig.keyColor}
            onFootstep={() => experienceController.playFootstep()}
            onCharacterReady={(id) => experienceController.updateAssetStatus(`char-${id}`, 'loaded')}
          />

          <CameraRig />
        </Canvas>
      </div>
    </CanvasErrorBoundary>
  );
}
