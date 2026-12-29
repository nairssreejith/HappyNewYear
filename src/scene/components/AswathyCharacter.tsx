import type { ActorRuntimeState } from '../../types/experience';
import { CharacterSprite25D } from './CharacterSprite25D';

interface AswathyCharacterProps {
  runtime: ActorRuntimeState;
  ambientTintHex?: string;
  onFootstep?: () => void;
  onReady?: () => void;
}

/**
 * Reusable 2.5D animated character component for Aswathy.
 * Uses the exact approved transparent cartoon image (`private-assets/characters/aswathy.png`)
 * served only to authenticated sessions without regenerating, cropping, stretching, or altering her likeness or clothing.
 */
export function AswathyCharacter({
  runtime,
  ambientTintHex,
  onFootstep,
  onReady,
}: AswathyCharacterProps) {
  return (
    <CharacterSprite25D
      id="aswathy"
      displayName="Aswathy"
      imageSrc="/api/media/characters/aswathy.png"
      runtime={runtime}
      targetHeightMeters={1.63}
      centerOffsetFractionX={0.021}
      ambientTintHex={ambientTintHex}
      phaseOffset={0.5}
      onFootstep={onFootstep}
      onReady={onReady}
    />
  );
}
