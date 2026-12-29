import type { ActorRuntimeState, CharacterId } from '../../types/experience';
import { AswathyCharacter } from './AswathyCharacter';
import { SreejithCharacter } from './SreejithCharacter';

interface CharacterPairProps {
  actors: Record<CharacterId, ActorRuntimeState>;
  ambientTintHex?: string;
  onFootstep?: () => void;
  onCharacterReady?: (id: CharacterId) => void;
}

/**
 * Coordinates both Sreejith and Aswathy side-by-side inside the 3D scene
 * as persistent 2.5D animated transparent sprites sharing ambient lighting mood
 * and natural staggered walking cadence.
 */
export function CharacterPair({
  actors,
  ambientTintHex,
  onFootstep,
  onCharacterReady,
}: CharacterPairProps) {
  return (
    <group name="character-pair">
      <SreejithCharacter
        key="sreejith-persistent"
        runtime={actors.sreejith}
        ambientTintHex={ambientTintHex}
        onFootstep={onFootstep}
        onReady={() => onCharacterReady?.('sreejith')}
      />
      <AswathyCharacter
        key="aswathy-persistent"
        runtime={actors.aswathy}
        ambientTintHex={ambientTintHex}
        onFootstep={onFootstep}
        onReady={() => onCharacterReady?.('aswathy')}
      />
    </group>
  );
}
