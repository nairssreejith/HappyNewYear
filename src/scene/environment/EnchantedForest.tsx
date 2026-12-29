import { useEffect, useMemo, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { createStageTextures } from '../../utils/proceduralTextures';
import { groundHeightAt, STORY_CURVE } from '../../utils/splinePath';
import type { LightingPresetConfig } from './lightingPresets';
import { MagicalParticles } from './MagicalParticles';
import { NightSkyDome } from './NightSkyDome';
import { FinalFireworksZone } from './zones/FinalFireworksZone';
import { ForestEntrance } from './zones/ForestEntrance';
import { MagicalPlayground } from './zones/MagicalPlayground';
import { MemoryPathway } from './zones/MemoryPathway';
import { WishingTreeClearing } from './zones/WishingTreeClearing';

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * Generates a flat curved ribbon following the shared CatmullRom spline.
 */
function buildPathRibbonGeometry(segments = 160, halfWidth = 1.6): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const pt = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const right = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    STORY_CURVE.getPointAt(t, pt);
    STORY_CURVE.getTangentAt(t, tan).normalize();
    right.crossVectors(tan, up).normalize();

    const lx = pt.x - right.x * halfWidth;
    const lz = pt.z - right.z * halfWidth;
    const rx = pt.x + right.x * halfWidth;
    const rz = pt.z + right.z * halfWidth;

    positions.push(lx, 0.03, lz, rx, 0.03, rz);
    uvs.push(0, t, 1, t);

    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

interface EnchantedForestProps {
  preset: LightingPresetConfig;
  revealActive?: boolean;
}

/**
 * Primary enchanted forest world combining:
 * - Sculpted terrain extending into horizon fog
 * - Shared CatmullRom cobblestone trail
 * - Instanced distant stylized canopy trees for outdoor perimeter depth
 * - Night sky dome, moon halo, twinkling stars, fireflies, and pollen motes
 * - All 5 dedicated storytelling location zones
 */
export function EnchantedForest({ preset, revealActive = false }: EnchantedForestProps) {
  const { gl } = useThree();
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const canopyLowerRef = useRef<THREE.InstancedMesh>(null);
  const canopyUpperRef = useRef<THREE.InstancedMesh>(null);

  const textures = useMemo(() => {
    const maxAniso = gl.capabilities?.getMaxAnisotropy?.() ?? 4;
    return createStageTextures(maxAniso);
  }, [gl]);

  const terrainGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(160, 160, 92, 92);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const z = pos.getZ(i) - 16;
      pos.setZ(i, z);
      // Lower terrain gently under the overlook pond at the far end (z < -48)
      const baseH = groundHeightAt(x, z);
      const pondDip =
        z < -46 ? Math.min(0.65, (-46 - z) * 0.08) * Math.max(0, 1 - Math.abs(x) / 18) : 0;
      pos.setY(i, baseH - pondDip);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  const pathRibbonGeo = useMemo(() => buildPathRibbonGeometry(160, 1.55), []);
  const pathBorderGeo = useMemo(() => buildPathRibbonGeometry(160, 1.76), []);

  // Instanced background perimeter forest keeping clear sightlines around all 5 zones
  const treePlacements = useMemo(() => {
    const rand = createSeededRandom(202799);
    const list: Array<{ x: number; y: number; z: number; scale: number; rotY: number; tint: string }> = [];
    const palette = ['#193342', '#1e3a48', '#22414a', '#1b3545', '#24404e'];

    let attempts = 0;
    while (list.length < 96 && attempts < 680) {
      attempts += 1;
      const x = (rand() - 0.5) * 84;
      const z = 24 - rand() * 88;

      // Keep the far fireworks pond / sky horizon open behind the overlook
      if (z < -44 && Math.abs(x) < 18) continue;

      const sampleZ = THREE.MathUtils.clamp(z, -42, 14);
      const t = THREE.MathUtils.mapLinear(sampleZ, 14, -42, 0, 1);
      const pt = STORY_CURVE.getPointAt(t);
      const dist = Math.hypot(x - pt.x, z - pt.z);
      if (dist < 8.4) continue;

      list.push({
        x,
        y: groundHeightAt(x, z),
        z,
        scale: 0.85 + rand() * 0.72,
        rotY: rand() * Math.PI * 2,
        tint: palette[Math.floor(rand() * palette.length)],
      });
    }
    return list;
  }, []);

  useEffect(() => {
    const trunks = trunkRef.current;
    const lower = canopyLowerRef.current;
    const upper = canopyUpperRef.current;
    if (!trunks || !lower || !upper) return;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    treePlacements.forEach((p, idx) => {
      dummy.position.set(p.x, p.y + 1.4 * p.scale, p.z);
      dummy.rotation.set(0, p.rotY, 0);
      dummy.scale.set(p.scale, p.scale, p.scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, p.y + 3.45 * p.scale, p.z);
      dummy.updateMatrix();
      lower.setMatrixAt(idx, dummy.matrix);
      color.set(p.tint);
      lower.setColorAt(idx, color);

      dummy.position.set(p.x + 0.25 * p.scale, p.y + 4.85 * p.scale, p.z - 0.15 * p.scale);
      dummy.scale.set(p.scale * 0.76, p.scale * 0.76, p.scale * 0.76);
      dummy.updateMatrix();
      upper.setMatrixAt(idx, dummy.matrix);
      color.set(p.tint).offsetHSL(0.01, 0.02, 0.045);
      upper.setColorAt(idx, color);
    });

    trunks.instanceMatrix.needsUpdate = true;
    lower.instanceMatrix.needsUpdate = true;
    upper.instanceMatrix.needsUpdate = true;
    if (lower.instanceColor) lower.instanceColor.needsUpdate = true;
    if (upper.instanceColor) upper.instanceColor.needsUpdate = true;

    trunks.computeBoundingSphere();
    lower.computeBoundingSphere();
    upper.computeBoundingSphere();
  }, [treePlacements]);

  useEffect(() => {
    return () => {
      textures.dispose();
      terrainGeo.dispose();
      pathRibbonGeo.dispose();
      pathBorderGeo.dispose();
    };
  }, [textures, terrainGeo, pathRibbonGeo, pathBorderGeo]);

  return (
    <group name="enchanted-forest-world">
      <NightSkyDome preset={preset} />

      {/* Grounded sculpted moss terrain */}
      <mesh geometry={terrainGeo} receiveShadow>
        <meshStandardMaterial
          map={textures.groundColor}
          roughnessMap={textures.groundRoughness}
          roughness={0.94}
          metalness={0.02}
        />
      </mesh>

      {/* Subtle recessed stone edging */}
      <mesh geometry={pathBorderGeo} position={[0, -0.012, 0]} receiveShadow>
        <meshStandardMaterial
          color="#1e2739"
          roughness={0.92}
          metalness={0.06}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>

      {/* Main winding cobblestone pathway */}
      <mesh geometry={pathRibbonGeo} receiveShadow>
        <meshStandardMaterial
          map={textures.stonePathColor}
          roughness={0.85}
          metalness={0.04}
          polygonOffset
          polygonOffsetFactor={-2}
        />
      </mesh>

      {/* Five dedicated storytelling location zones */}
      <ForestEntrance beamOpacity={preset.beamOpacity} />
      <MemoryPathway beamOpacity={preset.beamOpacity} />
      <MagicalPlayground />
      <WishingTreeClearing beamOpacity={preset.beamOpacity} />
      <FinalFireworksZone />

      {/* Instanced stylized background forest perimeter */}
      <instancedMesh ref={trunkRef} args={[undefined, undefined, treePlacements.length]}>
        <cylinderGeometry args={[0.18, 0.34, 2.8, 6]} />
        <meshStandardMaterial color="#312621" roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={canopyLowerRef} args={[undefined, undefined, treePlacements.length]}>
        <icosahedronGeometry args={[1.65, 1]} />
        <meshStandardMaterial roughness={0.86} metalness={0.02} />
      </instancedMesh>
      <instancedMesh ref={canopyUpperRef} args={[undefined, undefined, treePlacements.length]}>
        <icosahedronGeometry args={[1.45, 1]} />
        <meshStandardMaterial roughness={0.82} metalness={0.02} />
      </instancedMesh>

      {/* Fireflies & drifting magical dust */}
      <MagicalParticles revealActive={revealActive} />
    </group>
  );
}
