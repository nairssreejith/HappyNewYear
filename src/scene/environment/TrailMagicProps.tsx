import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/* ── 1. Floating Golden Lantern ────────────────────────────────────────────── */

interface FloatingGoldenLanternProps {
  position: [number, number, number];
  scale?: number;
  phaseOffset?: number;
  color?: string;
  intensityBoost?: number;
}

/**
 * Composite procedural floating golden lantern (base, bronze cap, lattice struts,
 * warm glowing core, hanging ring, and soft additive halo). Gently hovers & sways.
 */
export function FloatingGoldenLantern({
  position,
  scale = 1,
  phaseOffset = 0,
  color = '#ffd27d',
  intensityBoost = 0,
}: FloatingGoldenLanternProps) {
  const groupRef = useRef<THREE.Group>(null);
  const coreMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const haloMatRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (groupRef.current) {
      groupRef.current.position.y =
        position[1] + Math.sin(t * 1.15 + phaseOffset) * 0.14;
      groupRef.current.rotation.y = t * 0.25 + phaseOffset;
      groupRef.current.rotation.z = Math.sin(t * 0.8 + phaseOffset) * 0.05;
    }
    const pulse = 1 + Math.sin(t * 2.2 + phaseOffset) * 0.14;
    if (coreMatRef.current) {
      coreMatRef.current.emissiveIntensity = (1.7 + intensityBoost * 1.9) * pulse;
    }
    if (haloMatRef.current) {
      haloMatRef.current.opacity = Math.min(
        0.52,
        (0.2 + intensityBoost * 0.2) * pulse,
      );
    }
  });

  return (
    <group ref={groupRef} position={position} scale={scale}>
      {/* Bottom flared bronze saucer */}
      <mesh position={[0, -0.22, 0]} castShadow>
        <cylinderGeometry args={[0.17, 0.12, 0.06, 6]} />
        <meshStandardMaterial color="#3c2f24" roughness={0.38} metalness={0.82} />
      </mesh>
      {/* Glowing parchment / glass hexagonal core */}
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[0.145, 0.135, 0.36, 6]} />
        <meshStandardMaterial
          ref={coreMatRef}
          color="#fff1cf"
          emissive={color}
          emissiveIntensity={1.7}
          roughness={0.28}
          metalness={0.05}
        />
      </mesh>
      {/* 4 slim bronze corner struts */}
      {[0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15]}
          >
            <boxGeometry args={[0.02, 0.4, 0.02]} />
            <meshStandardMaterial color="#2f241b" roughness={0.35} metalness={0.85} />
          </mesh>
        );
      })}
      {/* Tiered pagoda cap */}
      <mesh position={[0, 0.23, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.21, 0.09, 6]} />
        <meshStandardMaterial color="#3a2c20" roughness={0.36} metalness={0.82} />
      </mesh>
      {/* Top brass ring */}
      <mesh position={[0, 0.32, 0]} rotation={[0, 0, 0]}>
        <torusGeometry args={[0.048, 0.011, 8, 16]} />
        <meshStandardMaterial color="#cfa05e" roughness={0.25} metalness={0.92} />
      </mesh>
      {/* Soft additive outer glow halo */}
      <mesh>
        <sphereGeometry args={[0.42, 12, 12]} />
        <meshBasicMaterial
          ref={haloMatRef}
          color={color}
          transparent
          opacity={0.2}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

/* ── 2. Magical Butterflies ────────────────────────────────────────────────── */

interface ButterflyOrbitProps {
  center: [number, number, number];
  radius?: number;
  heightRange?: number;
  speed?: number;
  phaseOffset?: number;
  color?: string;
  scale?: number;
}

/**
 * Single articulated magical butterfly with flapping left/right wings tracing
 * a graceful Lissajous flight path around `center`.
 */
export function MagicalButterfly({
  center,
  radius = 1.0,
  heightRange = 0.45,
  speed = 0.75,
  phaseOffset = 0,
  color = '#a6e4ff',
  scale = 1,
}: ButterflyOrbitProps) {
  const rootRef = useRef<THREE.Group>(null);
  const leftWingRef = useRef<THREE.Group>(null);
  const rightWingRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime * speed + phaseOffset;
    if (rootRef.current) {
      const x = center[0] + Math.cos(t) * radius;
      const z = center[2] + Math.sin(t * 1.3) * (radius * 0.75);
      const y = center[1] + Math.sin(t * 2.1) * heightRange;
      rootRef.current.position.set(x, y, z);

      // Face tangent direction roughly
      const dx = -Math.sin(t) * radius;
      const dz = Math.cos(t * 1.3) * (radius * 0.75) * 1.3;
      rootRef.current.rotation.y = Math.atan2(dx, dz);
      rootRef.current.rotation.x = -0.18 + Math.sin(t * 2.1) * 0.14;
    }

    const flap = Math.sin(state.clock.elapsedTime * 11.5 + phaseOffset * 3) * 0.95;
    if (leftWingRef.current) leftWingRef.current.rotation.z = flap;
    if (rightWingRef.current) rightWingRef.current.rotation.z = -flap;
  });

  return (
    <group ref={rootRef} position={center} scale={scale}>
      {/* Slim thorax/body */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <capsuleGeometry args={[0.016, 0.08, 4, 6]} />
        <meshStandardMaterial color="#f6efe0" emissive={color} emissiveIntensity={0.6} roughness={0.4} />
      </mesh>
      {/* Left wing pivot */}
      <group ref={leftWingRef} position={[0.01, 0, 0]}>
        <mesh position={[0.075, 0, 0.025]} rotation={[-Math.PI / 2, 0, -0.15]}>
          <circleGeometry args={[0.072, 6]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={0.85}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0.055, 0, -0.04]} rotation={[-Math.PI / 2, 0, 0.2]}>
          <circleGeometry args={[0.048, 6]} />
          <meshBasicMaterial
            color="#fff2d6"
            transparent
            opacity={0.78}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>
      {/* Right wing pivot */}
      <group ref={rightWingRef} position={[-0.01, 0, 0]}>
        <mesh position={[-0.075, 0, 0.025]} rotation={[-Math.PI / 2, 0, 0.15]}>
          <circleGeometry args={[0.072, 6]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={0.85}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[-0.055, 0, -0.04]} rotation={[-Math.PI / 2, 0, -0.2]}>
          <circleGeometry args={[0.048, 6]} />
          <meshBasicMaterial
            color="#fff2d6"
            transparent
            opacity={0.78}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}

/* ── 3. Floating Enchanted Book ────────────────────────────────────────────── */

interface FloatingBookProps {
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  phaseOffset?: number;
  coverColor?: string;
  glowColor?: string;
  intensityBoost?: number;
}

/**
 * Composite hovering hardcover book with spine, angled covers, twin cream pages,
 * and glowing golden spell dust rising between the open leaves.
 */
export function FloatingBook({
  position,
  rotationY = 0,
  scale = 1,
  phaseOffset = 0,
  coverColor = '#3c2538',
  glowColor = '#ffd889',
  intensityBoost = 0,
}: FloatingBookProps) {
  const groupRef = useRef<THREE.Group>(null);
  const leftCoverRef = useRef<THREE.Group>(null);
  const rightCoverRef = useRef<THREE.Group>(null);
  const pageMatRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (groupRef.current) {
      groupRef.current.position.y = position[1] + Math.sin(t * 1.25 + phaseOffset) * 0.1;
      groupRef.current.rotation.y = rotationY + Math.sin(t * 0.45 + phaseOffset) * 0.18;
      groupRef.current.rotation.x = 0.24 + Math.sin(t * 0.9 + phaseOffset) * 0.04;
    }
    const openAngle = 0.34 + Math.sin(t * 1.6 + phaseOffset) * 0.06 + intensityBoost * 0.14;
    if (leftCoverRef.current) leftCoverRef.current.rotation.z = openAngle;
    if (rightCoverRef.current) rightCoverRef.current.rotation.z = -openAngle;
    if (pageMatRef.current) {
      pageMatRef.current.emissiveIntensity = 0.38 + intensityBoost * 1.15;
    }
  });

  return (
    <group ref={groupRef} position={position} rotation={[0.24, rotationY, 0]} scale={scale}>
      {/* Central leather spine */}
      <mesh>
        <boxGeometry args={[0.065, 0.045, 0.56]} />
        <meshStandardMaterial color={coverColor} roughness={0.78} metalness={0.08} />
      </mesh>
      {/* Left cover + page block */}
      <group ref={leftCoverRef} position={[-0.03, 0, 0]}>
        <mesh position={[-0.22, -0.012, 0]} castShadow>
          <boxGeometry args={[0.42, 0.025, 0.58]} />
          <meshStandardMaterial color={coverColor} roughness={0.72} metalness={0.14} />
        </mesh>
        <mesh position={[-0.2, 0.018, 0]}>
          <boxGeometry args={[0.37, 0.035, 0.52]} />
          <meshStandardMaterial
            ref={pageMatRef}
            color="#f6ebd6"
            emissive={glowColor}
            emissiveIntensity={0.38}
            roughness={0.85}
          />
        </mesh>
      </group>
      {/* Right cover + page block */}
      <group ref={rightCoverRef} position={[0.03, 0, 0]}>
        <mesh position={[0.22, -0.012, 0]} castShadow>
          <boxGeometry args={[0.42, 0.025, 0.58]} />
          <meshStandardMaterial color={coverColor} roughness={0.72} metalness={0.14} />
        </mesh>
        <mesh position={[0.2, 0.018, 0]}>
          <boxGeometry args={[0.37, 0.035, 0.52]} />
          <meshStandardMaterial
            color="#f6ebd6"
            emissive={glowColor}
            emissiveIntensity={0.38 + intensityBoost * 1.1}
            roughness={0.85}
          />
        </mesh>
      </group>
      {/* Subtle golden reading aura between pages */}
      <mesh position={[0, 0.14, 0]}>
        <sphereGeometry args={[0.26, 10, 10]} />
        <meshBasicMaterial
          color={glowColor}
          transparent
          opacity={0.12 + intensityBoost * 0.24}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

/* ── 4. Small Keepsake Treasure Chest ──────────────────────────────────────── */

interface SmallTreasureChestProps {
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  opened?: boolean;
  intensityBoost?: number;
}

/**
 * Composite wooden treasure chest with curved hinged lid, brass straps,
 * front lock clasp, and warm amber light radiating out when `opened`.
 */
export function SmallTreasureChest({
  position,
  rotationY = 0,
  scale = 1,
  opened = false,
  intensityBoost = 0,
}: SmallTreasureChestProps) {
  const lidPivotRef = useRef<THREE.Group>(null);
  const glowMatRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const targetLidAngle = opened ? -Math.PI * 0.58 : -0.06;
    if (lidPivotRef.current) {
      lidPivotRef.current.rotation.x = THREE.MathUtils.damp(
        lidPivotRef.current.rotation.x,
        targetLidAngle,
        3.2,
        dt,
      );
    }
    const pulse = 1 + Math.sin(state.clock.elapsedTime * 2.8) * 0.15;
    if (glowMatRef.current) {
      const targetOpacity = opened ? 0.55 * pulse : 0.1 + intensityBoost * 0.25;
      glowMatRef.current.opacity = THREE.MathUtils.damp(
        glowMatRef.current.opacity,
        targetOpacity,
        3.6,
        dt,
      );
    }
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* Grounded bottom wood box */}
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.78, 0.4, 0.48]} />
        <meshStandardMaterial color="#4c2e1c" roughness={0.82} metalness={0.08} />
      </mesh>
      {/* Left & right vertical brass bands */}
      {[-0.27, 0.27].map((x) => (
        <mesh key={x} position={[x, 0.2, 0]}>
          <boxGeometry args={[0.055, 0.42, 0.5]} />
          <meshStandardMaterial color="#cfa05e" roughness={0.28} metalness={0.88} />
        </mesh>
      ))}
      {/* Front ornate clasp plate */}
      <mesh position={[0, 0.34, 0.255]}>
        <boxGeometry args={[0.11, 0.13, 0.03]} />
        <meshStandardMaterial color="#e0b46b" roughness={0.24} metalness={0.92} />
      </mesh>
      {/* Interior golden treasure glow bed */}
      <mesh position={[0, 0.405, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.68, 0.38]} />
        <meshBasicMaterial
          ref={glowMatRef}
          color="#ffd885"
          transparent
          opacity={0.14}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {/* Rear-hinged curved lid */}
      <group ref={lidPivotRef} position={[0, 0.4, -0.24]}>
        <mesh position={[0, 0.11, 0.24]} castShadow>
          <boxGeometry args={[0.8, 0.22, 0.5]} />
          <meshStandardMaterial color="#59351f" roughness={0.78} metalness={0.1} />
        </mesh>
        <mesh position={[0, 0.22, 0.24]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.24, 0.24, 0.78, 8, 1, false, 0, Math.PI]} />
          <meshStandardMaterial color="#59351f" roughness={0.78} metalness={0.1} />
        </mesh>
        {[-0.27, 0.27].map((x) => (
          <mesh key={x} position={[x, 0.12, 0.24]}>
            <boxGeometry args={[0.058, 0.25, 0.52]} />
            <meshStandardMaterial color="#cfa05e" roughness={0.28} metalness={0.88} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/* ── 5. Glowing Spirit Tree Accent ─────────────────────────────────────────── */

interface GlowingSpiritTreeProps {
  position: [number, number, number];
  scale?: number;
  rotationY?: number;
  blossomColor?: string;
  intensityBoost?: number;
}

/**
 * Miniature curving bioluminescent tree designed to frame a MemoryStation
 * with warm glowing canopy orbs and dark sculpted bark. Grounded at y=0.
 */
export function GlowingSpiritTree({
  position,
  scale = 1,
  rotationY = 0,
  blossomColor = '#c8b6f2',
  intensityBoost = 0,
}: GlowingSpiritTreeProps) {
  const orbRefs = useRef<Array<THREE.MeshStandardMaterial | null>>([]);
  const blossoms = useMemo<Array<[number, number, number, number]>>(
    () => [
      [-0.52, 2.28, 0.26, 0.14],
      [0.36, 2.48, -0.18, 0.13],
      [-0.08, 2.86, 0.1, 0.16],
      [-0.78, 1.98, -0.14, 0.11],
      [0.64, 2.15, 0.22, 0.12],
    ],
    [],
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    orbRefs.current.forEach((mat, idx) => {
      if (!mat) return;
      const wave = 1 + Math.sin(t * 1.9 + idx * 1.2) * 0.2;
      mat.emissiveIntensity = (1.3 + intensityBoost * 1.7) * wave;
    });
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* Flared roots */}
      <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.24, 0.44, 0.36, 7]} />
        <meshStandardMaterial color="#352723" roughness={0.94} />
      </mesh>
      {/* Curving trunk */}
      <mesh position={[-0.08, 0.95, 0]} rotation={[0.04, 0, 0.14]} castShadow>
        <cylinderGeometry args={[0.14, 0.24, 1.45, 7]} />
        <meshStandardMaterial color="#3a2b25" roughness={0.93} />
      </mesh>
      <mesh position={[-0.18, 1.82, 0.05]} rotation={[-0.08, 0, -0.1]} castShadow>
        <cylinderGeometry args={[0.09, 0.14, 0.85, 6]} />
        <meshStandardMaterial color="#3f2f28" roughness={0.92} />
      </mesh>
      {/* Layered soft dark canopy */}
      <mesh position={[-0.25, 2.25, 0]} castShadow>
        <icosahedronGeometry args={[0.76, 1]} />
        <meshStandardMaterial color="#233754" roughness={0.82} />
      </mesh>
      <mesh position={[0.38, 2.38, -0.1]} castShadow>
        <icosahedronGeometry args={[0.62, 1]} />
        <meshStandardMaterial color="#2d4166" roughness={0.8} />
      </mesh>
      <mesh position={[-0.06, 2.74, 0.08]} castShadow>
        <icosahedronGeometry args={[0.56, 1]} />
        <meshStandardMaterial color="#354b73" roughness={0.78} />
      </mesh>
      {/* Glowing spirit blossoms */}
      {blossoms.map(([x, y, z, r], idx) => (
        <mesh key={idx} position={[x, y, z]}>
          <sphereGeometry args={[r, 10, 10]} />
          <meshStandardMaterial
            ref={(m) => {
              orbRefs.current[idx] = m;
            }}
            color="#fff6ff"
            emissive={blossomColor}
            emissiveIntensity={1.3}
            roughness={0.28}
          />
        </mesh>
      ))}
    </group>
  );
}
