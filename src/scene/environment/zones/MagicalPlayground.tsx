import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { sampleTrailPose } from '../../../utils/splinePath';
import {
  GlowingFlowerCluster,
  GlowingMushroomCluster,
  HangingLanternPost,
} from '../ForestProps';
import { FunZoneActivities } from '../FunZoneActivities';
import { StylizedTree } from '../StylizedTree';

const FESTIVE_COLORS = ['#ff85a2', '#ffd166', '#64d2ff', '#c29dff', '#7ef2c4', '#ffab80'];

/**
 * Zone 03 / Chapter 4: The Magical Fun Zone (t ≈ 0.44 – 0.62)
 * A vibrant, colorful forest clearing contrasting joyfully with the darker
 * enchanted woods — housing the animated swing, pastel festoon lights,
 * glowing candy mushrooms, blossom trees, and all three interactive activities.
 */
export function MagicalPlayground() {
  const swingRef = useRef<THREE.Group>(null);

  const centerPose = useMemo(() => sampleTrailPose(0.51, -4.4), []);
  const rightLantern = useMemo(() => sampleTrailPose(0.49, 2.35), []);
  const leftLantern = useMemo(() => sampleTrailPose(0.57, -2.35), []);

  // Build colorful overhead fairy-light catenary bulbs
  const fairyBulbs = useMemo(() => {
    const bulbs: Array<{ pos: [number, number, number]; color: string }> = [];
    const count = 11;
    for (let i = 0; i < count; i += 1) {
      const u = i / (count - 1);
      const x = THREE.MathUtils.lerp(-3.2, 3.2, u);
      const sag = Math.sin(u * Math.PI) * 0.62;
      bulbs.push({
        pos: [x, 4.05 - sag, 0],
        color: FESTIVE_COLORS[i % FESTIVE_COLORS.length],
      });
    }
    return bulbs;
  }, []);

  useFrame((state) => {
    if (!swingRef.current) return;
    swingRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 1.15) * 0.12;
  });

  return (
    <group name="zone-magical-playground">
      {/* Colorful clearing focal area contrasting with the darker enchanted forest */}
      <group position={centerPose.position} rotation={[0, centerPose.rotationY + 0.55, 0]}>
        {/* Multi-layered pastel clearing light ring */}
        <mesh position={[0, 0.032, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[4.4, 32]} />
          <meshBasicMaterial color="#ff9fc0" transparent opacity={0.11} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[3.15, 3.55, 36]} />
          <meshBasicMaterial
            color="#ffd166"
            transparent
            opacity={0.18}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>

        {/* Enchanted wooden A-frame swing */}
        <group position={[-0.35, 0, -0.45]}>
          {/* Left A-frame legs */}
          <mesh position={[-1.4, 1.55, -0.45]} rotation={[0.16, 0, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.09, 3.2, 7]} />
            <meshStandardMaterial color="#593c2e" roughness={0.88} />
          </mesh>
          <mesh position={[-1.4, 1.55, 0.45]} rotation={[-0.16, 0, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.09, 3.2, 7]} />
            <meshStandardMaterial color="#593c2e" roughness={0.88} />
          </mesh>
          {/* Right A-frame legs */}
          <mesh position={[1.4, 1.55, -0.45]} rotation={[0.16, 0, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.09, 3.2, 7]} />
            <meshStandardMaterial color="#593c2e" roughness={0.88} />
          </mesh>
          <mesh position={[1.4, 1.55, 0.45]} rotation={[-0.16, 0, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.09, 3.2, 7]} />
            <meshStandardMaterial color="#593c2e" roughness={0.88} />
          </mesh>
          {/* Top crossbar with colorful bunting accents */}
          <mesh position={[0, 3.05, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.085, 0.085, 3.2, 8]} />
            <meshStandardMaterial color="#4a3326" roughness={0.84} />
          </mesh>
          {[-0.95, -0.48, 0, 0.48, 0.95].map((bx, i) => (
            <mesh key={i} position={[bx, 2.9, 0.1]} rotation={[0, 0, Math.PI]}>
              <coneGeometry args={[0.11, 0.22, 3]} />
              <meshStandardMaterial
                color={FESTIVE_COLORS[i % FESTIVE_COLORS.length]}
                emissive={FESTIVE_COLORS[i % FESTIVE_COLORS.length]}
                emissiveIntensity={0.35}
                roughness={0.55}
              />
            </mesh>
          ))}

          {/* Hanging animated swing seat */}
          <group ref={swingRef} position={[0, 3.05, 0]}>
            <mesh position={[-0.45, -1.12, 0]}>
              <cylinderGeometry args={[0.014, 0.014, 2.24, 6]} />
              <meshStandardMaterial color="#c9b082" roughness={0.82} />
            </mesh>
            <mesh position={[0.45, -1.12, 0]}>
              <cylinderGeometry args={[0.014, 0.014, 2.24, 6]} />
              <meshStandardMaterial color="#c9b082" roughness={0.82} />
            </mesh>
            <mesh position={[0, -2.24, 0]} castShadow>
              <boxGeometry args={[1.05, 0.08, 0.44]} />
              <meshStandardMaterial color="#734d39" roughness={0.78} />
            </mesh>
          </group>
        </group>

        {/* Overhead rainbow fairy-light festoon string */}
        <group position={[0, -0.25, 2.05]}>
          {[-3.2, 3.2].map((px, i) => (
            <mesh key={i} position={[px, 1.95, 0]} castShadow>
              <cylinderGeometry args={[0.05, 0.07, 4.0, 6]} />
              <meshStandardMaterial color="#3c2c24" roughness={0.88} />
            </mesh>
          ))}
          {fairyBulbs.map((b, i) => (
            <mesh key={i} position={b.pos}>
              <sphereGeometry args={[0.095, 8, 8]} />
              <meshBasicMaterial color={b.color} />
            </mesh>
          ))}
        </group>

        {/* Playful pastel stepping logs */}
        {[
          { x: 2.0, z: 1.55, h: 0.34, r: 0.3 },
          { x: 2.65, z: 1.0, h: 0.46, r: 0.27 },
          { x: 2.25, z: 0.2, h: 0.28, r: 0.32 },
        ].map((log, idx) => (
          <mesh key={idx} position={[log.x, log.h * 0.5, log.z]} castShadow receiveShadow>
            <cylinderGeometry args={[log.r, log.r * 1.06, log.h, 8]} />
            <meshStandardMaterial color="#5d4233" roughness={0.9} />
          </mesh>
        ))}

        {/* Colorful glowing mushroom rings & flower clusters */}
        <GlowingMushroomCluster position={[-2.35, 0, 1.4]} capColor="#ff8fb1" scale={1.2} />
        <GlowingMushroomCluster position={[1.75, 0, -1.75]} capColor="#b89cff" scale={1.08} />
        <GlowingMushroomCluster position={[-2.6, 0, -1.2]} capColor="#70e5c8" scale={0.95} />
        <GlowingFlowerCluster position={[-1.95, 0, -1.5]} color="#ffd86e" scale={1.15} />
        <GlowingFlowerCluster position={[2.45, 0, 2.0]} color="#ff99c2" scale={1.05} />
        <GlowingFlowerCluster position={[1.15, 0, 2.65]} color="#7cdfff" scale={1.0} />

        {/* Interactive Chapter 4 Activities: Balloons, Mystery Gift & Stars */}
        <FunZoneActivities />
      </group>

      {/* Framing vibrant playground lanterns & colorful glowing trees */}
      <HangingLanternPost position={rightLantern.position} rotationY={rightLantern.rotationY - Math.PI * 0.5} glowColor="#ff9fb6" />
      <HangingLanternPost position={leftLantern.position} rotationY={leftLantern.rotationY + Math.PI * 0.5} glowColor="#ffd166" />

      <StylizedTree
        position={[centerPose.position[0] - 4.4, 0, centerPose.position[2] - 1.2]}
        scale={1.38}
        rotationY={0.7}
        foliageColor="#3a2f56"
        foliageHighlight="#5c4678"
        glowBlossoms
        glowColor="#ff8fb1"
      />
      <StylizedTree
        position={[sampleTrailPose(0.54, 6.2).position[0], 0, sampleTrailPose(0.54, 6.2).position[2]]}
        scale={1.2}
        rotationY={1.9}
        foliageColor="#244a52"
        foliageHighlight="#3d7375"
        glowBlossoms
        glowColor="#ffd166"
      />

      {/* Vibrant warm clearing accent light contrasting with darker woods */}
      <pointLight
        position={[centerPose.position[0], 3.4, centerPose.position[2]]}
        color="#ffcad4"
        intensity={11}
        distance={18}
        decay={2}
      />
    </group>
  );
}
