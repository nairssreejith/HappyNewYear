interface StylizedTreeProps {
  position: [number, number, number];
  scale?: number;
  rotationY?: number;
  foliageColor?: string;
  foliageHighlight?: string;
  trunkColor?: string;
  glowBlossoms?: boolean;
  glowColor?: string;
}

const BLOSSOM_OFFSETS: Array<[number, number, number, number]> = [
  [-0.95, 3.45, 0.85, 0.14],
  [1.1, 3.7, 0.55, 0.12],
  [0.25, 4.95, 0.92, 0.15],
  [-0.45, 4.35, -0.95, 0.13],
  [0.72, 5.15, -0.22, 0.11],
];

/**
 * Reusable stylized animated-film tree built from multiple sculpted parts
 * (flared roots, gently curved trunk, angled branch nubs, and layered organic
 * canopy puffs) rather than a single cone primitive. Bottom-center anchored at y=0.
 */
export function StylizedTree({
  position,
  scale = 1,
  rotationY = 0,
  foliageColor = '#213f47',
  foliageHighlight = '#2f585c',
  trunkColor = '#3a2c24',
  glowBlossoms = false,
  glowColor = '#a6e4ff',
}: StylizedTreeProps) {
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* Flared root base */}
      <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.38, 0.68, 0.56, 7]} />
        <meshStandardMaterial color={trunkColor} roughness={0.95} metalness={0.0} />
      </mesh>
      {/* Lower tapered trunk */}
      <mesh position={[0.04, 1.55, 0]} rotation={[0.03, 0, -0.05]} castShadow receiveShadow>
        <cylinderGeometry args={[0.25, 0.39, 2.2, 8]} />
        <meshStandardMaterial color={trunkColor} roughness={0.94} metalness={0.0} />
      </mesh>
      {/* Upper curved trunk */}
      <mesh position={[0.14, 3.05, -0.06]} rotation={[-0.06, 0, -0.08]} castShadow>
        <cylinderGeometry args={[0.14, 0.25, 1.4, 7]} />
        <meshStandardMaterial color={trunkColor} roughness={0.93} metalness={0.0} />
      </mesh>
      {/* Side branch stub */}
      <mesh position={[-0.36, 2.65, 0.14]} rotation={[0.2, 0.4, 0.72]} castShadow>
        <cylinderGeometry args={[0.08, 0.14, 1.0, 6]} />
        <meshStandardMaterial color={trunkColor} roughness={0.94} />
      </mesh>

      {/* Layered animated-film puff canopies */}
      <mesh position={[-0.45, 3.65, 0.22]} castShadow receiveShadow>
        <icosahedronGeometry args={[1.32, 1]} />
        <meshStandardMaterial color={foliageColor} roughness={0.84} metalness={0.02} />
      </mesh>
      <mesh position={[0.78, 3.85, -0.2]} castShadow receiveShadow>
        <icosahedronGeometry args={[1.22, 1]} />
        <meshStandardMaterial color={foliageColor} roughness={0.86} metalness={0.02} />
      </mesh>
      <mesh position={[0.1, 4.35, -0.45]} castShadow receiveShadow>
        <icosahedronGeometry args={[1.45, 1]} />
        <meshStandardMaterial color={foliageColor} roughness={0.85} metalness={0.02} />
      </mesh>
      <mesh position={[0.12, 4.88, 0.12]} castShadow>
        <icosahedronGeometry args={[1.28, 1]} />
        <meshStandardMaterial color={foliageHighlight} roughness={0.8} metalness={0.02} />
      </mesh>
      <mesh position={[0.42, 5.45, -0.1]} castShadow>
        <icosahedronGeometry args={[0.82, 1]} />
        <meshStandardMaterial color={foliageHighlight} roughness={0.78} metalness={0.02} />
      </mesh>

      {/* Optional bioluminescent canopy blossoms */}
      {glowBlossoms &&
        BLOSSOM_OFFSETS.map(([bx, by, bz, br], idx) => (
          <mesh key={idx} position={[bx, by, bz]}>
            <sphereGeometry args={[br, 8, 8]} />
            <meshStandardMaterial
              color="#fff6ec"
              emissive={glowColor}
              emissiveIntensity={1.45}
              roughness={0.28}
            />
          </mesh>
        ))}
    </group>
  );
}
