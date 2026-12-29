import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { LightingPresetConfig } from './lightingPresets';

const SKY_VERTEX_SHADER = `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAGMENT_SHADER = `
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  uniform vec3 uGlow;
  uniform float uTime;
  varying vec3 vWorldPos;

  void main() {
    vec3 dir = normalize(vWorldPos);
    float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
    float horizonFactor = smoothstep(0.45, 0.92, h);
    vec3 col = mix(uHorizon, uZenith, horizonFactor);

    // Subtle twilight aurora/nebula band curving across the northern sky (-Z)
    float skyBand = smoothstep(0.05, 0.35, dir.y) * smoothstep(0.72, 0.25, dir.y);
    float wave = sin(dir.x * 3.8 + uTime * 0.08) * 0.5 + 0.5;
    float northBias = smoothstep(0.2, -0.7, dir.z);
    col = mix(col, uGlow, skyBand * wave * northBias * 0.34);

    // Soft horizon mist band
    float mistBand = exp(-pow(abs(dir.y - 0.02) * 5.2, 2.0));
    col = mix(col, mix(uHorizon, uGlow, 0.35), mistBand * 0.42);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const _targetZenith = new THREE.Color();
const _targetHorizon = new THREE.Color();
const _targetGlow = new THREE.Color();

interface NightSkyDomeProps {
  preset: LightingPresetConfig;
}

/**
 * Stylized twilight/night sky dome with smooth GLSL zenith/horizon gradient,
 * subtle northern glow ribbon, luminous crescent-feel moon disc + halo, and
 * layered twinkling starfield.
 */
export function NightSkyDome({ preset }: NightSkyDomeProps) {
  const skyMatRef = useRef<THREE.ShaderMaterial>(null);
  const starsPrimaryRef = useRef<THREE.PointsMaterial>(null);
  const starsWarmRef = useRef<THREE.PointsMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uZenith: { value: new THREE.Color(preset.skyZenith) },
      uHorizon: { value: new THREE.Color(preset.skyHorizon) },
      uGlow: { value: new THREE.Color(preset.skyGlow) },
      uTime: { value: 0 },
    }),
    // Intentionally initialize once; smooth lerp handles preset changes in useFrame
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const { starGeoCool, starGeoWarm } = useMemo(() => {
    const rand = createSeededRandom(202701);
    const makeStars = (count: number, minR: number, maxR: number) => {
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count; i += 1) {
        const radius = minR + rand() * (maxR - minR);
        const theta = rand() * Math.PI * 2;
        const phi = Math.acos(0.14 + rand() * 0.86);
        positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = radius * Math.cos(phi);
        positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta) - 16;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      return geo;
    };

    return {
      starGeoCool: makeStars(520, 74, 102),
      starGeoWarm: makeStars(140, 70, 96),
    };
  }, []);

  useEffect(() => {
    return () => {
      starGeoCool.dispose();
      starGeoWarm.dispose();
    };
  }, [starGeoCool, starGeoWarm]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const mat = skyMatRef.current;
    if (mat) {
      _targetZenith.set(preset.skyZenith);
      _targetHorizon.set(preset.skyHorizon);
      _targetGlow.set(preset.skyGlow);

      const alpha = 1 - Math.exp(-1.6 * dt);
      mat.uniforms.uZenith.value.lerp(_targetZenith, alpha);
      mat.uniforms.uHorizon.value.lerp(_targetHorizon, alpha);
      mat.uniforms.uGlow.value.lerp(_targetGlow, alpha);
      mat.uniforms.uTime.value = state.clock.elapsedTime;
    }

    const t = state.clock.elapsedTime;
    if (starsPrimaryRef.current) {
      starsPrimaryRef.current.opacity = 0.72 + Math.sin(t * 0.9) * 0.1;
    }
    if (starsWarmRef.current) {
      starsWarmRef.current.opacity = 0.65 + Math.cos(t * 1.25 + 1.1) * 0.14;
    }
  });

  return (
    <group name="night-sky-dome">
      {/* Main atmospheric gradient dome */}
      <mesh renderOrder={-10}>
        <sphereGeometry args={[120, 32, 24]} />
        <shaderMaterial
          ref={skyMatRef}
          vertexShader={SKY_VERTEX_SHADER}
          fragmentShader={SKY_FRAGMENT_SHADER}
          uniforms={uniforms}
          side={THREE.BackSide}
          depthWrite={false}
          fog={false}
        />
      </mesh>

      {/* Stylized full moon & soft halo suspended over the Starlight Overlook */}
      <group position={[-18, 28, -74]}>
        <mesh>
          <sphereGeometry args={[4.2, 24, 24]} />
          <meshBasicMaterial color="#fff3dc" fog={false} />
        </mesh>
        <mesh>
          <sphereGeometry args={[6.8, 20, 20]} />
          <meshBasicMaterial
            color="#c8dcff"
            transparent
            opacity={0.14}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            fog={false}
          />
        </mesh>
        <mesh>
          <sphereGeometry args={[11.2, 20, 20]} />
          <meshBasicMaterial
            color="#8bb1f2"
            transparent
            opacity={0.055}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            fog={false}
          />
        </mesh>
      </group>

      {/* Multi-layered cool & warm stars */}
      <points geometry={starGeoCool}>
        <pointsMaterial
          ref={starsPrimaryRef}
          color="#edf2ff"
          size={0.38}
          transparent
          opacity={0.8}
          sizeAttenuation
          depthWrite={false}
          fog={false}
        />
      </points>
      <points geometry={starGeoWarm}>
        <pointsMaterial
          ref={starsWarmRef}
          color="#ffe0ad"
          size={0.5}
          transparent
          opacity={0.7}
          sizeAttenuation
          depthWrite={false}
          fog={false}
        />
      </points>
    </group>
  );
}
