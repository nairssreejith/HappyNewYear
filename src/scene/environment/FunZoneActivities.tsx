import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  BALLOON_SPECS,
  funZoneController,
  STAR_SPECS,
  useFunZoneState,
} from '../../controller/FunZoneController';

const CONFETTI_COUNT = 24;
const CONFETTI_PALETTE = ['#ff7fa0', '#ffd166', '#64d2ff', '#b794f4', '#6de5b6', '#ff9f7f'];
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

/* ── Confetti & Sparkle Burst Pool ─────────────────────────────────────────── */

function ConfettiBurst({
  burstId,
  origin,
}: {
  burstId: number;
  origin: [number, number, number];
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const ageRef = useRef(10);
  const lastBurstRef = useRef(0);

  const particles = useMemo(
    () =>
      Array.from({ length: CONFETTI_COUNT }, (_, i) => {
        const angle = (i / CONFETTI_COUNT) * Math.PI * 2 + (i % 3) * 0.25;
        const speed = 1.6 + (i % 5) * 0.45;
        return {
          vx: Math.cos(angle) * speed,
          vy: 2.2 + (i % 4) * 0.65,
          vz: Math.sin(angle) * speed,
          rx: (i % 3) * 4.5 + 2,
          ry: (i % 4) * 3.8 + 1.5,
          color: CONFETTI_PALETTE[i % CONFETTI_PALETTE.length],
        };
      }),
    [],
  );

  useEffect(() => {
    if (!meshRef.current) return;
    particles.forEach((p, idx) => {
      _color.set(p.color);
      meshRef.current?.setColorAt(idx, _color);
    });
    if (meshRef.current.instanceColor) {
      meshRef.current.instanceColor.needsUpdate = true;
    }
  }, [particles]);

  useFrame((_, delta) => {
    if (burstId !== lastBurstRef.current) {
      lastBurstRef.current = burstId;
      ageRef.current = 0;
    }

    const mesh = meshRef.current;
    if (!mesh) return;

    if (ageRef.current > 2.2) {
      mesh.visible = false;
      return;
    }

    const dt = Math.min(delta, 0.05);
    ageRef.current += dt;
    const t = ageRef.current;
    const fade = Math.max(0, 1 - t / 2.0);
    mesh.visible = true;

    for (let i = 0; i < CONFETTI_COUNT; i += 1) {
      const p = particles[i];
      _dummy.position.set(
        origin[0] + p.vx * t,
        origin[1] + p.vy * t - 2.6 * t * t,
        origin[2] + p.vz * t,
      );
      _dummy.rotation.set(t * p.rx, t * p.ry, t * 2.2);
      const s = 0.85 * fade + 0.01;
      _dummy.scale.set(s, s * 0.65, s);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, CONFETTI_COUNT]}
      visible={false}
      frustumCulled={false}
    >
      <boxGeometry args={[0.11, 0.11, 0.025]} />
      <meshBasicMaterial />
    </instancedMesh>
  );
}

/* ── Activity A: Interactive Floating Balloon ──────────────────────────────── */

function InteractiveBalloon({
  id,
  offset,
  color,
  phase,
  popped,
}: {
  id: string;
  offset: [number, number, number];
  color: string;
  phase: number;
  popped: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const popProgressRef = useRef(popped ? 1 : 0);

  useEffect(() => {
    if (!hovered || popped) return;
    document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered, popped]);

  useFrame((state, delta) => {
    const g = groupRef.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (popped) {
      popProgressRef.current = Math.min(1, popProgressRef.current + dt * 5.2);
      const p = popProgressRef.current;
      const scale = p < 0.35 ? 1 + p * 1.45 : Math.max(0.001, (1 - p) * 2.2);
      g.scale.setScalar(scale);
      g.visible = p < 0.99;
      return;
    }

    popProgressRef.current = 0;
    g.visible = true;
    const targetScale = hovered ? 1.14 : 1.0;
    const nextScale = THREE.MathUtils.damp(g.scale.x, targetScale, 8, dt);
    g.scale.setScalar(nextScale);
    g.position.set(
      offset[0] + Math.sin(t * 0.7 + phase) * 0.14,
      offset[1] + Math.sin(t * 1.35 + phase) * 0.22,
      offset[2] + Math.cos(t * 0.65 + phase) * 0.12,
    );
    g.rotation.z = Math.sin(t * 0.95 + phase) * 0.08;
  });

  return (
    <group
      ref={groupRef}
      position={offset}
      onClick={(e) => {
        e.stopPropagation();
        if (!popped) funZoneController.popBalloon(id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* Glossy balloon body */}
      <mesh scale={[0.92, 1.12, 0.92]} castShadow>
        <sphereGeometry args={[0.34, 18, 16]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={hovered ? 0.55 : 0.22}
          roughness={0.18}
          metalness={0.08}
        />
      </mesh>
      {/* Subtle top sheen highlight */}
      <mesh position={[-0.11, 0.14, 0.24]} rotation={[-0.25, -0.35, 0.2]}>
        <circleGeometry args={[0.075, 10]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.42} />
      </mesh>
      {/* Tapered balloon knot */}
      <mesh position={[0, -0.4, 0]}>
        <coneGeometry args={[0.06, 0.1, 8]} />
        <meshStandardMaterial color={color} roughness={0.35} />
      </mesh>
      {/* Dangling ribbon string */}
      <mesh position={[0, -0.82, 0]}>
        <cylinderGeometry args={[0.008, 0.008, 0.78, 5]} />
        <meshBasicMaterial color="#f5efe4" transparent opacity={0.65} />
      </mesh>
    </group>
  );
}

/* ── Activity B: Animated Mystery Gift Box ─────────────────────────────────── */

function MysteryGiftBox({
  giftState,
}: {
  giftState: 'closed' | 'shaking' | 'opened';
}) {
  const boxRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const glowMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (!hovered) return;
    document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (boxRef.current) {
      if (giftState === 'shaking') {
        boxRef.current.rotation.z = Math.sin(t * 36) * 0.18;
        boxRef.current.rotation.x = Math.cos(t * 31) * 0.12;
        boxRef.current.position.y = Math.abs(Math.sin(t * 22)) * 0.14;
      } else if (giftState === 'closed') {
        boxRef.current.rotation.z = THREE.MathUtils.damp(
          boxRef.current.rotation.z,
          hovered ? Math.sin(t * 6) * 0.05 : 0,
          8,
          dt,
        );
        boxRef.current.rotation.x = THREE.MathUtils.damp(boxRef.current.rotation.x, 0, 8, dt);
        boxRef.current.position.y = THREE.MathUtils.damp(
          boxRef.current.position.y,
          hovered ? 0.06 : 0,
          8,
          dt,
        );
      } else {
        boxRef.current.rotation.z = THREE.MathUtils.damp(boxRef.current.rotation.z, 0, 6, dt);
        boxRef.current.rotation.x = THREE.MathUtils.damp(boxRef.current.rotation.x, 0, 6, dt);
        boxRef.current.position.y = THREE.MathUtils.damp(boxRef.current.position.y, 0, 6, dt);
      }
    }

    if (lidRef.current) {
      const targetAngle = giftState === 'opened' ? -Math.PI * 0.68 : 0;
      const targetLift = giftState === 'opened' ? 0.2 : 0;
      lidRef.current.rotation.x = THREE.MathUtils.damp(lidRef.current.rotation.x, targetAngle, 5.2, dt);
      lidRef.current.position.y = THREE.MathUtils.damp(
        lidRef.current.position.y,
        0.72 + targetLift,
        5.2,
        dt,
      );
    }

    if (glowMatRef.current) {
      const targetOpacity = giftState === 'opened' ? 0.62 : giftState === 'shaking' ? 0.36 : 0.12;
      glowMatRef.current.opacity = THREE.MathUtils.damp(
        glowMatRef.current.opacity,
        targetOpacity,
        5,
        dt,
      );
    }
  });

  return (
    <group
      position={[0.25, 0, 1.75]}
      onClick={(e) => {
        e.stopPropagation();
        funZoneController.openMysteryGift();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      <group ref={boxRef}>
        {/* Grounded gift box body */}
        <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.88, 0.72, 0.88]} />
          <meshStandardMaterial color="#e84a76" roughness={0.38} metalness={0.08} />
        </mesh>
        {/* Gold ribbon bands */}
        <mesh position={[0, 0.36, 0]}>
          <boxGeometry args={[0.9, 0.73, 0.16]} />
          <meshStandardMaterial color="#ffd166" roughness={0.24} metalness={0.86} />
        </mesh>
        <mesh position={[0, 0.36, 0]}>
          <boxGeometry args={[0.16, 0.73, 0.9]} />
          <meshStandardMaterial color="#ffd166" roughness={0.24} metalness={0.86} />
        </mesh>

        {/* Golden interior surprise glow */}
        <mesh position={[0, 0.72, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.78, 0.78]} />
          <meshBasicMaterial
            ref={glowMatRef}
            color="#ffe58f"
            transparent
            opacity={0.14}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>

        {/* Rear-hinged lid & golden bow */}
        <group ref={lidRef} position={[0, 0.72, -0.44]}>
          <mesh position={[0, 0.09, 0.44]} castShadow>
            <boxGeometry args={[0.96, 0.18, 0.96]} />
            <meshStandardMaterial color="#f05a84" roughness={0.36} metalness={0.1} />
          </mesh>
          <mesh position={[0, 0.09, 0.44]}>
            <boxGeometry args={[0.98, 0.19, 0.17]} />
            <meshStandardMaterial color="#ffd166" roughness={0.24} metalness={0.88} />
          </mesh>
          <mesh position={[0, 0.09, 0.44]}>
            <boxGeometry args={[0.17, 0.19, 0.98]} />
            <meshStandardMaterial color="#ffd166" roughness={0.24} metalness={0.88} />
          </mesh>
          {/* Dual sculpted ribbon bow loops */}
          <mesh position={[-0.14, 0.25, 0.44]} rotation={[0, 0.3, 0.45]}>
            <torusGeometry args={[0.12, 0.036, 8, 16]} />
            <meshStandardMaterial color="#ffd87a" roughness={0.22} metalness={0.9} />
          </mesh>
          <mesh position={[0.14, 0.25, 0.44]} rotation={[0, -0.3, -0.45]}>
            <torusGeometry args={[0.12, 0.036, 8, 16]} />
            <meshStandardMaterial color="#ffd87a" roughness={0.22} metalness={0.9} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/* ── Activity C: Collectible Floating Magical Star ─────────────────────────── */

function CollectibleStar({
  id,
  offset,
  color,
  phase,
  collected,
}: {
  id: string;
  offset: [number, number, number];
  color: string;
  phase: number;
  collected: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const vanishRef = useRef(collected ? 1 : 0);

  useEffect(() => {
    if (!hovered || collected) return;
    document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered, collected]);

  useFrame((state, delta) => {
    const g = groupRef.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (collected) {
      vanishRef.current = Math.min(1, vanishRef.current + dt * 3.8);
      const p = vanishRef.current;
      const scale = Math.max(0.001, (1 + Math.sin(p * Math.PI) * 0.85) * (1 - p));
      g.scale.setScalar(scale);
      g.rotation.y += dt * 10;
      g.visible = p < 0.99;
      return;
    }

    vanishRef.current = 0;
    g.visible = true;
    const targetScale = hovered ? 1.24 : 1.0 + Math.sin(t * 2.8 + phase) * 0.08;
    const nextScale = THREE.MathUtils.damp(g.scale.x, targetScale, 8, dt);
    g.scale.setScalar(nextScale);
    g.position.set(
      offset[0] + Math.sin(t * 0.85 + phase) * 0.12,
      offset[1] + Math.sin(t * 1.6 + phase) * 0.16,
      offset[2],
    );
    g.rotation.y = t * 1.1 + phase;
    g.rotation.z = Math.sin(t * 1.4 + phase) * 0.16;
  });

  return (
    <group
      ref={groupRef}
      position={offset}
      onClick={(e) => {
        e.stopPropagation();
        if (!collected) funZoneController.catchStar(id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* Faceted radiant star core built from crossed octahedrons */}
      <mesh>
        <octahedronGeometry args={[0.2, 0]} />
        <meshStandardMaterial
          color="#fffbe6"
          emissive={color}
          emissiveIntensity={hovered ? 2.8 : 1.9}
          roughness={0.16}
          metalness={0.5}
        />
      </mesh>
      <mesh rotation={[0, Math.PI / 4, Math.PI / 4]} scale={[0.78, 0.78, 0.78]}>
        <octahedronGeometry args={[0.22, 0]} />
        <meshStandardMaterial
          color="#fff4c4"
          emissive={color}
          emissiveIntensity={1.6}
          roughness={0.2}
          metalness={0.45}
        />
      </mesh>
      {/* Soft additive halo */}
      <mesh>
        <sphereGeometry args={[0.38, 10, 10]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={hovered ? 0.38 : 0.22}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

/* ── Master Chapter 4 Interactive Group ────────────────────────────────────── */

export function FunZoneActivities() {
  const state = useFunZoneState();

  return (
    <group name="chapter-4-fun-zone-activities">
      {/* Activity A: Floating colorful balloons */}
      {BALLOON_SPECS.map((spec) => (
        <InteractiveBalloon
          key={spec.id}
          id={spec.id}
          offset={spec.offset}
          color={spec.color}
          phase={spec.phase}
          popped={state.poppedBalloonIds.includes(spec.id)}
        />
      ))}

      {/* Activity B: Animated Mystery Gift Box */}
      <MysteryGiftBox giftState={state.giftState} />

      {/* Activity C: Floating Collectible Magical Stars */}
      {STAR_SPECS.map((spec) => (
        <CollectibleStar
          key={spec.id}
          id={spec.id}
          offset={spec.offset}
          color={spec.color}
          phase={spec.phase}
          collected={state.collectedStarIds.includes(spec.id)}
        />
      ))}

      {/* Shared confetti & sparkle burst emitter */}
      <ConfettiBurst burstId={state.confettiBurstId} origin={state.confettiOrigin} />
    </group>
  );
}
