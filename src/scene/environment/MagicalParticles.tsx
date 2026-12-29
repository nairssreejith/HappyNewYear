import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { sampleTrailPose } from '../../utils/splinePath';

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * Animated floating fireflies weaving along the enchanted forest corridor
 * plus soft drifting magical pollen motes. Pre-allocates Float32Arrays for
 * zero per-frame garbage collection.
 */
export function MagicalParticles({
  fireflyCount = 86,
  moteCount = 130,
  revealActive = false,
}: {
  fireflyCount?: number;
  moteCount?: number;
  revealActive?: boolean;
}) {
  const fireflyMatRef = useRef<THREE.PointsMaterial>(null);
  const moteMatRef = useRef<THREE.PointsMaterial>(null);
  const energyRef = useRef(0);

  const fireflyData = useMemo(() => {
    const rand = createSeededRandom(202744);
    const basePositions = new Float32Array(fireflyCount * 3);
    const positions = new Float32Array(fireflyCount * 3);
    const phases = new Float32Array(fireflyCount);

    for (let i = 0; i < fireflyCount; i += 1) {
      const t = rand();
      const lateral = (rand() - 0.5) * 14;
      const pose = sampleTrailPose(t, lateral);
      const y = 0.65 + rand() * 3.8;
      basePositions[i * 3] = pose.position[0];
      basePositions[i * 3 + 1] = y;
      basePositions[i * 3 + 2] = pose.position[2];
      positions[i * 3] = pose.position[0];
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = pose.position[2];
      phases[i] = rand() * Math.PI * 2;
    }

    return { basePositions, positions, phases };
  }, [fireflyCount]);

  const moteData = useMemo(() => {
    const rand = createSeededRandom(202788);
    const positions = new Float32Array(moteCount * 3);
    const speeds = new Float32Array(moteCount);

    for (let i = 0; i < moteCount; i += 1) {
      const t = rand();
      const lateral = (rand() - 0.5) * 20;
      const pose = sampleTrailPose(t, lateral);
      positions[i * 3] = pose.position[0];
      positions[i * 3 + 1] = 0.2 + rand() * 8.5;
      positions[i * 3 + 2] = pose.position[2];
      speeds[i] = 0.14 + rand() * 0.22;
    }

    return { positions, speeds };
  }, [moteCount]);

  const { fireflyGeo, moteGeo } = useMemo(() => {
    const fGeo = new THREE.BufferGeometry();
    fGeo.setAttribute('position', new THREE.BufferAttribute(fireflyData.positions, 3));

    const mGeo = new THREE.BufferGeometry();
    mGeo.setAttribute('position', new THREE.BufferAttribute(moteData.positions, 3));
    return { fireflyGeo: fGeo, moteGeo: mGeo };
  }, [fireflyData, moteData]);

  useEffect(() => {
    return () => {
      fireflyGeo.dispose();
      moteGeo.dispose();
    };
  }, [fireflyGeo, moteGeo]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    const fAttr = fireflyGeo.attributes.position as THREE.BufferAttribute;
    const fArr = fAttr.array as Float32Array;
    const base = fireflyData.basePositions;
    const phases = fireflyData.phases;
    for (let i = 0; i < fireflyCount; i += 1) {
      const p = phases[i];
      fArr[i * 3] = base[i * 3] + Math.sin(t * 0.65 + p) * 0.55;
      fArr[i * 3 + 1] = base[i * 3 + 1] + Math.sin(t * 1.15 + p * 1.4) * 0.32;
      fArr[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 0.52 + p * 0.8) * 0.48;
    }
    fAttr.needsUpdate = true;

    energyRef.current = THREE.MathUtils.damp(energyRef.current, revealActive ? 1 : 0, 2.8, dt);

    if (fireflyMatRef.current) {
      fireflyMatRef.current.opacity =
        0.72 + Math.sin(t * 1.9) * 0.16 + energyRef.current * 0.14;
      fireflyMatRef.current.size = 0.2 + energyRef.current * 0.08;
    }
    if (moteMatRef.current) {
      moteMatRef.current.opacity = 0.44 + energyRef.current * 0.24;
    }

    const mAttr = moteGeo.attributes.position as THREE.BufferAttribute;
    const mArr = mAttr.array as Float32Array;
    const speeds = moteData.speeds;
    const speedBoost = 1 + energyRef.current * 1.35;
    for (let i = 0; i < moteCount; i += 1) {
      let y = mArr[i * 3 + 1] + speeds[i] * speedBoost * dt;
      if (y > 9.2) y = 0.25;
      mArr[i * 3 + 1] = y;
    }
    mAttr.needsUpdate = true;
  });

  return (
    <group name="magical-particles">
      <points geometry={fireflyGeo}>
        <pointsMaterial
          ref={fireflyMatRef}
          color="#ffe08a"
          size={0.2}
          transparent
          opacity={0.85}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      <points geometry={moteGeo}>
        <pointsMaterial
          ref={moteMatRef}
          color="#b9dcff"
          size={0.11}
          transparent
          opacity={0.44}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}
