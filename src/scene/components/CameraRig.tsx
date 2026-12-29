import { useEffect, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { characterAnimationController } from '../../controller/CharacterAnimationController';
import { experienceController } from '../../controller/ExperienceController';
import { useFinaleState } from '../../controller/FinaleController';
import { useFunZoneState } from '../../controller/FunZoneController';
import { useWishingTreeState } from '../../controller/WishingTreeController';
import { useExperienceState } from '../../controller/useExperience';
import { EXPERIENCE_CONFIG } from '../../data/experienceConfig';
import { storyPathSystem } from '../../utils/pathSystem';
import { sampleTrailPose } from '../../utils/splinePath';

const _targetVec = new THREE.Vector3();
const _camGoal = new THREE.Vector3();

/** Shots that smoothly follow the walking pair once any GSAP transition completes */
const TRACKING_SHOTS = new Set(['establishing', 'tracking', 'side', 'closeup']);

/**
 * Coordinates GSAP camera choreography across Chapter 1 (closed wooden door),
 * the doorway fly-through, Chapter 2 (characters waving with speaker framing),
 * all 6 journey presets, and arc-length automated walking.
 */
export function CameraRig() {
  const state = useExperienceState();
  const funZone = useFunZoneState();
  const wishingTree = useWishingTreeState();
  const finale = useFinaleState();
  const { camera, size } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const tweenRef = useRef<gsap.core.Timeline | null>(null);
  const isManualDraggingRef = useRef(false);
  const hasInitializedRef = useRef(false);

  // Responsive FOV keeps both characters & surrounding magic cleanly framed on
  // portrait phones (wider vertical/horizontal comfort) and widescreen desktops.
  useEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    const aspect = size.width / Math.max(1, size.height);
    const targetFov =
      aspect < 0.65 ? 56 : aspect < 0.9 ? 50 : aspect < 1.25 ? 45 : 42;
    if (Math.abs(camera.fov - targetFov) > 0.25) {
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
    }
  }, [camera, size.width, size.height]);

  const killActiveTween = () => {
    tweenRef.current?.kill();
    tweenRef.current = null;
  };

  // Run jump-free GSAP camera transitions for story phases & journey camera presets
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    const latest = experienceController.getState();
    killActiveTween();

    // ── Chapter 1: Enchanted wooden door framing ───────────────────────────
    if (latest.storyPhase === 'chapter1-invitation') {
      const arch = sampleTrailPose(0.08, 0);
      const gx = arch.position[0] - arch.tangent[0] * 6.4;
      const gy = 2.28;
      const gz = arch.position[2] - arch.tangent[2] * 6.4;
      const tx = arch.position[0];
      const ty = 1.9;
      const tz = arch.position[2];

      if (!hasInitializedRef.current || latest.capabilities.prefersReducedMotion) {
        hasInitializedRef.current = true;
        camera.position.set(gx, gy, gz);
        controls.target.set(tx, ty, tz);
        controls.update();
        return;
      }

      const tl = gsap.timeline({ defaults: { duration: 1.4, ease: 'power3.inOut' } });
      tl.to(camera.position, { x: gx, y: gy, z: gz }, 0).to(
        controls.target,
        { x: tx, y: ty, z: tz, onUpdate: () => controls.update() },
        0,
      );
      tweenRef.current = tl;
      return () => {
        tl.kill();
      };
    }

    // ── Transition: Doors swing open & camera glides into the forest ──────
    if (latest.storyPhase === 'door-opening') {
      const startT = EXPERIENCE_CONFIG.chapters[0]?.splineProgress ?? 0.13;
      const pair = sampleTrailPose(startT, 0);
      const gx = pair.position[0] - pair.tangent[0] * 3.85;
      const gy = 1.85;
      const gz = pair.position[2] - pair.tangent[2] * 3.85;
      const tx = pair.position[0];
      // Lower target gently places Sreejith & Aswathy higher so bottom dialogue never blocks them
      const ty = 0.85;
      const tz = pair.position[2];

      if (latest.capabilities.prefersReducedMotion) {
        camera.position.set(gx, gy, gz);
        controls.target.set(tx, ty, tz);
        controls.update();
        return;
      }

      const tl = gsap.timeline();
      tl.to(camera.position, { x: gx, y: gy, z: gz, duration: 2.1, ease: 'power2.inOut' }, 0.28).to(
        controls.target,
        { x: tx, y: ty, z: tz, duration: 2.0, ease: 'power2.inOut', onUpdate: () => controls.update() },
        0.28,
      );
      tweenRef.current = tl;
      return () => {
        tl.kill();
      };
    }

    // ── Chapter 2: Subtle speaker framing keeping characters unobstructed ──
    if (latest.storyPhase === 'chapter2-intro') {
      const startT = EXPERIENCE_CONFIG.chapters[0]?.splineProgress ?? 0.13;
      const pair = sampleTrailPose(startT, 0);
      const lateralShift =
        latest.dialogueIndex === 0 ? -0.26 : latest.dialogueIndex === 1 ? 0.28 : 0;
      const dist = latest.dialogueIndex === 2 ? 3.55 : 3.82;
      const gx = pair.position[0] - pair.tangent[0] * dist + pair.right[0] * (lateralShift * 0.65);
      const gy = 1.78;
      const gz = pair.position[2] - pair.tangent[2] * dist + pair.right[2] * (lateralShift * 0.65);
      const tx = pair.position[0] + pair.right[0] * (lateralShift * 0.45);
      const ty = 0.88;
      const tz = pair.position[2] + pair.right[2] * (lateralShift * 0.45);

      if (latest.capabilities.prefersReducedMotion) {
        camera.position.set(gx, gy, gz);
        controls.target.set(tx, ty, tz);
        controls.update();
        return;
      }

      const tl = gsap.timeline({ defaults: { duration: 1.05, ease: 'power2.inOut' } });
      tl.to(camera.position, { x: gx, y: gy, z: gz }, 0).to(
        controls.target,
        { x: tx, y: ty, z: tz, onUpdate: () => controls.update() },
        0,
      );
      tweenRef.current = tl;
      return () => {
        tl.kill();
      };
    }

    // ── Chapter 4: Wide colorful framing of The Magical Fun Zone clearing ──
    if (funZone.active) {
      const clearing = sampleTrailPose(0.51, -4.4);
      const gx = clearing.position[0] + clearing.right[0] * 4.8 - clearing.tangent[0] * 4.2;
      const gy = 3.15;
      const gz = clearing.position[2] + clearing.right[2] * 4.8 - clearing.tangent[2] * 4.2;
      const tx = clearing.position[0];
      const ty = 1.45;
      const tz = clearing.position[2];

      if (latest.capabilities.prefersReducedMotion) {
        camera.position.set(gx, gy, gz);
        controls.target.set(tx, ty, tz);
        controls.update();
        return;
      }

      const tl = gsap.timeline({ defaults: { duration: 1.4, ease: 'power3.inOut' } });
      tl.to(camera.position, { x: gx, y: gy, z: gz }, 0).to(
        controls.target,
        { x: tx, y: ty, z: tz, onUpdate: () => controls.update() },
        0,
      );
      tweenRef.current = tl;
      return () => {
        tl.kill();
      };
    }

    // ── Chapter 5: Majestic framing of The Wishing Tree & 5 wish lights ───
    if (wishingTree.active) {
      const tree = sampleTrailPose(0.75, 4.9);
      const isLit = wishingTree.treeLit || wishingTree.phase === 'dialogue';
      const distBack = isLit ? 9.6 : 8.4;
      const gx = tree.position[0] - tree.right[0] * 4.2 - tree.tangent[0] * distBack;
      const gy = isLit ? 3.5 : 3.0;
      const gz = tree.position[2] - tree.right[2] * 4.2 - tree.tangent[2] * distBack;
      const tx = tree.position[0] - tree.right[0] * 0.4;
      const ty = isLit ? 3.4 : 2.65;
      const tz = tree.position[2];

      if (latest.capabilities.prefersReducedMotion) {
        camera.position.set(gx, gy, gz);
        controls.target.set(tx, ty, tz);
        controls.update();
        return;
      }

      const tl = gsap.timeline({ defaults: { duration: 1.5, ease: 'power3.inOut' } });
      tl.to(camera.position, { x: gx, y: gy, z: gz }, 0).to(
        controls.target,
        { x: tx, y: ty, z: tz, onUpdate: () => controls.update() },
        0,
      );
      tweenRef.current = tl;
      return () => {
        tl.kill();
      };
    }

    // ── Chapter 7: Hilltop Viewpoint overlooking mirror pond & fireworks ──
    if (
      finale.active &&
      (finale.phase === 'countdown' || finale.phase === 'fireworks' || finale.phase === 'letter')
    ) {
      const hilltop = sampleTrailPose(0.952, 0);
      const isLetter = finale.phase === 'letter' && finale.letterVisible;
      const gx = hilltop.position[0] - hilltop.tangent[0] * (isLetter ? 7.6 : 8.4) + hilltop.right[0] * 0.8;
      const gy = isLetter ? 2.5 : 2.35;
      const gz = hilltop.position[2] - hilltop.tangent[2] * (isLetter ? 7.6 : 8.4) + hilltop.right[2] * 0.8;
      const tx = hilltop.position[0] + hilltop.tangent[0] * 8.0;
      const ty = isLetter ? 4.8 : 5.4;
      const tz = hilltop.position[2] + hilltop.tangent[2] * 8.0;

      if (latest.capabilities.prefersReducedMotion) {
        camera.position.set(gx, gy, gz);
        controls.target.set(tx, ty, tz);
        controls.update();
        return;
      }

      const tl = gsap.timeline({ defaults: { duration: 1.85, ease: 'power3.inOut' } });
      tl.to(camera.position, { x: gx, y: gy, z: gz }, 0).to(
        controls.target,
        { x: tx, y: ty, z: tz, onUpdate: () => controls.update() },
        0,
      );
      tweenRef.current = tl;
      return () => {
        tl.kill();
      };
    }

    // ── Main Journey: Jump-free preset & tracking transitions ─────────────
    const chapter = EXPERIENCE_CONFIG.chapters[latest.activeChapterIndex];
    const shot = storyPathSystem.computeCameraShot(
      latest.cameraPreset,
      latest.progress,
      chapter,
      latest.customCameraFocus,
    );

    const [gx, gy, gz] = shot.position;
    const [tx, ty, tz] = shot.target;

    // Snap only on the very first mount or when the user prefers reduced motion
    if (!hasInitializedRef.current || latest.capabilities.prefersReducedMotion) {
      hasInitializedRef.current = true;
      camera.position.set(gx, gy, gz);
      controls.target.set(tx, ty, tz);
      controls.update();
      return;
    }

    const duration =
      latest.cameraPreset === 'overview' || latest.cameraPreset === 'focus' ? 1.5 : 1.25;

    // Tween directly from current live camera.position & controls.target (zero jumps)
    const tl = gsap.timeline({
      defaults: { duration, ease: 'power3.inOut' },
    });

    tl.to(
      camera.position,
      {
        x: gx,
        y: gy,
        z: gz,
      },
      0,
    ).to(
      controls.target,
      {
        x: tx,
        y: ty,
        z: tz,
        onUpdate: () => controls.update(),
      },
      0,
    );

    tweenRef.current = tl;
    return () => {
      tl.kill();
    };
  }, [
    state.storyPhase,
    state.dialogueIndex,
    state.cameraTransitionId,
    state.cameraPreset,
    funZone.active,
    wishingTree.active,
    wishingTree.treeLit,
    finale.active,
    finale.phase,
    finale.letterVisible,
    camera,
  ]);

  // Arc-length automated walking, gentle station deceleration, arrival triggers & smooth camera follow
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    characterAnimationController.tick(dt);
    const current = experienceController.getState();

    if (current.mode === 'playing') {
      const prevT = current.progress;

      // Gently slow pace during the final ~2.4m before an unvisited station
      let speedFactor = 1;
      for (const wp of storyPathSystem.waypoints) {
        if (!wp.pauseOnArrival) continue;
        if (current.arrival.visitedIndices.includes(wp.index)) continue;
        if (wp.t > prevT) {
          const distMeters = (wp.t - prevT) * storyPathSystem.totalLengthMeters;
          if (distMeters < 2.4) {
            speedFactor = THREE.MathUtils.clamp(distMeters / 2.4, 0.42, 1);
          }
          break;
        }
      }

      const nextT = storyPathSystem.advanceByDistance(
        prevT,
        current.walkSpeedMps * speedFactor * dt,
      );

      // Deterministic crossing detection guarantees memory stops are never skipped
      const crossed = storyPathSystem.findCrossedWaypoint(
        prevT,
        nextT,
        current.arrival.visitedIndices,
      );

      if (crossed) {
        experienceController.triggerArrivalEvent(crossed.index);
      } else {
        experienceController.setProgress(nextT, true);
      }
    }

    const controls = controlsRef.current;
    if (
      controls &&
      current.mode === 'playing' &&
      TRACKING_SHOTS.has(current.cameraPreset) &&
      !isManualDraggingRef.current &&
      !tweenRef.current?.isActive()
    ) {
      const activeChapter = EXPERIENCE_CONFIG.chapters[current.activeChapterIndex];
      const shot = storyPathSystem.computeCameraShot(
        current.cameraPreset,
        current.progress,
        activeChapter,
        current.customCameraFocus,
      );

      _camGoal.set(shot.position[0], shot.position[1], shot.position[2]);
      _targetVec.set(shot.target[0], shot.target[1], shot.target[2]);

      const posLambda = current.cameraPreset === 'closeup' ? 4.4 : 3.2;
      const targetLambda = current.cameraPreset === 'closeup' ? 5.2 : 4.0;

      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, posLambda, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, posLambda, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, posLambda, dt);
      controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetVec.x, targetLambda, dt);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetVec.y, targetLambda, dt);
      controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetVec.z, targetLambda, dt);
      controls.update();
    }
  });

  useEffect(() => () => killActiveTween(), []);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping={!state.capabilities.isSoftwareGl}
      dampingFactor={0.07}
      minDistance={2.8}
      maxDistance={46}
      maxPolarAngle={Math.PI * 0.475}
      minPolarAngle={0.18}
      onStart={() => {
        isManualDraggingRef.current = true;
        killActiveTween();
      }}
      onEnd={() => {
        isManualDraggingRef.current = false;
      }}
    />
  );
}
