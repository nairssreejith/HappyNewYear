import { useEffect, useMemo, useRef, useState } from 'react';
import { Text } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { memoryRegistry } from '../../controller/MemoryRegistry';
import { useMemoryRegistryState } from '../../controller/useExperience';
import type { ChapterConfig } from '../../types/experience';
import { getChapterAnchorPlacement } from '../../utils/splinePath';
import {
  FloatingBook,
  FloatingGoldenLantern,
  GlowingSpiritTree,
  MagicalButterfly,
  SmallTreasureChest,
} from '../environment/TrailMagicProps';

interface MemoryStationProps {
  chapter: ChapterConfig;
  isActive: boolean;
  onSelect: (index: number) => void;
}

const SPARK_COUNT = 12;

/**
 * Animated 3D MemoryStation placed at each story zone along the forest trail.
 *
 * - Reads assigned memories strictly from the centralized `memoryRegistry`.
 * - Each station hosts a visually distinct composite magical object
 *   (floating golden lanterns, glowing tree, magical butterflies, floating books,
 *   or hinged treasure chest) that reacts dynamically when photographs reveal.
 * - Emits a soft expanding floor aura ring, local warm light bloom, and rising
 *   golden spark motes during active reveals.
 */
export function MemoryStation({ chapter, isActive, onSelect }: MemoryStationProps) {
  const [hovered, setHovered] = useState(false);
  const [photoTexture, setPhotoTexture] = useState<THREE.Texture | null>(null);
  const memoryState = useMemoryRegistryState();

  const framePivotRef = useRef<THREE.Group>(null);
  const railMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const haloMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const floorRingRef = useRef<THREE.Mesh>(null);
  const floorRingMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const sparksGroupRef = useRef<THREE.Group>(null);
  const localLightRef = useRef<THREE.PointLight>(null);
  const glowRef = useRef(0);

  const chapterMemories = useMemo(
    () => memoryRegistry.getMemoriesForChapter(chapter.id),
    [chapter.id],
  );
  const isTrailhead = chapterMemories.length === 0;

  const revealedCount = chapterMemories.filter((m) =>
    memoryState.revealedIds.includes(m.id),
  ).length;
  const allChapterRevealed =
    chapterMemories.length > 0 && revealedCount >= chapterMemories.length;

  const isGlowing = memoryState.glowingChapterId === chapter.id;
  const isHot = isGlowing || (isActive && memoryState.revealPhase !== 'idle');

  // Prefer the most recently revealed memory that has a live image
  const displayMemory = useMemo(() => {
    const withSrc = chapterMemories.filter((m) =>
      Boolean(memoryRegistry.getEffectiveImageSrc(m.id)),
    );
    const revealedWithSrc = withSrc.filter((m) => memoryState.revealedIds.includes(m.id));
    return revealedWithSrc[revealedWithSrc.length - 1] ?? withSrc[0] ?? chapterMemories[0] ?? null;
  }, [chapterMemories, memoryState.revealedIds, memoryState.previewUrls]);

  const effectiveSrc = displayMemory ? memoryRegistry.getEffectiveImageSrc(displayMemory.id) : null;
  const loadedRatio = displayMemory
    ? (memoryState.records[displayMemory.id]?.naturalAspectRatio ?? displayMemory.aspectRatioHint)
    : 0.75;

  const placement = useMemo(
    () =>
      getChapterAnchorPlacement(
        chapter.splineProgress,
        chapter.side,
        chapter.lateralOffset,
      ),
    [chapter.side, chapter.lateralOffset, chapter.splineProgress],
  );

  // Fit pedestal plane safely inside a 1.56 x 1.52 m frame while preserving natural aspect ratio
  const frameDims = useMemo(() => {
    const maxW = 1.56;
    const maxH = 1.52;
    const safeRatio = Math.max(0.5, Math.min(2.0, loadedRatio));
    if (safeRatio >= 1) {
      const w = maxW;
      const h = Math.min(maxH, w / safeRatio);
      return { w, h };
    }
    const h = maxH;
    const w = Math.min(maxW, h * safeRatio);
    return { w, h };
  }, [loadedRatio]);

  // Deterministic orbit parameters for rising spark motes
  const sparkSeeds = useMemo(
    () =>
      Array.from({ length: SPARK_COUNT }, (_, i) => ({
        angleOffset: (i / SPARK_COUNT) * Math.PI * 2,
        radius: 0.96 + (i % 3) * 0.22,
        speed: 0.6 + (i % 4) * 0.2,
        yOffset: (i / SPARK_COUNT) * 2.2,
      })),
    [],
  );

  useEffect(() => {
    if (!effectiveSrc) {
      setPhotoTexture(null);
      return;
    }

    let cancelled = false;
    const loader = new THREE.TextureLoader();
    loader.load(
      effectiveSrc,
      (tex) => {
        if (cancelled) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        setPhotoTexture(tex);
        if (displayMemory && tex.image instanceof HTMLImageElement) {
          memoryRegistry.reportImageLoaded(
            displayMemory.id,
            tex.image.naturalWidth,
            tex.image.naturalHeight,
          );
        }
      },
      undefined,
      () => {
        if (!cancelled) {
          setPhotoTexture(null);
          if (displayMemory) memoryRegistry.reportImageError(displayMemory.id);
        }
      },
    );

    return () => {
      cancelled = true;
    };
  }, [effectiveSrc, displayMemory]);

  useEffect(() => () => photoTexture?.dispose(), [photoTexture]);

  useEffect(() => {
    if (!hovered) return;
    document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered]);

  // Per-frame smooth glow intensity, reactive floor ring, light pulse, and orbiting reveal sparks
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const targetGlow = isGlowing ? 1.0 : isActive ? 0.48 : hovered ? 0.35 : 0.1;
    glowRef.current = THREE.MathUtils.damp(glowRef.current, targetGlow, 4.0, dt);

    const pulse = 1 + Math.sin(t * (isGlowing ? 4.0 : 1.7)) * (isGlowing ? 0.22 : 0.08);
    if (railMatRef.current) {
      railMatRef.current.emissiveIntensity = (0.35 + glowRef.current * 2.6) * pulse;
    }
    if (haloMatRef.current) {
      haloMatRef.current.opacity = THREE.MathUtils.clamp(glowRef.current * 0.34 * pulse, 0, 0.42);
    }
    if (localLightRef.current) {
      localLightRef.current.intensity = THREE.MathUtils.clamp(
        0.9 + glowRef.current * 5.2 * pulse,
        0,
        7.5,
      );
    }

    // Reactive ground light ring expands softly during reveal
    if (floorRingRef.current && floorRingMatRef.current) {
      const targetScale = isGlowing ? 1.48 + Math.sin(t * 2.8) * 0.12 : isActive ? 1.05 : 0.85;
      const nextScale = THREE.MathUtils.damp(floorRingRef.current.scale.x, targetScale, 3.4, dt);
      floorRingRef.current.scale.set(nextScale, nextScale, 1);
      floorRingMatRef.current.opacity = THREE.MathUtils.clamp(glowRef.current * 0.55, 0.06, 0.62);
    }

    // Gentle living float & turn on the upper frame when active or glowing
    if (framePivotRef.current) {
      const targetYaw = isGlowing ? Math.sin(t * 0.9) * 0.09 : isActive ? 0.04 : 0;
      const targetLift = isGlowing ? 0.15 + Math.sin(t * 1.9) * 0.035 : isActive ? 0.04 : 0;
      framePivotRef.current.rotation.y = THREE.MathUtils.damp(
        framePivotRef.current.rotation.y,
        targetYaw,
        3.5,
        dt,
      );
      framePivotRef.current.position.y = THREE.MathUtils.damp(
        framePivotRef.current.position.y,
        targetLift,
        3.5,
        dt,
      );
    }

    // Rising orbiting golden spark motes during active/glowing reveal
    if (sparksGroupRef.current) {
      sparksGroupRef.current.visible = glowRef.current > 0.16;
      sparksGroupRef.current.children.forEach((child, i) => {
        const seed = sparkSeeds[i];
        if (!seed) return;
        const angle = seed.angleOffset + t * seed.speed;
        const y = 0.65 + ((seed.yOffset + t * 0.62) % 2.55);
        child.position.set(
          Math.cos(angle) * seed.radius,
          y,
          Math.sin(angle) * (seed.radius * 0.68),
        );
        const s = (0.7 + Math.sin(t * 3.8 + i) * 0.35) * glowRef.current;
        child.scale.setScalar(Math.max(0.01, s));
      });
    }
  });

  const accent = isHot ? '#f6cf93' : isActive ? chapter.accentHex : hovered ? '#f5efe4' : '#7b879e';
  const progressFraction =
    chapterMemories.length > 0 ? revealedCount / chapterMemories.length : 1;
  const boost = isGlowing ? 1 : isActive ? 0.45 : 0;

  /**
   * Renders a visually distinct magical artifact unique to each trail stop.
   */
  const renderStationMagicalObject = () => {
    switch (chapter.id) {
      case 'forest-entrance':
        return (
          <group name="station-artifact-trailhead-lantern">
            <FloatingGoldenLantern
              position={[0, 1.85, 0.2]}
              scale={1.38}
              color="#ffd27d"
              phaseOffset={0.4}
              intensityBoost={boost}
            />
            <FloatingGoldenLantern
              position={[-0.95, 1.35, 0.35]}
              scale={0.78}
              color="#ffe09e"
              phaseOffset={1.9}
              intensityBoost={boost}
            />
            <MagicalButterfly
              center={[0.45, 2.0, 0.55]}
              radius={0.75}
              heightRange={0.35}
              speed={0.8}
              color="#ffde99"
              scale={1.1}
            />
          </group>
        );

      case 'memory-pathway':
        return (
          <group name="station-artifact-lantern-and-book">
            <FloatingGoldenLantern
              position={[-1.12, 2.15, 0.28]}
              scale={0.95}
              color="#ffd27d"
              phaseOffset={0.6}
              intensityBoost={boost}
            />
            <FloatingBook
              position={[1.18, 1.12, 0.42]}
              rotationY={-0.38}
              scale={1.08}
              phaseOffset={0.2}
              coverColor="#3f273c"
              glowColor="#ffd889"
              intensityBoost={boost}
            />
            <MagicalButterfly
              center={[0.92, 2.15, 0.48]}
              radius={0.65}
              heightRange={0.28}
              speed={0.85}
              phaseOffset={1.2}
              color="#ffd99a"
              scale={0.95}
            />
          </group>
        );

      case 'magical-playground':
        return (
          <group name="station-artifact-butterflies">
            <MagicalButterfly
              center={[0, 2.25, 0.55]}
              radius={1.25}
              heightRange={0.48}
              speed={0.92}
              phaseOffset={0}
              color="#9be4ff"
              scale={1.22}
            />
            <MagicalButterfly
              center={[-0.25, 1.75, 0.72]}
              radius={0.95}
              heightRange={0.4}
              speed={1.08}
              phaseOffset={2.1}
              color="#f2b8ff"
              scale={1.08}
            />
            <MagicalButterfly
              center={[0.35, 2.55, 0.35]}
              radius={1.05}
              heightRange={0.35}
              speed={0.78}
              phaseOffset={4.1}
              color="#ffe29a"
              scale={1.02}
            />
            <FloatingGoldenLantern
              position={[1.16, 1.65, 0.25]}
              scale={0.72}
              color="#c9b4ff"
              phaseOffset={2.6}
              intensityBoost={boost}
            />
          </group>
        );

      case 'wishing-tree':
        return (
          <group name="station-artifact-spirit-tree-and-books">
            <GlowingSpiritTree
              position={[-1.42, 0, -0.35]}
              scale={0.96}
              rotationY={0.42}
              blossomColor="#cbb8ff"
              intensityBoost={boost}
            />
            <FloatingBook
              position={[1.14, 1.24, 0.45]}
              rotationY={-0.5}
              scale={0.96}
              phaseOffset={1.1}
              coverColor="#243154"
              glowColor="#a8e2ff"
              intensityBoost={boost}
            />
            <FloatingBook
              position={[-0.95, 2.08, 0.42]}
              rotationY={0.45}
              scale={0.78}
              phaseOffset={2.9}
              coverColor="#482942"
              glowColor="#f4c7ff"
              intensityBoost={boost}
            />
          </group>
        );

      case 'fireworks-overlook':
      default:
        return (
          <group name="station-artifact-treasure-chest">
            <SmallTreasureChest
              position={[1.12, 0, 0.46]}
              rotationY={-0.42}
              scale={1.08}
              opened={isActive || isGlowing || revealedCount > 0}
              intensityBoost={boost}
            />
            <FloatingGoldenLantern
              position={[-1.12, 2.0, 0.28]}
              scale={0.92}
              color="#ffd27d"
              phaseOffset={1.5}
              intensityBoost={boost}
            />
            <FloatingGoldenLantern
              position={[1.18, 2.25, -0.15]}
              scale={0.74}
              color="#ffdf9b"
              phaseOffset={3.1}
              intensityBoost={boost}
            />
          </group>
        );
    }
  };

  return (
    <group
      name={`memory-station-${chapter.id}`}
      position={placement.position}
      rotation={[0, placement.rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(chapter.index);
        if (chapterMemories.length > 0) {
          memoryRegistry.openNextForChapter(chapter.id);
        }
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* Subtle reactive point light brightening the surrounding forest on reveal */}
      <pointLight
        ref={localLightRef}
        position={[0, 1.85, 0.85]}
        color={chapter.accentHex}
        intensity={1.2}
        distance={7.5}
        decay={2}
      />

      {/* Expanding reactive ground aura ring */}
      <mesh
        ref={floorRingRef}
        position={[0, 0.04, 0.08]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[0.88, 1.12, 36]} />
        <meshBasicMaterial
          ref={floorRingMatRef}
          color={chapter.accentHex}
          transparent
          opacity={0.14}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Station-specific magical hero prop */}
      {renderStationMagicalObject()}

      {/* Stone plinth */}
      <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.96, 0.32, 0.58]} />
        <meshStandardMaterial color="#2b3346" roughness={0.86} metalness={0.05} />
      </mesh>

      {/* Thin glowing progress strip along front edge of plinth */}
      <mesh position={[0, 0.04, 0.3]}>
        <boxGeometry args={[0.82 * Math.max(0.08, progressFraction), 0.032, 0.025]} />
        <meshStandardMaterial
          color={allChapterRevealed ? '#8fd1a8' : '#f0b35e'}
          emissive={allChapterRevealed ? '#8fd1a8' : '#f0b35e'}
          emissiveIntensity={allChapterRevealed ? 1.4 : 0.9}
          roughness={0.25}
        />
      </mesh>

      {/* Trailhead shrine signpost when forest-entrance hosts 0 photos */}
      {isTrailhead ? (
        <group position={[0, 0, 0]}>
          <mesh position={[0, 0.72, 0]} castShadow>
            <cylinderGeometry args={[0.075, 0.11, 0.88, 7]} />
            <meshStandardMaterial color="#2e241d" roughness={0.88} metalness={0.12} />
          </mesh>
          <mesh position={[0, 1.12, 0.04]} castShadow>
            <boxGeometry args={[1.38, 0.44, 0.07]} />
            <meshStandardMaterial color="#211d1a" roughness={0.76} metalness={0.18} />
          </mesh>
          <Text
            position={[0, 1.19, 0.085]}
            fontSize={0.078}
            color="#f0b35e"
            anchorX="center"
            anchorY="middle"
            letterSpacing={0.08}
          >
            CHAPTER 3
          </Text>
          <Text
            position={[0, 1.03, 0.085]}
            fontSize={0.092}
            color="#f5efe4"
            anchorX="center"
            anchorY="middle"
          >
            The Memory Trail
          </Text>
        </group>
      ) : (
        <>
          {/* Support pedestal column */}
          <mesh position={[0, 0.84, 0]} castShadow>
            <boxGeometry args={[0.14, 1.06, 0.14]} />
            <meshStandardMaterial color="#1d2433" roughness={0.42} metalness={0.84} />
          </mesh>

          {/* Pivoting animated upper frame assembly */}
          <group ref={framePivotRef}>
            {/* Soft warm halo plane behind frame during Step 4 glow */}
            <mesh position={[0, 1.38 + frameDims.h * 0.5, -0.06]}>
              <planeGeometry args={[frameDims.w + 1.15, frameDims.h + 1.15]} />
              <meshBasicMaterial
                ref={haloMatRef}
                color={chapter.accentHex}
                transparent
                opacity={0.05}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </mesh>

            {/* Outer brass frame */}
            <mesh position={[0, 1.38 + frameDims.h * 0.5, 0]} castShadow>
              <boxGeometry args={[frameDims.w + 0.14, frameDims.h + 0.14, 0.08]} />
              <meshStandardMaterial
                color={isGlowing ? '#f0be74' : isActive ? '#cfa05e' : '#6c655c'}
                roughness={0.28}
                metalness={0.88}
              />
            </mesh>

            {/* Backing slate surface or live aspect-preserved photograph texture */}
            <mesh position={[0, 1.38 + frameDims.h * 0.5, 0.045]}>
              <planeGeometry args={[frameDims.w, frameDims.h]} />
              {photoTexture ? (
                <meshBasicMaterial map={photoTexture} />
              ) : (
                <meshStandardMaterial
                  color={isGlowing ? '#24314f' : isActive ? '#1b2740' : '#121a2b'}
                  roughness={0.72}
                  metalness={0.12}
                />
              )}
            </mesh>

            {/* Glowing top accent rail */}
            <mesh position={[0, 1.38 + frameDims.h + 0.09, 0.02]}>
              <boxGeometry args={[frameDims.w + 0.08, 0.032, 0.045]} />
              <meshStandardMaterial
                ref={railMatRef}
                color={accent}
                emissive={accent}
                emissiveIntensity={0.6}
                roughness={0.22}
              />
            </mesh>

            {/* Engraved slot label when no real image is loaded yet */}
            {!photoTexture && (
              <group position={[0, 1.38 + frameDims.h * 0.5, 0.055]}>
                <Text
                  position={[0, 0.24, 0]}
                  fontSize={0.11}
                  color={accent}
                  anchorX="center"
                  anchorY="middle"
                  letterSpacing={0.08}
                >
                  {chapter.chapterNumber}
                </Text>
                <Text
                  position={[0, 0.01, 0]}
                  fontSize={0.088}
                  color="#f5efe4"
                  maxWidth={frameDims.w - 0.16}
                  textAlign="center"
                  anchorX="center"
                  anchorY="middle"
                >
                  {`${revealedCount} / ${chapterMemories.length} memories`}
                </Text>
                <Text
                  position={[0, -0.22, 0]}
                  fontSize={0.068}
                  color="#b3bdcf"
                  maxWidth={frameDims.w - 0.16}
                  textAlign="center"
                  anchorX="center"
                  anchorY="middle"
                >
                  {isGlowing ? 'Revealing memory…' : 'Tap to reveal'}
                </Text>
              </group>
            )}
          </group>
        </>
      )}

      {/* Orbiting golden reveal spark motes */}
      <group ref={sparksGroupRef} visible={false}>
        {sparkSeeds.map((_, idx) => (
          <mesh key={idx}>
            <sphereGeometry args={[0.042, 8, 8]} />
            <meshBasicMaterial
              color={idx % 2 === 0 ? '#f6cf93' : '#fff0cf'}
              transparent
              opacity={0.92}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}
