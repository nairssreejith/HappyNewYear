import { useRef } from 'react';
import { Environment, Lightformer } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { QualityTier } from '../../types/experience';
import type { LightingPresetConfig } from '../environment/lightingPresets';

const _targetFog = new THREE.Color();
const _targetHemiSky = new THREE.Color();
const _targetHemiGround = new THREE.Color();
const _targetKeyColor = new THREE.Color();
const _targetRimColor = new THREE.Color();
const _targetKeyPos = new THREE.Vector3();

interface LightingRigProps {
  tier: QualityTier;
  isSoftwareGl: boolean;
  preset: LightingPresetConfig;
  revealActive?: boolean;
}

/**
 * Smoothly interpolated warm/cool 3-point twilight lighting rig + procedural
 * Lightformer environment map. Transitions gracefully between all lighting
 * presets, storytelling zone moods, and subtle photo-reveal blooms with zero pops.
 */
export function LightingRig({ tier, isSoftwareGl, preset, revealActive = false }: LightingRigProps) {
  const { scene } = useThree();
  const fogRef = useRef<THREE.FogExp2>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const keyRef = useRef<THREE.DirectionalLight>(null);
  const rimRef = useRef<THREE.DirectionalLight>(null);

  const shadowsEnabled = !isSoftwareGl && (tier === 'high' || tier === 'balanced');
  const shadowMapSize = tier === 'high' ? 1024 : 512;

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const alpha = 1 - Math.exp(-1.6 * dt);
    const revealBoost = revealActive ? 1.18 : 1.0;

    _targetFog.set(preset.fogColor);
    if (fogRef.current) {
      fogRef.current.color.lerp(_targetFog, alpha);
      fogRef.current.density = THREE.MathUtils.damp(
        fogRef.current.density,
        preset.fogDensity * (revealActive ? 0.88 : 1.0),
        1.8,
        dt,
      );
    }
    if (scene.background instanceof THREE.Color) {
      scene.background.lerp(_targetFog, alpha);
    }

    if (hemiRef.current) {
      _targetHemiSky.set(preset.hemiSky);
      _targetHemiGround.set(preset.hemiGround);
      hemiRef.current.color.lerp(_targetHemiSky, alpha);
      hemiRef.current.groundColor.lerp(_targetHemiGround, alpha);
      hemiRef.current.intensity = THREE.MathUtils.damp(
        hemiRef.current.intensity,
        preset.hemiIntensity * revealBoost,
        2.0,
        dt,
      );
    }

    if (keyRef.current) {
      _targetKeyColor.set(revealActive ? '#ffdfa8' : preset.keyColor);
      _targetKeyPos.set(preset.keyPosition[0], preset.keyPosition[1], preset.keyPosition[2]);
      keyRef.current.color.lerp(_targetKeyColor, alpha);
      keyRef.current.position.lerp(_targetKeyPos, alpha);
      keyRef.current.intensity = THREE.MathUtils.damp(
        keyRef.current.intensity,
        preset.keyIntensity * (revealActive ? 1.24 : 1.0),
        2.0,
        dt,
      );
    }

    if (rimRef.current) {
      _targetRimColor.set(preset.rimColor);
      rimRef.current.color.lerp(_targetRimColor, alpha);
      rimRef.current.intensity = THREE.MathUtils.damp(
        rimRef.current.intensity,
        preset.rimIntensity * (revealActive ? 1.12 : 1.0),
        2.0,
        dt,
      );
    }
  });

  return (
    <>
      <color attach="background" args={[preset.fogColor]} />
      <fogExp2 ref={fogRef} attach="fog" args={[preset.fogColor, preset.fogDensity]} />

      <hemisphereLight
        ref={hemiRef}
        args={[preset.hemiSky, preset.hemiGround, preset.hemiIntensity]}
      />

      <directionalLight
        ref={keyRef}
        position={preset.keyPosition}
        intensity={preset.keyIntensity}
        color={preset.keyColor}
        castShadow={shadowsEnabled}
        shadow-mapSize-width={shadowMapSize}
        shadow-mapSize-height={shadowMapSize}
        shadow-camera-left={-26}
        shadow-camera-right={26}
        shadow-camera-top={36}
        shadow-camera-bottom={-36}
        shadow-camera-near={2}
        shadow-camera-far={84}
        shadow-bias={-0.0005}
        shadow-normalBias={0.03}
      />

      <directionalLight
        ref={rimRef}
        position={[-14, 10, -32]}
        intensity={preset.rimIntensity}
        color={preset.rimColor}
      />

      {/* Procedural twilight reflection rig for metallic & glass PBR materials */}
      <Environment resolution={128} frames={1} environmentIntensity={preset.envIntensity}>
        <Lightformer
          form="ring"
          intensity={1.2}
          color="#a8c2f0"
          scale={18}
          position={[0, 12, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <Lightformer
          form="circle"
          intensity={2.4}
          color="#ffcb85"
          scale={6}
          position={[12, 6, 8]}
        />
        <Lightformer
          form="rect"
          intensity={0.7}
          color="#465c8c"
          scale={[24, 6, 1]}
          position={[0, 2, -16]}
        />
      </Environment>
    </>
  );
}
