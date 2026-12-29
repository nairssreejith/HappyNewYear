import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { experienceController } from '../../controller/ExperienceController';
import { useFinaleState } from '../../controller/FinaleController';

const BURST_SLOTS = 6;
const PARTICLES_PER_BURST = 128;
const TOTAL_PARTICLES = BURST_SLOTS * PARTICLES_PER_BURST;

const FIREWORK_PALETTES = [
  ['#ffd875', '#fff2cc', '#f5a642'], // Warm Champagne Gold
  ['#ff9ec6', '#ffd6e8', '#ff6fa3'], // Rose Blush
  ['#8ee4ff', '#d4f6ff', '#5cb8ff'], // Starlight Cyan
  ['#cbb0ff', '#eee4ff', '#9c78f5'], // Lavender Dusk
  ['#fff4d9', '#ffe1a6', '#ffc266'], // Soft Amber Pearl
  ['#9ef7cf', '#d8ffeb', '#5ee0a8'], // Mint Aurora
];

interface ShellState {
  active: boolean;
  phase: 'rising' | 'bursting';
  age: number;
  riseDuration: number;
  burstDuration: number;
  originX: number;
  originY: number;
  originZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  paletteIdx: number;
  vx: Float32Array;
  vy: Float32Array;
  vz: Float32Array;
  px: Float32Array;
  py: Float32Array;
  pz: Float32Array;
}

/**
 * High-performance zero-GC synchronized Three.js fireworks system over the
 * hilltop overlook mirror pond. Uses pre-allocated Float32Array buffers for
 * 6 concurrent rising rocket shells & radial/willow particle bursts.
 */
export function NewYearFireworks() {
  const finale = useFinaleState();
  const pointsRef = useRef<THREE.Points>(null);
  const flashRefs = useRef<(THREE.Mesh | null)[]>([]);
  const rocketRefs = useRef<(THREE.Mesh | null)[]>([]);
  const waveTimerRef = useRef(0);
  const volleyIdxRef = useRef(0);

  const isCelebrating = finale.phase === 'fireworks' || finale.phase === 'letter';
  const isCountdown = finale.phase === 'countdown';

  const { geometry, colorAttr, posAttr, shells } = useMemo(() => {
    const positions = new Float32Array(TOTAL_PARTICLES * 3);
    const colors = new Float32Array(TOTAL_PARTICLES * 3);

    // Park inactive particles far out of sight
    for (let i = 0; i < TOTAL_PARTICLES; i += 1) {
      positions[i * 3 + 1] = -999;
    }

    const geo = new THREE.BufferGeometry();
    const pAttr = new THREE.BufferAttribute(positions, 3);
    pAttr.setUsage(THREE.DynamicDrawUsage);
    const cAttr = new THREE.BufferAttribute(colors, 3);
    cAttr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', pAttr);
    geo.setAttribute('color', cAttr);

    const createdShells: ShellState[] = Array.from({ length: BURST_SLOTS }, (_, i) => ({
      active: false,
      phase: 'rising',
      age: 0,
      riseDuration: 0.72,
      burstDuration: 2.3,
      originX: 0,
      originY: 0,
      originZ: -18,
      targetX: 0,
      targetY: 12,
      targetZ: -18,
      paletteIdx: i % FIREWORK_PALETTES.length,
      vx: new Float32Array(PARTICLES_PER_BURST),
      vy: new Float32Array(PARTICLES_PER_BURST),
      vz: new Float32Array(PARTICLES_PER_BURST),
      px: new Float32Array(PARTICLES_PER_BURST),
      py: new Float32Array(PARTICLES_PER_BURST),
      pz: new Float32Array(PARTICLES_PER_BURST),
    }));

    return {
      geometry: geo,
      colorAttr: cAttr,
      posAttr: pAttr,
      shells: createdShells,
    };
  }, []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  const tmpColor = useMemo(() => new THREE.Color(), []);

  const launchShell = (slotIdx: number, xSpread: number, peakY: number, zDepth: number, paletteIdx: number) => {
    const s = shells[slotIdx];
    s.active = true;
    s.phase = 'rising';
    s.age = 0;
    s.riseDuration = 0.58 + (slotIdx % 3) * 0.11;
    s.burstDuration = 2.25 + (slotIdx % 2) * 0.35;
    s.originX = xSpread * 0.7;
    s.originY = 0.6;
    s.originZ = zDepth;
    s.targetX = xSpread;
    s.targetY = peakY;
    s.targetZ = zDepth;
    s.paletteIdx = paletteIdx % FIREWORK_PALETTES.length;
  };

  const triggerBurst = (slotIdx: number) => {
    const s = shells[slotIdx];
    s.phase = 'bursting';
    s.age = 0;

    const palette = FIREWORK_PALETTES[s.paletteIdx];
    const baseOffset = slotIdx * PARTICLES_PER_BURST;
    const isRingStyle = slotIdx % 3 === 1;

    for (let i = 0; i < PARTICLES_PER_BURST; i += 1) {
      let dx: number;
      let dy: number;
      let dz: number;
      let speed: number;

      if (isRingStyle && i < PARTICLES_PER_BURST * 0.75) {
        // Golden ring chrysanthemum shape
        const angle = (i / (PARTICLES_PER_BURST * 0.75)) * Math.PI * 2;
        dx = Math.cos(angle);
        dy = Math.sin(angle) * 0.92;
        dz = (Math.random() - 0.5) * 0.28;
        speed = 5.4 + (Math.random() - 0.5) * 0.9;
      } else {
        // Full 3D spherical peony burst (Fibonacci-like spread with organic jitter)
        const u = Math.random();
        const v = Math.random();
        const theta = 2 * Math.PI * u;
        const phi = Math.acos(2 * v - 1);
        dx = Math.sin(phi) * Math.cos(theta);
        dy = Math.cos(phi);
        dz = Math.sin(phi) * Math.sin(theta);
        speed = 2.8 + Math.random() * 4.4;
      }

      s.px[i] = s.targetX;
      s.py[i] = s.targetY;
      s.pz[i] = s.targetZ;
      s.vx[i] = dx * speed;
      s.vy[i] = dy * speed + 0.85;
      s.vz[i] = dz * speed;

      const hex = palette[i % palette.length];
      tmpColor.set(hex);
      const ci = (baseOffset + i) * 3;
      colorAttr.array[ci] = tmpColor.r;
      colorAttr.array[ci + 1] = tmpColor.g;
      colorAttr.array[ci + 2] = tmpColor.b;
    }
    colorAttr.needsUpdate = true;
    experienceController.playFireworkBurst();
  };

  // Immediate synchronized grand opening volley when HAPPY NEW YEAR 2027 strikes
  useEffect(() => {
    if (finale.phase !== 'fireworks') return;
    waveTimerRef.current = 0;
    volleyIdxRef.current = 0;
    launchShell(0, -8.5, 11.5, -18, 0);
    launchShell(1, 0, 14.2, -20, 1);
    launchShell(2, 8.5, 11.8, -18, 2);
    launchShell(3, -4.4, 15.0, -23, 3);
    launchShell(4, 4.4, 14.6, -23, 4);
    launchShell(5, 0, 10.6, -15, 5);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finale.fireworksBurstCount, finale.phase]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    // Subtle anticipatory launch rhythm during countdown
    if (isCountdown) {
      waveTimerRef.current += dt;
      if (waveTimerRef.current > 0.95) {
        waveTimerRef.current = 0;
        const slot = volleyIdxRef.current % 2;
        volleyIdxRef.current += 1;
        launchShell(
          slot,
          slot === 0 ? -6.5 : 6.5,
          9.5 + Math.random() * 2.5,
          -20,
          slot * 2,
        );
      }
    }

    // Continuous celebratory synchronized volleys during fireworks & waving letter finale
    if (isCelebrating) {
      waveTimerRef.current += dt;
      const interval = finale.phase === 'fireworks' ? 1.55 : 2.15;
      if (waveTimerRef.current > interval) {
        waveTimerRef.current = 0;
        const v = volleyIdxRef.current;
        volleyIdxRef.current += 1;
        const slotsToFire = finale.phase === 'fireworks' ? 2 : 1;
        for (let k = 0; k < slotsToFire; k += 1) {
          const slot = (v * 2 + k) % BURST_SLOTS;
          if (!shells[slot].active) {
            const xSpread = ((slot % 5) - 2) * 4.4 + (Math.random() - 0.5) * 2.2;
            const peakY = 9.8 + Math.random() * 5.6;
            const zDepth = -16 - Math.random() * 9;
            launchShell(slot, xSpread, peakY, zDepth, v + k);
          }
        }
      }
    }

    const posArr = posAttr.array as Float32Array;
    const colArr = colorAttr.array as Float32Array;
    let dirtyPos = false;
    let dirtyCol = false;

    for (let sIdx = 0; sIdx < BURST_SLOTS; sIdx += 1) {
      const s = shells[sIdx];
      const rocket = rocketRefs.current[sIdx];
      const flash = flashRefs.current[sIdx];

      if (!s.active) {
        if (rocket) rocket.visible = false;
        if (flash) flash.visible = false;
        continue;
      }

      s.age += dt;
      const baseOffset = sIdx * PARTICLES_PER_BURST;

      if (s.phase === 'rising') {
        const p = Math.min(1, s.age / s.riseDuration);
        const eased = 1 - (1 - p) * (1 - p);
        const rx = s.originX + (s.targetX - s.originX) * eased;
        const ry = s.originY + (s.targetY - s.originY) * eased;
        const rz = s.originZ + (s.targetZ - s.originZ) * eased;
        if (rocket) {
          rocket.visible = true;
          rocket.position.set(rx, ry, rz);
        }
        if (flash) flash.visible = false;
        if (p >= 1) {
          if (rocket) rocket.visible = false;
          triggerBurst(sIdx);
        }
      } else {
        if (rocket) rocket.visible = false;
        const life = s.age / s.burstDuration;

        // Luminous expansion flash right at burst detonation
        if (flash) {
          if (life < 0.24) {
            flash.visible = true;
            const fp = life / 0.24;
            flash.position.set(s.targetX, s.targetY, s.targetZ);
            const scale = 0.6 + fp * 4.4;
            flash.scale.set(scale, scale, scale);
            const mat = flash.material as THREE.MeshBasicMaterial;
            mat.color.set(FIREWORK_PALETTES[s.paletteIdx][0]);
            mat.opacity = (1 - fp) * 0.62;
          } else {
            flash.visible = false;
          }
        }

        if (life >= 1) {
          s.active = false;
          for (let i = 0; i < PARTICLES_PER_BURST; i += 1) {
            posArr[(baseOffset + i) * 3 + 1] = -999;
          }
          dirtyPos = true;
          continue;
        }

        const drag = Math.exp(-1.55 * dt);
        const gravity = 2.65 * dt;
        const fade = Math.max(0, 1 - Math.pow(life, 1.5));

        for (let i = 0; i < PARTICLES_PER_BURST; i += 1) {
          s.vx[i] *= drag;
          s.vy[i] = s.vy[i] * drag - gravity;
          s.vz[i] *= drag;

          s.px[i] += s.vx[i] * dt;
          s.py[i] += s.vy[i] * dt;
          s.pz[i] += s.vz[i] * dt;

          const pi = (baseOffset + i) * 3;
          posArr[pi] = s.px[i];
          posArr[pi + 1] = s.py[i];
          posArr[pi + 2] = s.pz[i];

          // Subtle twinkling spark decay
          const twinkle = life > 0.55 ? 0.65 + 0.35 * Math.sin(s.age * 28 + i * 2.1) : 1;
          const intensity = fade * twinkle;
          const hex = FIREWORK_PALETTES[s.paletteIdx][i % 3];
          tmpColor.set(hex);
          colArr[pi] = tmpColor.r * intensity;
          colArr[pi + 1] = tmpColor.g * intensity;
          colArr[pi + 2] = tmpColor.b * intensity;
        }
        dirtyPos = true;
        dirtyCol = true;
      }
    }

    if (dirtyPos) posAttr.needsUpdate = true;
    if (dirtyCol) colorAttr.needsUpdate = true;
  });

  return (
    <group name="new-year-2027-fireworks">
      {/* Main additive particle burst cloud */}
      <points ref={pointsRef} geometry={geometry} frustumCulled={false}>
        <pointsMaterial
          size={0.58}
          vertexColors
          transparent
          opacity={0.96}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </points>

      {/* Rising rocket shell tracers */}
      {Array.from({ length: BURST_SLOTS }, (_, i) => (
        <mesh
          key={`rocket-${i}`}
          ref={(el) => {
            rocketRefs.current[i] = el;
          }}
          visible={false}
        >
          <sphereGeometry args={[0.16, 8, 8]} />
          <meshBasicMaterial
            color="#fff2c2"
            transparent
            opacity={0.95}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* Burst core halo flashes */}
      {Array.from({ length: BURST_SLOTS }, (_, i) => (
        <mesh
          key={`flash-${i}`}
          ref={(el) => {
            flashRefs.current[i] = el;
          }}
          visible={false}
        >
          <sphereGeometry args={[0.6, 12, 12]} />
          <meshBasicMaterial
            color="#ffd875"
            transparent
            opacity={0}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}
