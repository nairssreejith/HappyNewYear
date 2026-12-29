import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import { useCharacterAnimationState } from '../../controller/useExperience';
import type { ActorRuntimeState, CharacterAnimationState, CharacterId } from '../../types/experience';

interface CharacterSprite25DProps {
  id: CharacterId;
  displayName: string;
  imageSrc: string;
  runtime: ActorRuntimeState;
  /** Real-world standing height in meters (preserves exact 1024:1536 PNG aspect ratio) */
  targetHeightMeters: number;
  /** Horizontal center normalization derived from the PNG alpha bounding box */
  centerOffsetFractionX: number;
  /** Subtle ambient lighting tint matching the surrounding enchanted forest mood */
  ambientTintHex?: string;
  /** Phase offset so Sreejith & Aswathy step and breathe naturally out of strict lockstep */
  phaseOffset?: number;
  /** Optional subtle footstep audio callback triggered on each walking stride contact */
  onFootstep?: () => void;
  onReady?: () => void;
}

const SPRITE_ASPECT = 1024 / 1536; // Exact 2:3 ratio of both approved PNG cutouts
const _tmpColor = new THREE.Color();
const _neutralWhite = new THREE.Color('#ffffff');

/**
 * Reusable 2.5D animated sprite renderer for the approved transparent cartoon
 * character PNGs (`sreejith.png` and `aswathy.png`).
 *
 * - Never modifies, crops, stretches, or alters the original character image.
 * - Uses yaw-only camera billboarding with alpha-tested depth write so characters
 *   stand crisply inside the 3D scene with natural perspective scaling and occlusion.
 * - Drives all 8 animation states (IDLE, WALKING, WAVING, LOOKING_AROUND, LAUGHING,
 *   POINTING, CELEBRATING, SURPRISED + turnTowardPartner) via pausable/resumable
 *   GSAP timelines combined with alternating twin footstep contact shadows.
 */
export function CharacterSprite25D({
  id,
  displayName,
  imageSrc,
  runtime,
  targetHeightMeters,
  centerOffsetFractionX,
  ambientTintHex = '#f5eee4',
  phaseOffset = 0,
  onFootstep,
  onReady,
}: CharacterSprite25DProps) {
  const { camera, gl } = useThree();
  const animSnapshot = useCharacterAnimationState();
  const channel = animSnapshot.channels[id];

  const rootRef = useRef<THREE.Group>(null);
  const billboardRef = useRef<THREE.Group>(null);
  const spritePivotRef = useRef<THREE.Group>(null);
  const leftShadowRef = useRef<THREE.Mesh>(null);
  const rightShadowRef = useRef<THREE.Mesh>(null);
  const leftStepRingRef = useRef<THREE.Mesh>(null);
  const rightStepRingRef = useRef<THREE.Mesh>(null);
  const mainShadowRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.MeshBasicMaterial>(null);

  const textureRef = useRef<THREE.Texture | null>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const onFootstepRef = useRef(onFootstep);
  const onReadyRef = useRef(onReady);
  onFootstepRef.current = onFootstep;
  onReadyRef.current = onReady;

  // Step ring pulse timers (zero-GC animation state for subtle trail dust/glow rings)
  const stepPulseRef = useRef({
    left: 0,
    right: 0,
  });

  // Smoothed side-turn state so turning toward memories / back to front feels fluid
  const turnRef = useRef({
    yaw: 0,
    pitch: 0,
    shiftX: 0,
    leanZ: 0,
  });

  // Mutable animation offset state driven smoothly by GSAP timelines (zero React re-renders)
  const motionRef = useRef({
    y: 0,
    x: 0,
    rotX: 0,
    rotY: 0,
    rotZ: 0,
    scaleX: 1,
    scaleY: 1,
    stepBias: 0, // -1 left foot planted/forward, +1 right foot planted/forward
    shadowScale: 1,
  });

  // Smooth world position ref so transitions never flicker or pop
  const worldPosRef = useRef({
    x: runtime.position[0],
    y: runtime.position[1],
    z: runtime.position[2],
  });

  const planeHeight = targetHeightMeters;
  const planeWidth = planeHeight * SPRITE_ASPECT;
  const localShiftX = centerOffsetFractionX * planeWidth;

  // Pre-build high-quality transparent texture from the exact approved PNG
  const texture = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const tex = loader.load(
      imageSrc,
      () => {
        tex.needsUpdate = true;
        onReadyRef.current?.();
      },
    );
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = Math.min(8, gl.capabilities?.getMaxAnisotropy?.() ?? 4);
    tex.generateMipmaps = true;
    textureRef.current = tex;
    return tex;
  }, [imageSrc, gl]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  // Build reusable GSAP timeline whenever the character's animation state changes
  useEffect(() => {
    const active: CharacterAnimationState = channel.activeState;
    const m = motionRef.current;

    timelineRef.current?.kill();
    timelineRef.current = null;

    // Reset gentle baseline smoothly before launching the next loop/pose
    gsap.to(m, {
      x: 0,
      y: 0,
      rotX: 0,
      rotY: 0,
      rotZ: 0,
      scaleX: 1,
      scaleY: 1,
      stepBias: 0,
      shadowScale: 1,
      duration: 0.24,
      ease: 'power2.out',
      overwrite: 'auto',
    });

    const tl = gsap.timeline({ repeat: -1, delay: phaseOffset * 0.16 });

    switch (active) {
      case 'walk': {
        // Natural front-facing human walking cycle:
        // - Double-rise vertical bob (passing pose peak -> cushioned heel-plant contact)
        // - Smooth lateral hip weight-shift over the planted leg
        // - Alternating torso/shoulder 3D perspective twist (rotY) simulating each leg stepping forward
        // - Slight forward momentum pitch (rotX) & subtle squash-and-stretch
        // - Alternating twin footstep shadows & soft trail step rings synced to footsteps
        const cadenceScale = id === 'aswathy' ? 1.07 : 1.0;
        const speed = Math.max(0.55, channel.playbackSpeed) * cadenceScale;
        const half = 0.36 / speed;
        const liftY = id === 'aswathy' ? 0.076 : 0.068;
        const swayX = id === 'aswathy' ? 0.056 : 0.05;
        const rollZ = id === 'aswathy' ? 0.052 : 0.044;
        const twistY = id === 'aswathy' ? 0.165 : 0.145;

        // Step 1: Left foot swings forward & plants -> body shifts left, torso twists right-shoulder back
        tl.call(
          () => {
            stepPulseRef.current.left = 1;
            onFootstepRef.current?.();
          },
          [],
          0.01,
        )
          // Contact / cushion dip on left foot
          .to(m, {
            y: 0.0,
            x: -swayX * 0.72,
            rotX: 0.036,
            rotY: twistY,
            rotZ: rollZ * 0.75,
            scaleX: 1.022,
            scaleY: 0.974,
            stepBias: -1,
            shadowScale: 1.08,
            duration: half * 0.24,
            ease: 'power1.out',
          })
          // Passing rise over left leg
          .to(m, {
            y: liftY,
            x: -swayX,
            rotX: 0.052,
            rotY: twistY * 0.48,
            rotZ: rollZ,
            scaleX: 0.982,
            scaleY: 1.028,
            stepBias: -0.55,
            shadowScale: 0.84,
            duration: half * 0.38,
            ease: 'sine.out',
          })
          // Smooth drop / push-off toward right foot
          .to(m, {
            y: 0.016,
            x: -swayX * 0.25,
            rotX: 0.042,
            rotY: -twistY * 0.28,
            rotZ: rollZ * 0.2,
            scaleX: 1.006,
            scaleY: 0.996,
            stepBias: 0.15,
            shadowScale: 0.98,
            duration: half * 0.38,
            ease: 'sine.in',
          })
          // Step 2: Right foot swings forward & plants -> body shifts right, torso twists left-shoulder back
          .call(
            () => {
              stepPulseRef.current.right = 1;
              onFootstepRef.current?.();
            },
            [],
            half + 0.01,
          )
          // Contact / cushion dip on right foot
          .to(m, {
            y: 0.0,
            x: swayX * 0.72,
            rotX: 0.036,
            rotY: -twistY,
            rotZ: -rollZ * 0.75,
            scaleX: 1.022,
            scaleY: 0.974,
            stepBias: 1,
            shadowScale: 1.08,
            duration: half * 0.24,
            ease: 'power1.out',
          })
          // Passing rise over right leg
          .to(m, {
            y: liftY,
            x: swayX,
            rotX: 0.052,
            rotY: -twistY * 0.48,
            rotZ: -rollZ,
            scaleX: 0.982,
            scaleY: 1.028,
            stepBias: 0.55,
            shadowScale: 0.84,
            duration: half * 0.38,
            ease: 'sine.out',
          })
          // Smooth drop / push-off back toward left foot
          .to(m, {
            y: 0.016,
            x: swayX * 0.25,
            rotX: 0.042,
            rotY: twistY * 0.28,
            rotZ: -rollZ * 0.2,
            scaleX: 1.006,
            scaleY: 0.996,
            stepBias: -0.15,
            shadowScale: 0.98,
            duration: half * 0.38,
            ease: 'sine.in',
          });
        break;
      }

      case 'wave': {
        // Warm greeting sway + cheerful small hop
        tl.to(m, {
          y: 0.045,
          rotZ: 0.055,
          scaleY: 1.02,
          scaleX: 0.99,
          shadowScale: 0.92,
          duration: 0.34,
          ease: 'sine.out',
        })
          .to(m, {
            y: 0.015,
            rotZ: -0.055,
            scaleY: 0.995,
            scaleX: 1.008,
            shadowScale: 0.98,
            duration: 0.42,
            ease: 'sine.inOut',
          })
          .to(m, {
            y: 0,
            rotZ: 0,
            scaleY: 1,
            scaleX: 1,
            shadowScale: 1,
            duration: 0.32,
            ease: 'sine.in',
          });
        break;
      }

      case 'lookAround': {
        // Gentle curious left/right glance lean
        tl.to(m, {
          x: -0.045,
          rotZ: 0.038,
          y: 0.02,
          duration: 0.72,
          ease: 'sine.inOut',
        })
          .to(m, {
            x: 0.045,
            rotZ: -0.038,
            y: 0.025,
            duration: 0.95,
            ease: 'sine.inOut',
          })
          .to(m, {
            x: 0,
            rotZ: 0,
            y: 0,
            duration: 0.65,
            ease: 'sine.inOut',
          });
        break;
      }

      case 'laugh': {
        // Playful chuckle double-bounces
        tl.to(m, { y: 0.065, rotZ: 0.036, scaleY: 1.028, scaleX: 0.985, shadowScale: 0.89, duration: 0.16, ease: 'power1.out' })
          .to(m, { y: 0, rotZ: -0.025, scaleY: 0.982, scaleX: 1.015, shadowScale: 1.04, duration: 0.16, ease: 'power1.in' })
          .to(m, { y: 0.055, rotZ: -0.032, scaleY: 1.022, scaleX: 0.988, shadowScale: 0.9, duration: 0.16, ease: 'power1.out' })
          .to(m, { y: 0, rotZ: 0, scaleY: 1, scaleX: 1, shadowScale: 1, duration: 0.24, ease: 'sine.out' })
          .to(m, { y: 0, duration: 0.35 });
        break;
      }

      case 'point': {
        // Presentational lean toward the memory station / star / partner
        const dir = id === 'sreejith' ? 1 : -1;
        tl.to(m, {
          x: dir * 0.045,
          y: 0.035,
          rotZ: -dir * 0.042,
          scaleX: 1.018,
          scaleY: 1.018,
          duration: 0.38,
          ease: 'power2.out',
        }).to(m, {
          x: dir * 0.022,
          y: 0.015,
          rotZ: -dir * 0.02,
          scaleX: 1,
          scaleY: 1,
          duration: 0.85,
          ease: 'sine.inOut',
        });
        break;
      }

      case 'celebrate': {
        // Buoyant joyful celebration jump + happy wiggle
        tl.to(m, { y: 0.0, scaleY: 0.955, scaleX: 1.032, shadowScale: 1.08, duration: 0.12, ease: 'power1.in' })
          .to(m, { y: 0.18, rotZ: 0.05, scaleY: 1.045, scaleX: 0.97, shadowScale: 0.72, duration: 0.28, ease: 'power2.out' })
          .to(m, { y: 0.0, rotZ: -0.025, scaleY: 0.96, scaleX: 1.028, shadowScale: 1.08, duration: 0.25, ease: 'power2.in' })
          .to(m, { y: 0.13, rotZ: -0.05, scaleY: 1.035, scaleX: 0.978, shadowScale: 0.78, duration: 0.24, ease: 'power2.out' })
          .to(m, { y: 0, rotZ: 0, scaleY: 1, scaleX: 1, shadowScale: 1, duration: 0.26, ease: 'bounce.out' })
          .to(m, { y: 0, duration: 0.22 });
        break;
      }

      case 'surprised': {
        // Delighted surprised hop
        tl.to(m, {
          y: 0.11,
          scaleX: 1.038,
          scaleY: 1.042,
          rotZ: id === 'sreejith' ? 0.032 : -0.032,
          shadowScale: 0.8,
          duration: 0.18,
          ease: 'back.out(2.2)',
        })
          .to(m, {
            y: 0.02,
            scaleX: 1.01,
            scaleY: 1.01,
            rotZ: 0,
            shadowScale: 0.96,
            duration: 0.52,
            ease: 'sine.out',
          })
          .to(m, { y: 0, scaleX: 1, scaleY: 1, shadowScale: 1, duration: 0.45 });
        break;
      }

      case 'turnTowardPartner': {
        // Warm lean facing companion
        const leanDir = id === 'sreejith' ? 1 : -1;
        tl.to(m, {
          x: leanDir * 0.05,
          rotZ: -leanDir * 0.035,
          scaleY: 1.014,
          duration: 0.65,
          ease: 'sine.inOut',
        }).to(m, {
          x: leanDir * 0.025,
          rotZ: -leanDir * 0.015,
          scaleY: 1.0,
          duration: 0.9,
          ease: 'sine.inOut',
        });
        break;
      }

      case 'idle':
      default: {
        // Subtle natural breathing & alive stillness
        tl.to(m, {
          scaleY: 1.014,
          scaleX: 0.994,
          y: 0.008,
          rotZ: id === 'sreejith' ? 0.01 : -0.01,
          duration: 1.35,
          ease: 'sine.inOut',
        }).to(m, {
          scaleY: 0.996,
          scaleX: 1.003,
          y: 0,
          rotZ: id === 'sreejith' ? -0.008 : 0.008,
          duration: 1.45,
          ease: 'sine.inOut',
        });
        break;
      }
    }

    if (active === 'walk' && channel.walkPaused) {
      tl.pause();
    }

    timelineRef.current = tl;

    return () => {
      tl.kill();
    };
  }, [channel.activeState, channel.transitionId, channel.playbackSpeed, id, phaseOffset]);

  // Pause or resume the GSAP walking timeline smoothly without resetting stride phase
  useEffect(() => {
    const tl = timelineRef.current;
    if (!tl || channel.activeState !== 'walk') return;
    if (channel.walkPaused) {
      tl.pause();
    } else {
      tl.resume();
    }
  }, [channel.walkPaused, channel.activeState]);

  // Per-frame smooth world tracking, yaw-only camera billboarding, shadow sync & light tinting
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const root = rootRef.current;
    const billboard = billboardRef.current;
    const spritePivot = spritePivotRef.current;
    if (!root || !billboard || !spritePivot) return;

    // 1. Smoothly follow ExperienceController position (prevents abrupt teleports on jumps)
    const pos = worldPosRef.current;
    const dxPos = runtime.position[0] - pos.x;
    const dzPos = runtime.position[2] - pos.z;
    const distSq = dxPos * dxPos + dzPos * dzPos;
    if (distSq > 25) {
      // Far chapter jump: snap cleanly to prevent streaking across forest
      pos.x = runtime.position[0];
      pos.y = runtime.position[1];
      pos.z = runtime.position[2];
    } else {
      pos.x = THREE.MathUtils.damp(pos.x, runtime.position[0], 11, dt);
      pos.y = THREE.MathUtils.damp(pos.y, runtime.position[1], 11, dt);
      pos.z = THREE.MathUtils.damp(pos.z, runtime.position[2], 11, dt);
    }
    root.position.set(pos.x, pos.y, pos.z);

    // 2. Yaw-only camera billboarding keeps feet flush on ground & prevents distortion
    const toCamX = camera.position.x - pos.x;
    const toCamZ = camera.position.z - pos.z;
    billboard.rotation.y = Math.atan2(toCamX, toCamZ);

    // 3. Apply natural walking motion + smooth side turn toward memory / partner
    const m = motionRef.current;
    const isWalkingNow = channel.activeState === 'walk';
    let targetYaw = 0;
    let targetPitch = 0;
    let targetShiftX = 0;
    let targetLeanZ = 0;

    if (!isWalkingNow && channel.lookTarget) {
      const lookX = channel.lookTarget[0] - pos.x;
      const lookZ = channel.lookTarget[2] - pos.z;
      const lookDist = Math.max(0.35, Math.hypot(lookX, lookZ));
      const camRightX = Math.cos(billboard.rotation.y);
      const camRightZ = -Math.sin(billboard.rotation.y);
      const sideNorm = THREE.MathUtils.clamp((lookX * camRightX + lookZ * camRightZ) / lookDist, -1, 1);

      const maxTurn = channel.lookTargetKind === 'photo' ? 0.6 : 0.48; // ~34° toward memory, ~27° toward partner
      targetYaw = sideNorm * maxTurn;
      targetShiftX = sideNorm * (channel.lookTargetKind === 'photo' ? 0.1 : 0.075);
      targetLeanZ = -sideNorm * 0.055;
      targetPitch = channel.lookTargetKind === 'photo' ? 0.045 : 0.022;
    }

    const turn = turnRef.current;
    const turnRate = isWalkingNow ? 6.5 : 5.4;
    turn.yaw = THREE.MathUtils.damp(turn.yaw, targetYaw, turnRate, dt);
    turn.pitch = THREE.MathUtils.damp(turn.pitch, targetPitch, turnRate, dt);
    turn.shiftX = THREE.MathUtils.damp(turn.shiftX, targetShiftX, turnRate, dt);
    turn.leanZ = THREE.MathUtils.damp(turn.leanZ, targetLeanZ, turnRate, dt);

    spritePivot.rotation.order = 'YXZ';
    spritePivot.position.set(m.x + localShiftX + turn.shiftX, m.y, 0);
    spritePivot.rotation.set(m.rotX + turn.pitch, m.rotY + turn.yaw, m.rotZ + turn.leanZ);
    spritePivot.scale.set(m.scaleX, m.scaleY, 1);

    // 4. Subtle ambient lighting tint integration (keeps real PNG faces/colors faithful!)
    if (matRef.current) {
      _tmpColor.set(ambientTintHex).lerp(_neutralWhite, 0.68);
      matRef.current.color.lerp(_tmpColor, 1 - Math.exp(-2.5 * dt));
    }

    // 5. Synchronized alternating footstep contact shadows grounded at y ≈ 0.038
    if (mainShadowRef.current) {
      const s = THREE.MathUtils.clamp(m.shadowScale, 0.68, 1.15);
      mainShadowRef.current.scale.set(s, s * 0.72, 1);
    }
    const isWalking = channel.activeState === 'walk' && !channel.walkPaused;
    if (leftShadowRef.current && rightShadowRef.current) {
      leftShadowRef.current.visible = isWalking;
      rightShadowRef.current.visible = isWalking;
      if (isWalking) {
        // Left planted when stepBias < 0; right planted when stepBias > 0
        const leftPlanted = THREE.MathUtils.clamp(-m.stepBias, 0, 1);
        const rightPlanted = THREE.MathUtils.clamp(m.stepBias, 0, 1);
        const leftScale = 0.6 + leftPlanted * 0.65;
        const rightScale = 0.6 + rightPlanted * 0.65;
        leftShadowRef.current.scale.set(leftScale, leftScale * 0.78, 1);
        rightShadowRef.current.scale.set(rightScale, rightScale * 0.78, 1);
        // Align foot shadows in camera-facing local frame so steps read naturally toward/away
        leftShadowRef.current.position.set(-planeWidth * 0.145, 0.04, -m.stepBias * 0.18);
        rightShadowRef.current.position.set(planeWidth * 0.145, 0.04, m.stepBias * 0.18);
      }
    }

    // 6. Subtle golden trail footstep rings decaying gently on each planted foot contact
    const pulse = stepPulseRef.current;
    if (pulse.left > 0) pulse.left = Math.max(0, pulse.left - dt * 2.2);
    if (pulse.right > 0) pulse.right = Math.max(0, pulse.right - dt * 2.2);

    if (leftStepRingRef.current) {
      const p = pulse.left;
      leftStepRingRef.current.visible = p > 0.01;
      if (p > 0.01) {
        const s = 0.55 + (1 - p) * 1.45;
        leftStepRingRef.current.scale.set(s, s, 1);
        const mat = leftStepRingRef.current.material as THREE.MeshBasicMaterial;
        mat.opacity = p * 0.34;
      }
    }
    if (rightStepRingRef.current) {
      const p = pulse.right;
      rightStepRingRef.current.visible = p > 0.01;
      if (p > 0.01) {
        const s = 0.55 + (1 - p) * 1.45;
        rightStepRingRef.current.scale.set(s, s, 1);
        const mat = rightStepRingRef.current.material as THREE.MeshBasicMaterial;
        mat.opacity = p * 0.34;
      }
    }
  });

  return (
    <group ref={rootRef} name={`character-sprite-${id}`} userData={{ displayName }}>
      {/* Grounded primary contact shadow flush on cobblestone trail */}
      <mesh
        ref={mainShadowRef}
        position={[0, 0.038, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <circleGeometry args={[planeWidth * 0.34, 24]} />
        <meshBasicMaterial
          color="#060912"
          transparent
          opacity={0.42}
          depthWrite={false}
        />
      </mesh>

      {/* Yaw-only camera-facing container holding footsteps & bottom-center grounded sprite */}
      <group ref={billboardRef}>
        {/* Alternating twin footstep contact shadows synced with stride direction */}
        <mesh
          ref={leftShadowRef}
          position={[-planeWidth * 0.145, 0.04, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          visible={false}
        >
          <circleGeometry args={[0.14, 16]} />
          <meshBasicMaterial color="#050810" transparent opacity={0.4} depthWrite={false} />
        </mesh>
        <mesh
          ref={rightShadowRef}
          position={[planeWidth * 0.145, 0.04, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          visible={false}
        >
          <circleGeometry args={[0.14, 16]} />
          <meshBasicMaterial color="#050810" transparent opacity={0.4} depthWrite={false} />
        </mesh>

        {/* Subtle enchanted golden step glow rings pulsing gently when each foot lands */}
        <mesh
          ref={leftStepRingRef}
          position={[-planeWidth * 0.145, 0.044, 0.06]}
          rotation={[-Math.PI / 2, 0, 0]}
          visible={false}
        >
          <ringGeometry args={[0.09, 0.145, 20]} />
          <meshBasicMaterial color="#f5cf8a" transparent opacity={0} depthWrite={false} />
        </mesh>
        <mesh
          ref={rightStepRingRef}
          position={[planeWidth * 0.145, 0.044, 0.06]}
          rotation={[-Math.PI / 2, 0, 0]}
          visible={false}
        >
          <ringGeometry args={[0.09, 0.145, 20]} />
          <meshBasicMaterial color="#f5cf8a" transparent opacity={0} depthWrite={false} />
        </mesh>

        {/* Sprite plane pivoted strictly at bottom-center (y = 0) */}
        <group ref={spritePivotRef}>
          <mesh position={[0, planeHeight * 0.5, 0]} renderOrder={10}>
            <planeGeometry args={[planeWidth, planeHeight]} />
            <meshBasicMaterial
              ref={matRef}
              map={texture}
              transparent
              alphaTest={0.04}
              side={THREE.DoubleSide}
              toneMapped={false}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
}
