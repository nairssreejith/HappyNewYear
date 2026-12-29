import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { sampleTrailPose } from '../../../utils/splinePath';
import {
  GlowingFlowerCluster,
  HangingLanternPost,
} from '../ForestProps';
import { NewYearFireworks } from '../NewYearFireworks';

/**
 * Zone 05: Final Fireworks Overlook (t ≈ 0.86 – 1.00)
 * Wide elevated starlight clearing with circular stone terrace, glowing
 * pathway lanterns leading up to the rim, reflective mirror pond ahead, and
 * synchronized Three.js New Year 2027 fireworks.
 */
export function FinalFireworksZone() {
  const terracePose = useMemo(() => sampleTrailPose(0.95, 0), []);
  const skyRingRef = useRef<THREE.Points>(null);

  const emberGeo = useMemo(() => {
    const count = 48;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2;
      const r = 6.5 + (i % 4) * 2.1;
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = 8.5 + Math.sin(i * 1.7) * 3.8;
      positions[i * 3 + 2] = -14 + Math.sin(a) * 3.2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  useEffect(() => () => emberGeo.dispose(), [emberGeo]);

  useFrame((state) => {
    if (!skyRingRef.current) return;
    skyRingRef.current.rotation.y = state.clock.elapsedTime * 0.04;
  });

  return (
    <group name="zone-fireworks-overlook" position={terracePose.position}>
      {/* Circular hilltop stone overlook terrace */}
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <cylinderGeometry args={[6.4, 7.3, 0.16, 40]} />
        <meshStandardMaterial color="#2a3245" roughness={0.86} metalness={0.08} />
      </mesh>
      {/* Brass compass ring inlay */}
      <mesh position={[0, 0.125, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.9, 3.04, 48]} />
        <meshStandardMaterial color="#d4a359" roughness={0.32} metalness={0.9} />
      </mesh>
      {/* Subtle outer starlight rim */}
      <mesh position={[0, 0.122, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[6.12, 6.26, 48]} />
        <meshBasicMaterial color="#f6cf93" transparent opacity={0.32} depthWrite={false} />
      </mesh>

      {/* Parapet stone bollards curving along the overlooking hilltop rim */}
      {[-0.85, -0.52, -0.18, 0.18, 0.52, 0.85].map((norm, i) => {
        const angle = Math.PI + norm * 1.45;
        const x = Math.sin(angle) * 5.75;
        const z = Math.cos(angle) * 5.75;
        return (
          <group key={i} position={[x, 0.08, z]}>
            <mesh position={[0, 0.42, 0]} castShadow>
              <cylinderGeometry args={[0.18, 0.24, 0.84, 8]} />
              <meshStandardMaterial color="#3c4456" roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.94, 0]}>
              <sphereGeometry args={[0.13, 10, 10]} />
              <meshStandardMaterial
                color="#fff0cc"
                emissive="#f4b65f"
                emissiveIntensity={1.85}
                roughness={0.25}
              />
            </mesh>
          </group>
        );
      })}

      {/* Framing tall hilltop overlook lanterns */}
      <HangingLanternPost position={[-4.8, 0, 2.2]} rotationY={1.35} glowColor="#f6cf93" />
      <HangingLanternPost position={[4.8, 0, 2.2]} rotationY={-1.35} glowColor="#f6cf93" />
      <HangingLanternPost position={[-3.9, 0, 7.6]} rotationY={1.45} glowColor="#ffd796" />
      <HangingLanternPost position={[3.9, 0, 7.6]} rotationY={-1.45} glowColor="#ffd796" />

      {/* Quiet reflective midnight mirror pond beyond the hilltop viewpoint */}
      <mesh position={[0, -0.22, -16]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[16.5, 44]} />
        <meshPhysicalMaterial
          color="#13223b"
          roughness={0.14}
          metalness={0.85}
          clearcoat={1}
          clearcoatRoughness={0.1}
        />
      </mesh>

      {/* Soft starlight glow flowers framing the terrace approach */}
      <GlowingFlowerCluster position={[-4.2, 0.08, 3.6]} color="#ffe2a3" scale={1.15} />
      <GlowingFlowerCluster position={[4.2, 0.08, 3.6]} color="#a4e3ff" scale={1.15} />
      <GlowingFlowerCluster position={[-3.4, 0.08, 6.2]} color="#f8c8dc" scale={1.05} />
      <GlowingFlowerCluster position={[3.4, 0.08, 6.2]} color="#ffe2a3" scale={1.05} />

      {/* Subtle distant floating sky embers */}
      <points ref={skyRingRef} geometry={emberGeo}>
        <pointsMaterial
          color="#ffe09e"
          size={0.28}
          transparent
          opacity={0.45}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Synchronized Chapter 7 Three.js New Year 2027 fireworks */}
      <NewYearFireworks />

      {/* Finale overlook warm key accent (3 of 3 total budgeted dynamic point lights) */}
      <pointLight
        position={[0, 3.8, -1.2]}
        color="#ffd49c"
        intensity={10.5}
        distance={20}
        decay={2}
      />
    </group>
  );
}
