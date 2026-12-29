import { useSyncExternalStore } from 'react';
import type { ExperienceState } from '../types/experience';
import type { MemoryRegistrySnapshot } from '../types/memory';
import {
  characterAnimationController,
  type CharacterAnimationControllerSnapshot,
} from './CharacterAnimationController';
import { experienceController } from './ExperienceController';
import { memoryRegistry } from './MemoryRegistry';

/**
 * Subscribes a React component to the centralized ExperienceController state.
 * Uses `useSyncExternalStore` for tear-free React 19 concurrent rendering.
 */
export function useExperienceState(): ExperienceState {
  return useSyncExternalStore(
    experienceController.subscribe,
    experienceController.getState,
    experienceController.getState,
  );
}

export function useCharacterAnimationState(): CharacterAnimationControllerSnapshot {
  return useSyncExternalStore(
    characterAnimationController.subscribe,
    characterAnimationController.getSnapshot,
    characterAnimationController.getSnapshot,
  );
}

export function useMemoryRegistryState(): MemoryRegistrySnapshot {
  return useSyncExternalStore(
    memoryRegistry.subscribe,
    memoryRegistry.getSnapshot,
    memoryRegistry.getSnapshot,
  );
}

export function useExperienceController() {
  return experienceController;
}

export function useCharacterAnimationController() {
  return characterAnimationController;
}

export function useMemoryRegistry() {
  return memoryRegistry;
}
