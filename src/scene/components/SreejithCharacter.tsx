import type { ActorRuntimeState } from '../../types/experience';
import { CharacterSprite25D } from './CharacterSprite25D';

interface SreejithCharacterProps {
  runtime: ActorRuntimeState;
  ambientTintHex?: string;
  onFootstep?: () => void;
  onReady?: () => void;
}

/**
 * Reusable 2.5D animated character component for Sreejith.
 * Uses the exact approved transparent cartoon image (`private-assets/characters/sreejith.png`)
 * served only to authenticated sessions without regenerating, cropping, stretching, or altering his likeness or clothing.
 */
export function SreejithCharacter({
  runtime,
  ambientTintHex,
  onFootstep,
  onReady,
}: SreejithCharacterProps) {
  return (
    <CharacterSprite25D
      id="sreejith"
      displayName="Sreejith"
      imageSrc="/api/media/characters/sreejith.png"
      runtime={runtime}
      targetHeightMeters={1.74}
      centerOffsetFractionX={0.047}
      ambientTintHex={ambientTintHex}
      phaseOffset={0}
      onFootstep={onFootstep}
      onReady={onReady}
    />
  );
}
