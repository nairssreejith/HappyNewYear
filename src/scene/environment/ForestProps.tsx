import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Reusable composite curved lantern post with hanging glowing amber lantern.
 * Bottom-center anchored at y = 0.
 */
export function HangingLanternPost({
  position,
  rotationY = 0,
  glowColor = '#f4b65f',
}: {
  position: [number, number, number];
  rotationY?: number;
  glowColor?: string;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Mossy stone plinth */}
      <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.18, 0.25, 0.28, 6]} />
        <meshStandardMaterial color="#3c4456" roughness={0.92} metalness={0.04} />
      </mesh>
      {/* Main iron post */}
      <mesh position={[0, 1.32, 0]} castShadow>
        <cylinderGeometry args={[0.042, 0.062, 2.2, 8]} />
        <meshStandardMaterial color="#1f2534" roughness={0.4} metalness={0.86} />
      </mesh>
      {/* Curved shepherd's arm */}
      <mesh position={[0, 2.42, 0.22]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.24, 0.032, 6, 12, Math.PI]} />
        <meshStandardMaterial color="#1f2534" roughness={0.4} metalness={0.86} />
      </mesh>
      {/* Hanging chain rod */}
      <mesh position={[0, 2.26, 0.44]}>
        <cylinderGeometry args={[0.012, 0.012, 0.24, 6]} />
        <meshStandardMaterial color="#9c7a48" roughness={0.32} metalness={0.9} />
      </mesh>
      {/* Brass lantern collar */}
      <mesh position={[0, 2.13, 0.44]}>
        <cylinderGeometry args={[0.12, 0.08, 0.05, 6]} />
        <meshStandardMaterial color="#c4944e" roughness={0.28} metalness={0.9} />
      </mesh>
      {/* Glowing frosted lantern core */}
      <mesh position={[0, 1.94, 0.44]}>
        <cylinderGeometry args={[0.105, 0.085, 0.32, 6]} />
        <meshStandardMaterial
          color="#fff0cc"
          emissive={glowColor}
          emissiveIntensity={1.9}
          roughness={0.26}
          metalness={0}
        />
      </mesh>
      {/* Soft radial additive halo around the glass */}
      <mesh position={[0, 1.94, 0.44]}>
        <sphereGeometry args={[0.36, 12, 12]} />
        <meshBasicMaterial
          color={glowColor}
          transparent
          opacity={0.14}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      {/* Lantern roof cap */}
      <mesh position={[0, 2.21, 0.44]}>
        <coneGeometry args={[0.17, 0.14, 6]} />
        <meshStandardMaterial color="#1f2534" roughness={0.38} metalness={0.85} />
      </mesh>
      {/* Bottom finial */}
      <mesh position={[0, 1.75, 0.44]}>
        <coneGeometry args={[0.06, 0.09, 6]} />
        <meshStandardMaterial color="#c4944e" roughness={0.28} metalness={0.9} />
      </mesh>
    </group>
  );
}

/**
 * Reusable glowing woodland flower cluster.
 */
export function GlowingFlowerCluster({
  position,
  scale = 1,
  color = '#a4e3ff',
}: {
  position: [number, number, number];
  scale?: number;
  color?: string;
}) {
  return (
    <group position={position} scale={scale}>
      {[
        { x: 0, z: 0, h: 0.42, tilt: 0.12 },
        { x: 0.19, z: 0.12, h: 0.31, tilt: -0.22 },
        { x: -0.17, z: 0.14, h: 0.36, tilt: 0.25 },
      ].map((f, idx) => (
        <group key={idx} position={[f.x, 0, f.z]} rotation={[f.tilt * 0.6, idx * 2.1, f.tilt]}>
          <mesh position={[0, f.h * 0.5, 0]}>
            <cylinderGeometry args={[0.014, 0.022, f.h, 5]} />
            <meshStandardMaterial color="#2a4c45" roughness={0.85} />
          </mesh>
          <mesh position={[0, f.h + 0.04, 0]}>
            <coneGeometry args={[0.11, 0.13, 6, 1, true]} />
            <meshStandardMaterial
              color={color}
              emissive={color}
              emissiveIntensity={1.25}
              roughness={0.3}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh position={[0, f.h + 0.045, 0]}>
            <sphereGeometry args={[0.036, 8, 8]} />
            <meshBasicMaterial color="#fff8e0" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * Sculpted mossy woodland boulder.
 */
export function MossyBoulder({
  position,
  scale = 1,
  rotationY = 0,
}: {
  position: [number, number, number];
  scale?: number | [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.58, 1]} />
        <meshStandardMaterial color="#343d4f" roughness={0.92} metalness={0.04} />
      </mesh>
      <mesh position={[0.04, 0.62, -0.02]} scale={[0.92, 0.36, 0.88]}>
        <dodecahedronGeometry args={[0.52, 1]} />
        <meshStandardMaterial color="#284642" roughness={0.96} metalness={0.0} />
      </mesh>
    </group>
  );
}

/**
 * Stylized glowing mushroom trio for the Magical Playground & Wishing Tree zones.
 */
export function GlowingMushroomCluster({
  position,
  scale = 1,
  capColor = '#f2a885',
}: {
  position: [number, number, number];
  scale?: number;
  capColor?: string;
}) {
  return (
    <group position={position} scale={scale}>
      {[
        { x: 0, z: 0, h: 0.36, r: 0.22 },
        { x: 0.24, z: 0.14, h: 0.22, r: 0.14 },
        { x: -0.2, z: -0.1, h: 0.28, r: 0.17 },
      ].map((m, idx) => (
        <group key={idx} position={[m.x, 0, m.z]}>
          <mesh position={[0, m.h * 0.5, 0]}>
            <cylinderGeometry args={[m.r * 0.28, m.r * 0.42, m.h, 7]} />
            <meshStandardMaterial color="#d8cfc2" roughness={0.78} />
          </mesh>
          <mesh position={[0, m.h + m.r * 0.12, 0]}>
            <sphereGeometry args={[m.r, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
            <meshStandardMaterial
              color={capColor}
              emissive={capColor}
              emissiveIntensity={0.85}
              roughness={0.45}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

const BEAM_VERT = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const BEAM_FRAG = `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    float vFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.2, vUv.y);
    float edge = abs(dot(normalize(vNormal), normalize(vViewPos)));
    float softEdge = pow(edge, 1.6);
    float alpha = vFade * softEdge * uOpacity;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

/**
 * Lightweight soft volumetric-looking god-ray shaft piercing through the forest canopy.
 */
export function VolumetricLightBeam({
  position,
  rotation = [0.22, 0, -0.18],
  color = '#c7ddff',
  opacity = 0.11,
  topRadius = 0.65,
  bottomRadius = 3.4,
  height = 14,
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  color?: string;
  opacity?: number;
  topRadius?: number;
  bottomRadius?: number;
  height?: number;
}) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
    }),
    // Initial uniforms; target opacity damped in useFrame
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useFrame((_, delta) => {
    const mat = matRef.current;
    if (!mat) return;
    mat.uniforms.uOpacity.value = THREE.MathUtils.damp(
      mat.uniforms.uOpacity.value,
      opacity,
      2.5,
      Math.min(delta, 0.05),
    );
  });

  return (
    <mesh position={position} rotation={rotation} renderOrder={4}>
      <cylinderGeometry args={[topRadius, bottomRadius, height, 18, 1, true]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={BEAM_VERT}
        fragmentShader={BEAM_FRAG}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}
