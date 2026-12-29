import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import { useExperienceState } from '../../../controller/useExperience';
import { sampleTrailPose } from '../../../utils/splinePath';
import {
  GlowingFlowerCluster,
  HangingLanternPost,
  MossyBoulder,
  VolumetricLightBeam,
} from '../ForestProps';
import { StylizedTree } from '../StylizedTree';

interface ZoneProps {
  beamOpacity: number;
}

const PORTAL_SPARK_COUNT = 16;

/**
 * Multi-part carved wooden door leaf pivoted at its outer hinge edge (x = 0).
 * Assembles dark walnut planks, beveled cross rails, a frosted glowing lantern
 * window pane, wrought-iron strap hinges, and a brass ring handle.
 */
function EnchantedDoorLeaf({ side }: { side: 'left' | 'right' }) {
  const dir = side === 'left' ? 1 : -1; // Extends inward toward doorway center
  const leafWidth = 1.44;
  const leafHeight = 3.46;
  const centerX = dir * (leafWidth * 0.5);
  const handleX = dir * (leafWidth - 0.24);
  const hingeX = dir * 0.34;

  return (
    <group name={`enchanted-door-leaf-${side}`}>
      {/* Primary thick dark-walnut door body */}
      <mesh position={[centerX, leafHeight * 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[leafWidth, leafHeight, 0.14]} />
        <meshStandardMaterial color="#3c261b" roughness={0.86} metalness={0.04} />
      </mesh>

      {/* Recessed decorative vertical plank grooves (both sides) */}
      {[-0.4, 0, 0.4].map((offset, idx) => (
        <mesh key={idx} position={[centerX + offset, leafHeight * 0.5, 0]}>
          <boxGeometry args={[0.045, leafHeight - 0.28, 0.165]} />
          <meshStandardMaterial color="#271810" roughness={0.94} metalness={0.02} />
        </mesh>
      ))}

      {/* Horizontal beveled framing rails */}
      {[0.24, 1.56, 3.24].map((ry, idx) => (
        <mesh key={idx} position={[centerX, ry, 0]} castShadow>
          <boxGeometry args={[leafWidth + 0.02, 0.18, 0.19]} />
          <meshStandardMaterial color="#4e3325" roughness={0.78} metalness={0.06} />
        </mesh>
      ))}

      {/* Lower diagonal timber cross brace */}
      <mesh position={[centerX, 0.9, 0]} rotation={[0, 0, dir * 0.62]}>
        <boxGeometry args={[0.14, 1.45, 0.175]} />
        <meshStandardMaterial color="#4a3022" roughness={0.82} metalness={0.05} />
      </mesh>

      {/* Glowing arched upper lantern window pane (visible inside & out) */}
      <group position={[centerX, 2.38, 0]}>
        <mesh>
          <boxGeometry args={[0.74, 0.92, 0.175]} />
          <meshStandardMaterial color="#2c1b12" roughness={0.7} metalness={0.18} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.56, 0.74, 0.195]} />
          <meshStandardMaterial
            color="#ffeec7"
            emissive="#f4b357"
            emissiveIntensity={1.55}
            roughness={0.22}
          />
        </mesh>
        {/* Brass lattice cross bars */}
        <mesh>
          <boxGeometry args={[0.58, 0.04, 0.21]} />
          <meshStandardMaterial color="#c99a56" roughness={0.28} metalness={0.88} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.04, 0.76, 0.21]} />
          <meshStandardMaterial color="#c99a56" roughness={0.28} metalness={0.88} />
        </mesh>
      </group>

      {/* Forged wrought-iron strap hinges */}
      {[0.64, 2.86].map((hy, idx) => (
        <mesh key={idx} position={[hingeX, hy, 0]}>
          <boxGeometry args={[0.66, 0.09, 0.2]} />
          <meshStandardMaterial color="#242934" roughness={0.34} metalness={0.84} />
        </mesh>
      ))}

      {/* Brass knocker backplates & rings (exterior -Z and interior +Z faces) */}
      {[-0.105, 0.105].map((zOff, idx) => (
        <group key={idx} position={[handleX, 1.48, zOff]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.11, 0.11, 0.03, 16]} />
            <meshStandardMaterial color="#c99a56" roughness={0.25} metalness={0.92} />
          </mesh>
          <mesh position={[0, -0.09, zOff < 0 ? -0.035 : 0.035]}>
            <torusGeometry args={[0.09, 0.018, 10, 20]} />
            <meshStandardMaterial color="#e0b36a" roughness={0.22} metalness={0.94} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * Zone 01: Forest Entrance (arch at t = 0.08, trailhead characters inside at t = 0.13)
 * Grand carved timber-and-stone archway with animated hinged wooden double doors,
 * hanging golden lanterns, mossy boulders, glowing flowers, portal sparks, and
 * soft volumetric light shafts welcoming Aswathy into the enchanted forest.
 */
export function ForestEntrance({ beamOpacity }: ZoneProps) {
  const { storyPhase, capabilities } = useExperienceState();
  const archPose = sampleTrailPose(0.08, 0);
  const leftPost = sampleTrailPose(0.03, -2.55);
  const rightPost = sampleTrailPose(0.03, 2.55);

  const leftLeafRef = useRef<THREE.Group>(null);
  const rightLeafRef = useRef<THREE.Group>(null);
  const portalGlowMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const sparksRef = useRef<THREE.Group>(null);

  const doorsShouldOpen = storyPhase !== 'chapter1-invitation';

  const sparkSeeds = useMemo(
    () =>
      Array.from({ length: PORTAL_SPARK_COUNT }, (_, i) => ({
        x: ((i % 8) - 3.5) * 0.62,
        yBase: 0.4 + Math.floor(i / 8) * 1.45,
        z: -0.45 - (i % 3) * 0.35,
        speed: 0.45 + (i % 5) * 0.12,
        phase: i * 0.72,
      })),
    [],
  );

  // Smooth GSAP wooden entrance door opening & interior warm light bloom
  useEffect(() => {
    const leftLeaf = leftLeafRef.current;
    const rightLeaf = rightLeafRef.current;
    const glowMat = portalGlowMatRef.current;
    if (!leftLeaf || !rightLeaf) return;

    const targetLeftYaw = doorsShouldOpen ? -Math.PI * 0.62 : 0;
    const targetRightYaw = doorsShouldOpen ? Math.PI * 0.62 : 0;
    const targetGlow = doorsShouldOpen ? 0.34 : 0.08;

    gsap.killTweensOf([leftLeaf.rotation, rightLeaf.rotation]);
    if (glowMat) gsap.killTweensOf(glowMat);

    if (capabilities.prefersReducedMotion) {
      leftLeaf.rotation.y = targetLeftYaw;
      rightLeaf.rotation.y = targetRightYaw;
      if (glowMat) glowMat.opacity = targetGlow;
      return;
    }

    const dur = doorsShouldOpen ? 2.05 : 0.9;
    gsap.to(leftLeaf.rotation, {
      y: targetLeftYaw,
      duration: dur,
      ease: 'power3.inOut',
    });
    gsap.to(rightLeaf.rotation, {
      y: targetRightYaw,
      duration: dur,
      ease: 'power3.inOut',
    });
    if (glowMat) {
      gsap.to(glowMat, {
        opacity: targetGlow,
        duration: dur * 0.85,
        ease: 'power2.out',
      });
    }
  }, [doorsShouldOpen, capabilities.prefersReducedMotion]);

  // Subtle rising floating particles framing the wooden doorway
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (!sparksRef.current) return;
    sparksRef.current.children.forEach((child, i) => {
      const s = sparkSeeds[i];
      if (!s) return;
      const y = (s.yBase + t * s.speed) % 3.8 + 0.3;
      const driftX = Math.sin(t * 0.9 + s.phase) * 0.16;
      child.position.set(s.x + driftX, y, s.z);
      const scale = 0.65 + Math.sin(t * 2.4 + s.phase) * 0.35;
      child.scale.setScalar(scale);
    });
  });

  return (
    <group name="zone-forest-entrance">
      {/* Ground warm entrance pool */}
      <mesh position={[archPose.position[0], 0.04, archPose.position[2]]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[5.0, 32]} />
        <meshBasicMaterial color="#f0b35e" transparent opacity={0.09} depthWrite={false} />
      </mesh>

      {/* Main carved timber & stone archway housing the enchanted wooden doors */}
      <group position={archPose.position} rotation={[0, archPose.rotationY, 0]}>
        {/* Left & right stone plinth bases + timber pillars */}
        {[-2.45, 2.45].map((x, i) => (
          <group key={i} position={[x, 0, 0]}>
            <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.88, 0.7, 0.88]} />
              <meshStandardMaterial color="#343c4d" roughness={0.92} metalness={0.04} />
            </mesh>
            <mesh position={[0, 2.55, 0]} castShadow>
              <cylinderGeometry args={[0.21, 0.28, 3.85, 8]} />
              <meshStandardMaterial color="#3e2d24" roughness={0.9} />
            </mesh>
            <mesh position={[0, 3.75, 0]}>
              <cylinderGeometry args={[0.25, 0.23, 0.14, 8]} />
              <meshStandardMaterial color="#c99a56" roughness={0.3} metalness={0.88} />
            </mesh>
          </group>
        ))}

        {/* Flanking stone-and-timber door surround panels sealing the arch width */}
        {[-1.92, 1.92].map((sx, idx) => (
          <mesh key={idx} position={[sx, 1.78, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.92, 3.56, 0.28]} />
            <meshStandardMaterial color="#2e3546" roughness={0.9} metalness={0.06} />
          </mesh>
        ))}

        {/* Doorway inner jamb posts */}
        {[-1.48, 1.48].map((jx, idx) => (
          <mesh key={idx} position={[jx, 1.78, 0]} castShadow>
            <boxGeometry args={[0.16, 3.56, 0.34]} />
            <meshStandardMaterial color="#4a3326" roughness={0.84} metalness={0.06} />
          </mesh>
        ))}

        {/* Overhead timber transom sealing gap beneath curved arch */}
        <mesh position={[0, 3.82, 0]} castShadow>
          <boxGeometry args={[4.4, 0.76, 0.26]} />
          <meshStandardMaterial color="#38261c" roughness={0.86} metalness={0.04} />
        </mesh>

        {/* Warm brass threshold plaque centered above the wooden double door */}
        <mesh position={[0, 3.82, -0.15]}>
          <boxGeometry args={[1.5, 0.26, 0.04]} />
          <meshStandardMaterial
            color="#c99a56"
            emissive="#e0a44d"
            emissiveIntensity={0.35}
            roughness={0.28}
            metalness={0.9}
          />
        </mesh>

        {/* Stone threshold step grounded flush on trail */}
        <mesh position={[0, 0.06, 0]} receiveShadow>
          <boxGeometry args={[3.4, 0.12, 0.92]} />
          <meshStandardMaterial color="#3b4354" roughness={0.9} metalness={0.05} />
        </mesh>

        {/* Warm interior portal light plane revealed as doors swing open */}
        <mesh position={[0, 1.78, 0.12]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[2.9, 3.45]} />
          <meshBasicMaterial
            ref={portalGlowMatRef}
            color="#ffd894"
            transparent
            opacity={0.08}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Animated Hinged Left Wooden Door Leaf */}
        <group ref={leftLeafRef} position={[-1.45, 0.06, 0]}>
          <EnchantedDoorLeaf side="left" />
        </group>

        {/* Animated Hinged Right Wooden Door Leaf */}
        <group ref={rightLeafRef} position={[1.45, 0.06, 0]}>
          <EnchantedDoorLeaf side="right" />
        </group>

        {/* Curved upper arch beam */}
        <mesh position={[0, 4.15, 0]} castShadow>
          <torusGeometry args={[2.45, 0.18, 8, 28, Math.PI]} />
          <meshStandardMaterial color="#3e2d24" roughness={0.88} />
        </mesh>

        {/* Cross lintel */}
        <mesh position={[0, 4.35, 0]} castShadow>
          <boxGeometry args={[5.9, 0.18, 0.4]} />
          <meshStandardMaterial color="#4a352a" roughness={0.86} />
        </mesh>

        {/* Brass crown crest */}
        <mesh position={[0, 4.55, 0]}>
          <boxGeometry args={[2.6, 0.08, 0.22]} />
          <meshStandardMaterial color="#c99a56" roughness={0.28} metalness={0.9} />
        </mesh>

        {/* Hanging glowing lanterns flanking the door */}
        {[-1.92, 1.92].map((lx, idx) => (
          <group key={idx} position={[lx, 4.15, -0.42]}>
            <mesh position={[0, -0.42, 0]}>
              <cylinderGeometry args={[0.015, 0.015, 0.85, 6]} />
              <meshStandardMaterial color="#8f7245" roughness={0.35} metalness={0.85} />
            </mesh>
            <mesh position={[0, -0.96, 0]}>
              <cylinderGeometry args={[0.16, 0.12, 0.38, 6]} />
              <meshStandardMaterial
                color="#fff0cc"
                emissive="#f4b65f"
                emissiveIntensity={2.15}
                roughness={0.22}
              />
            </mesh>
            <mesh position={[0, -0.96, 0]}>
              <sphereGeometry args={[0.58, 12, 12]} />
              <meshBasicMaterial
                color="#f4b65f"
                transparent
                opacity={0.16}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </mesh>
          </group>
        ))}

        {/* Drifting golden floating particles framing the wooden doorway */}
        <group ref={sparksRef}>
          {sparkSeeds.map((_, i) => (
            <mesh key={i}>
              <sphereGeometry args={[0.036, 8, 8]} />
              <meshBasicMaterial
                color={i % 2 === 0 ? '#ffe7b3' : '#f4b65f'}
                transparent
                opacity={0.85}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </mesh>
          ))}
        </group>
      </group>

      {/* Framing guardian lanterns */}
      <HangingLanternPost position={leftPost.position} rotationY={leftPost.rotationY + Math.PI * 0.5} />
      <HangingLanternPost position={rightPost.position} rotationY={rightPost.rotationY - Math.PI * 0.5} />

      {/* Framing stylized trees */}
      <StylizedTree position={[-5.4, 0, 12.2]} scale={1.15} rotationY={0.4} foliageColor="#1e3c46" foliageHighlight="#2e565e" />
      <StylizedTree position={[5.8, 0, 11.4]} scale={1.22} rotationY={2.1} foliageColor="#224148" foliageHighlight="#346060" />

      {/* Mossy welcome boulders & glowing flowers */}
      <MossyBoulder position={[-3.4, 0, 13.6]} scale={0.9} rotationY={0.5} />
      <MossyBoulder position={[3.6, 0, 13.2]} scale={1.05} rotationY={1.8} />
      <GlowingFlowerCluster position={[-2.9, 0, 12.1]} color="#a4e3ff" scale={1.1} />
      <GlowingFlowerCluster position={[3.1, 0, 11.7]} color="#ffd599" scale={1.05} />
      <GlowingFlowerCluster position={[-3.2, 0, 9.6]} color="#cbb5ff" scale={0.95} />

      {/* Soft overhead volumetric light shaft welcoming travelers */}
      <VolumetricLightBeam
        position={[archPose.position[0] - 0.8, 7.2, archPose.position[2] - 0.6]}
        color="#ffe2b5"
        opacity={beamOpacity * 1.15}
        topRadius={0.85}
        bottomRadius={4.1}
        height={15}
      />

      {/* Entrance warm accent point light (1 of 3 total budgeted dynamic point lights) */}
      <pointLight
        position={[archPose.position[0], 3.2, archPose.position[2] - 0.9]}
        color="#ffbe6e"
        intensity={doorsShouldOpen ? 12 : 9.5}
        distance={16}
        decay={2}
      />
    </group>
  );
}
