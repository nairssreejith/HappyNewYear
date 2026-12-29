import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  useWishingTreeState,
  WISH_SPECS,
  wishingTreeController,
  type WishSpec,
} from '../../../controller/WishingTreeController';
import { sampleTrailPose } from '../../../utils/splinePath';
import {
  GlowingFlowerCluster,
  GlowingMushroomCluster,
  HangingLanternPost,
  VolumetricLightBeam,
} from '../ForestProps';

const _camDir = new THREE.Vector3();
const _worldTarget = new THREE.Vector3();
const _localTarget = new THREE.Vector3();

interface ZoneProps {
  beamOpacity: number;
}

/* ── Interactive Floating Magical Wish Light ───────────────────────────────── */

function InteractiveWishLight({
  spec,
  treeGroupRef,
  revealed,
  focused,
  ascending,
}: {
  spec: WishSpec;
  treeGroupRef: React.RefObject<THREE.Group | null>;
  revealed: boolean;
  focused: boolean;
  ascending: boolean;
}) {
  const { camera } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const coreMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const haloMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (!hovered) return;
    document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered]);

  useFrame((state, delta) => {
    const g = groupRef.current;
    const parent = treeGroupRef.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    // Resolve desired destination in tree-local space (zero GC)
    if (focused && parent) {
      camera.getWorldDirection(_camDir);
      _worldTarget.copy(camera.position).addScaledVector(_camDir, 3.3);
      _worldTarget.y += 0.12;
      _localTarget.copy(_worldTarget);
      parent.worldToLocal(_localTarget);
    } else if (ascending) {
      _localTarget.set(
        spec.branchOffset[0] + Math.sin(t * 0.9 + spec.phaseOffset) * 0.08,
        spec.branchOffset[1] + Math.cos(t * 1.1 + spec.phaseOffset) * 0.08,
        spec.branchOffset[2],
      );
    } else {
      _localTarget.set(
        spec.idleOffset[0] + Math.sin(t * 0.72 + spec.phaseOffset) * 0.18,
        spec.idleOffset[1] + Math.sin(t * 1.25 + spec.phaseOffset) * 0.22,
        spec.idleOffset[2] + Math.cos(t * 0.65 + spec.phaseOffset) * 0.14,
      );
    }

    const dampSpeed = focused ? 5.2 : ascending ? 1.9 : 3.2;
    g.position.x = THREE.MathUtils.damp(g.position.x, _localTarget.x, dampSpeed, dt);
    g.position.y = THREE.MathUtils.damp(g.position.y, _localTarget.y, dampSpeed, dt);
    g.position.z = THREE.MathUtils.damp(g.position.z, _localTarget.z, dampSpeed, dt);

    const pulse = 1 + Math.sin(t * (focused ? 4.4 : 2.1) + spec.phaseOffset) * 0.16;
    const targetScale = focused ? 1.75 : ascending ? 1.25 : hovered ? 1.32 : revealed ? 1.08 : 1.0;
    const nextScale = THREE.MathUtils.damp(g.scale.x, targetScale, 5.2, dt);
    g.scale.setScalar(nextScale);

    if (coreMatRef.current) {
      const baseIntensity = focused ? 4.2 : ascending ? 3.2 : hovered ? 3.0 : revealed ? 2.5 : 2.0;
      coreMatRef.current.emissiveIntensity = baseIntensity * pulse;
    }
    if (haloMatRef.current) {
      const baseOpacity = focused ? 0.56 : ascending ? 0.42 : hovered ? 0.36 : revealed ? 0.28 : 0.22;
      haloMatRef.current.opacity = Math.min(0.65, baseOpacity * pulse);
    }
    if (ringRef.current) {
      ringRef.current.rotation.z = t * 0.9 + spec.phaseOffset;
      ringRef.current.rotation.x = Math.PI * 0.35 + Math.sin(t * 0.8 + spec.phaseOffset) * 0.25;
    }
  });

  return (
    <group
      ref={groupRef}
      position={spec.idleOffset}
      onClick={(e) => {
        e.stopPropagation();
        wishingTreeController.revealWish(spec.id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* Radiant wish orb core */}
      <mesh>
        <sphereGeometry args={[0.17, 16, 16]} />
        <meshStandardMaterial
          ref={coreMatRef}
          color={spec.glowColor}
          emissive={spec.color}
          emissiveIntensity={2.1}
          roughness={0.14}
          metalness={0.05}
        />
      </mesh>
      {/* Delicate orbiting ring */}
      <mesh ref={ringRef}>
        <torusGeometry args={[0.27, 0.012, 8, 24]} />
        <meshBasicMaterial
          color={spec.glowColor}
          transparent
          opacity={focused ? 0.85 : 0.48}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {/* Soft blooming outer glow halo */}
      <mesh>
        <sphereGeometry args={[0.46, 12, 12]} />
        <meshBasicMaterial
          ref={haloMatRef}
          color={spec.color}
          transparent
          opacity={0.24}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  );
}

/**
 * Zone 04 / Chapter 5: The Wishing Tree (t ≈ 0.65 – 0.84)
 * Majestic glowing Wishing Tree centerpiece surrounded by five interactive
 * floating wish lights (GOLD, BLUE, PINK, PURPLE, WHITE). Clicking a light
 * flies it toward the camera with intensified glow and reveals its message.
 * Once all 5 wishes are revealed, they ascend into the branches and ignite
 * the entire tree in radiant twilight light.
 */
export function WishingTreeClearing({ beamOpacity }: ZoneProps) {
  const wishState = useWishingTreeState();
  const treeGroupRef = useRef<THREE.Group>(null);
  const canopyMatRefs = useRef<Array<THREE.MeshStandardMaterial | null>>([]);
  const orbMatRefs = useRef<Array<THREE.MeshStandardMaterial | null>>([]);
  const haloRingMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const treeLightRef = useRef<THREE.PointLight>(null);
  const bloomRef = useRef(0);

  const treePose = useMemo(() => sampleTrailPose(0.75, 4.9), []);
  const lanternLeft = useMemo(() => sampleTrailPose(0.69, -2.4), []);
  const lanternRight = useMemo(() => sampleTrailPose(0.79, 2.4), []);

  // Hanging glowing wish orbs draped beneath the hero canopy
  const wishOrbs = useMemo(
    () => [
      { pos: [-2.4, 3.3, 1.4] as [number, number, number], cord: 1.4, color: '#ffe3a8' },
      { pos: [-1.4, 2.9, 2.5] as [number, number, number], cord: 1.7, color: '#d5baff' },
      { pos: [1.8, 3.1, 2.1] as [number, number, number], cord: 1.5, color: '#ffd3a8' },
      { pos: [2.6, 3.4, -0.6] as [number, number, number], cord: 1.3, color: '#b4e4ff' },
      { pos: [0.4, 2.75, -2.6] as [number, number, number], cord: 1.9, color: '#ffe3a8' },
      { pos: [-2.1, 3.25, -1.8] as [number, number, number], cord: 1.4, color: '#ffcfb8' },
    ],
    [],
  );

  // Smoothly intensify the entire Wishing Tree's luminescence as wishes reveal & ascend
  const revealedFraction = wishState.revealedIds.length / WISH_SPECS.length;
  const ascending =
    wishState.phase === 'ascending' ||
    wishState.phase === 'dialogue' ||
    wishState.phase === 'complete';

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const targetBloom = ascending ? 1.0 : revealedFraction * 0.45;
    bloomRef.current = THREE.MathUtils.damp(bloomRef.current, targetBloom, 1.8, dt);

    const pulse = 1 + Math.sin(t * 1.8) * (0.08 + bloomRef.current * 0.14);

    const baseCanopy = [0.28, 0.25, 0.3, 0.32, 0.38];
    canopyMatRefs.current.forEach((mat, i) => {
      if (!mat) return;
      mat.emissiveIntensity = (baseCanopy[i] + bloomRef.current * 1.45) * pulse;
    });

    orbMatRefs.current.forEach((mat) => {
      if (!mat) return;
      mat.emissiveIntensity = (2.0 + bloomRef.current * 2.2) * pulse;
    });

    if (haloRingMatRef.current) {
      haloRingMatRef.current.opacity = 0.09 + bloomRef.current * 0.32;
    }

    if (treeLightRef.current) {
      treeLightRef.current.intensity = (6.5 + bloomRef.current * 16.0) * pulse;
    }
  });

  return (
    <group name="zone-wishing-tree">
      <group ref={treeGroupRef} position={treePose.position}>
        {/* Radiant clearing sanctuary light reacting as wishes illuminate the tree */}
        <pointLight
          ref={treeLightRef}
          position={[0, 5.2, 1.2]}
          color={ascending ? '#ffe7b3' : '#d7c9ff'}
          intensity={6.5}
          distance={22}
          decay={2}
        />

        {/* Soft glowing circular sanctuary ring on the ground */}
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.5, 4.4, 40]} />
          <meshBasicMaterial
            ref={haloRingMatRef}
            color="#e2ccff"
            transparent
            opacity={0.1}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>

        {/* Circular stone seating / sanctuary curb */}
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const angle = (i / 6) * Math.PI * 2 + 0.35;
          return (
            <mesh
              key={i}
              position={[Math.cos(angle) * 3.1, 0.24, Math.sin(angle) * 3.1]}
              rotation={[0, -angle, 0]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[0.52, 0.48, 1.35]} />
              <meshStandardMaterial color="#3b4356" roughness={0.9} />
            </mesh>
          );
        })}

        {/* Hero ancient Wishing Tree buttress roots & sculpted trunk */}
        <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.85, 1.55, 1.1, 9]} />
          <meshStandardMaterial color="#382924" roughness={0.95} />
        </mesh>
        <mesh position={[0, 2.35, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.62, 0.92, 3.2, 10]} />
          <meshStandardMaterial color="#3b2b25" roughness={0.94} />
        </mesh>
        <mesh position={[0.2, 4.2, -0.1]} rotation={[0.05, 0, -0.12]} castShadow>
          <cylinderGeometry args={[0.42, 0.62, 2.0, 9]} />
          <meshStandardMaterial color="#3b2b25" roughness={0.93} />
        </mesh>

        {/* Sweeping primary boughs */}
        {[
          { pos: [-1.4, 4.3, 0.9] as [number, number, number], rot: [0.38, 0.3, 0.88] as [number, number, number] },
          { pos: [1.5, 4.45, 0.8] as [number, number, number], rot: [0.32, -0.4, -0.92] as [number, number, number] },
          { pos: [-1.2, 4.6, -1.2] as [number, number, number], rot: [-0.4, 0.2, 0.82] as [number, number, number] },
          { pos: [1.4, 4.5, -1.0] as [number, number, number], rot: [-0.32, -0.25, -0.84] as [number, number, number] },
        ].map((b, idx) => (
          <mesh key={idx} position={b.pos} rotation={b.rot} castShadow>
            <cylinderGeometry args={[0.16, 0.32, 3.0, 7]} />
            <meshStandardMaterial color="#382924" roughness={0.93} />
          </mesh>
        ))}

        {/* Luminous enchanted canopy puffs that ignite brightly once all wishes ascend */}
        <mesh position={[-2.1, 5.2, 1.2]} castShadow>
          <icosahedronGeometry args={[1.95, 1]} />
          <meshStandardMaterial
            ref={(m) => {
              canopyMatRefs.current[0] = m;
            }}
            color="#365173"
            emissive={ascending ? '#e3b8ff' : '#4d4882'}
            emissiveIntensity={0.28}
            roughness={0.82}
          />
        </mesh>
        <mesh position={[2.2, 5.3, 1.0]} castShadow>
          <icosahedronGeometry args={[1.88, 1]} />
          <meshStandardMaterial
            ref={(m) => {
              canopyMatRefs.current[1] = m;
            }}
            color="#2f4f6b"
            emissive={ascending ? '#ffd79a' : '#3d5f80'}
            emissiveIntensity={0.25}
            roughness={0.84}
          />
        </mesh>
        <mesh position={[0, 5.8, -1.9]} castShadow>
          <icosahedronGeometry args={[2.3, 1]} />
          <meshStandardMaterial
            ref={(m) => {
              canopyMatRefs.current[2] = m;
            }}
            color="#2f4866"
            emissive={ascending ? '#a9d8ff' : '#504982'}
            emissiveIntensity={0.3}
            roughness={0.82}
          />
        </mesh>
        <mesh position={[0.1, 6.7, 0.3]} castShadow>
          <icosahedronGeometry args={[2.25, 1]} />
          <meshStandardMaterial
            ref={(m) => {
              canopyMatRefs.current[3] = m;
            }}
            color="#435d85"
            emissive={ascending ? '#ffc5e3' : '#6c66a8'}
            emissiveIntensity={0.32}
            roughness={0.78}
          />
        </mesh>
        <mesh position={[0.8, 7.6, -0.4]}>
          <icosahedronGeometry args={[1.35, 1]} />
          <meshStandardMaterial
            ref={(m) => {
              canopyMatRefs.current[4] = m;
            }}
            color="#58709c"
            emissive={ascending ? '#fff4d1' : '#9c93d6'}
            emissiveIntensity={0.38}
            roughness={0.75}
          />
        </mesh>

        {/* Hanging glowing wish orbs on delicate cords */}
        {wishOrbs.map((orb, idx) => (
          <group key={idx} position={orb.pos}>
            <mesh position={[0, orb.cord * 0.5, 0]}>
              <cylinderGeometry args={[0.012, 0.012, orb.cord, 5]} />
              <meshStandardMaterial color="#cfc2ab" roughness={0.8} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.15, 12, 12]} />
              <meshStandardMaterial
                ref={(m) => {
                  orbMatRefs.current[idx] = m;
                }}
                color="#fff6e0"
                emissive={orb.color}
                emissiveIntensity={2.0}
                roughness={0.2}
              />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.42, 12, 12]} />
              <meshBasicMaterial
                color={orb.color}
                transparent
                opacity={0.16}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </mesh>
          </group>
        ))}

        {/* The 5 Interactive Chapter 5 Wish Lights (GOLD, BLUE, PINK, PURPLE, WHITE) */}
        {WISH_SPECS.map((spec) => (
          <InteractiveWishLight
            key={spec.id}
            spec={spec}
            treeGroupRef={treeGroupRef}
            revealed={wishState.revealedIds.includes(spec.id)}
            focused={wishState.focusedWishId === spec.id}
            ascending={ascending}
          />
        ))}

        {/* Base bioluminescent flowers & mushrooms */}
        <GlowingFlowerCluster position={[-1.9, 0, 1.9]} color="#c9b4ff" scale={1.2} />
        <GlowingFlowerCluster position={[1.8, 0, 2.2]} color="#ffe2a3" scale={1.15} />
        <GlowingMushroomCluster position={[-2.4, 0, -0.6]} capColor="#b69eff" scale={1.05} />
      </group>

      {/* Framing lanterns & volumetric moonlight beam bathing the Wishing Tree */}
      <HangingLanternPost position={lanternLeft.position} rotationY={lanternLeft.rotationY + Math.PI * 0.5} glowColor="#d7c2ff" />
      <HangingLanternPost position={lanternRight.position} rotationY={lanternRight.rotationY - Math.PI * 0.5} glowColor="#f4b65f" />

      <VolumetricLightBeam
        position={[treePose.position[0] - 0.5, 8.8, treePose.position[2]]}
        rotation={[0.08, 0, -0.06]}
        color={ascending ? '#ffe9c2' : '#d7c9ff'}
        opacity={beamOpacity * (ascending ? 1.65 : 1.25)}
        topRadius={1.1}
        bottomRadius={4.8}
        height={17}
      />
    </group>
  );
}
