import { sampleTrailPose } from '../../../utils/splinePath';
import {
  GlowingFlowerCluster,
  HangingLanternPost,
  MossyBoulder,
  VolumetricLightBeam,
} from '../ForestProps';
import { StylizedTree } from '../StylizedTree';
import {
  FloatingBook,
  FloatingGoldenLantern,
  MagicalButterfly,
  SmallTreasureChest,
} from '../TrailMagicProps';

interface ZoneProps {
  beamOpacity: number;
}

/**
 * Zone 02: Memory Pathway (t ≈ 0.16 – 0.42)
 * Winding enchanted cobblestone trail lined with curved lantern posts,
 * floating golden lanterns, glowing blossom trees, magical butterflies,
 * a hovering book, and a small trailside treasure chest.
 */
export function MemoryPathway({ beamOpacity }: ZoneProps) {
  const lanternTs = [0.18, 0.25, 0.33, 0.4];
  const floatingLanternSpecs: Array<{ t: number; offset: number; y: number; color: string; phase: number }> = [
    { t: 0.2, offset: -1.9, y: 2.85, color: '#ffd480', phase: 0.2 },
    { t: 0.29, offset: 2.15, y: 3.1, color: '#ffdf9a', phase: 1.4 },
    { t: 0.35, offset: -1.75, y: 2.95, color: '#ffc970', phase: 2.8 },
    { t: 0.44, offset: 2.05, y: 3.25, color: '#ffd889', phase: 4.1 },
    { t: 0.62, offset: -2.1, y: 3.15, color: '#ffdf9a', phase: 5.0 },
  ];
  const flowerSpecs: Array<{ t: number; offset: number; color: string; scale: number }> = [
    { t: 0.19, offset: -2.4, color: '#9ce0ff', scale: 1.05 },
    { t: 0.22, offset: 2.55, color: '#ffd09c', scale: 1.1 },
    { t: 0.26, offset: -2.65, color: '#d5baff', scale: 0.95 },
    { t: 0.31, offset: 2.4, color: '#9ce0ff', scale: 1.0 },
    { t: 0.36, offset: -2.5, color: '#ffd59c', scale: 1.12 },
    { t: 0.39, offset: 2.6, color: '#d5baff', scale: 0.95 },
  ];

  const beamPose = sampleTrailPose(0.28, 0);
  const trailBookPose = sampleTrailPose(0.34, 2.35);
  const trailChestPose = sampleTrailPose(0.42, -2.6);
  const butterflyA = sampleTrailPose(0.24, 0.3);
  const butterflyB = sampleTrailPose(0.39, -0.4);
  const butterflyC = sampleTrailPose(0.64, 0.5);

  return (
    <group name="zone-memory-pathway">
      {/* Winding lantern ribbon */}
      {lanternTs.map((t, i) => {
        const side = i % 2 === 0 ? -1 : 1;
        const pose = sampleTrailPose(t, side * 2.25);
        return (
          <HangingLanternPost
            key={i}
            position={pose.position}
            rotationY={pose.rotationY + (side === -1 ? Math.PI * 0.5 : -Math.PI * 0.5)}
            glowColor={i % 2 === 0 ? '#f4b65f' : '#ffcf86'}
          />
        );
      })}

      {/* Floating golden lanterns drifting overhead along the Memory Trail */}
      {floatingLanternSpecs.map((spec, idx) => {
        const pose = sampleTrailPose(spec.t, spec.offset);
        return (
          <FloatingGoldenLantern
            key={`float-lantern-${idx}`}
            position={[pose.position[0], spec.y, pose.position[2]]}
            scale={0.86}
            color={spec.color}
            phaseOffset={spec.phase}
          />
        );
      })}

      {/* Glowing flower clusters along both verges */}
      {flowerSpecs.map((spec, idx) => {
        const pose = sampleTrailPose(spec.t, spec.offset);
        return (
          <GlowingFlowerCluster
            key={idx}
            position={pose.position}
            color={spec.color}
            scale={spec.scale}
          />
        );
      })}

      {/* Fluttering magical butterflies weaving across the trail */}
      <MagicalButterfly
        center={[butterflyA.position[0], 1.95, butterflyA.position[2]]}
        radius={1.45}
        heightRange={0.55}
        speed={0.72}
        phaseOffset={0.5}
        color="#a6e4ff"
        scale={1.08}
      />
      <MagicalButterfly
        center={[butterflyB.position[0], 2.15, butterflyB.position[2]]}
        radius={1.35}
        heightRange={0.48}
        speed={0.84}
        phaseOffset={2.2}
        color="#ffdf94"
        scale={1.0}
      />
      <MagicalButterfly
        center={[butterflyC.position[0], 2.0, butterflyC.position[2]]}
        radius={1.5}
        heightRange={0.5}
        speed={0.78}
        phaseOffset={3.8}
        color="#ddb8ff"
        scale={1.05}
      />

      {/* Trailside floating enchanted book & small keepsake treasure chest */}
      <FloatingBook
        position={[trailBookPose.position[0], 1.38, trailBookPose.position[2]]}
        rotationY={trailBookPose.rotationY + Math.PI * 0.6}
        scale={0.88}
        phaseOffset={1.6}
        coverColor="#322848"
        glowColor="#ffd889"
      />
      <SmallTreasureChest
        position={trailChestPose.position}
        rotationY={trailChestPose.rotationY + 0.85}
        scale={0.76}
      />

      {/* Mossy boulders grounding the path bends */}
      <MossyBoulder position={sampleTrailPose(0.21, -3.5).position} scale={1.1} rotationY={0.8} />
      <MossyBoulder position={sampleTrailPose(0.32, 3.6).position} scale={0.92} rotationY={2.4} />
      <MossyBoulder position={sampleTrailPose(0.38, -3.8).position} scale={0.85} rotationY={1.3} />

      {/* Large stylized glowing canopy trees bordering the Memory Pathway */}
      <StylizedTree
        position={sampleTrailPose(0.22, -6.2).position}
        scale={1.32}
        rotationY={1.1}
        foliageColor="#1c3a46"
        foliageHighlight="#2d5762"
        glowBlossoms
        glowColor="#ffcf88"
      />
      <StylizedTree
        position={sampleTrailPose(0.29, 6.0).position}
        scale={1.24}
        rotationY={2.7}
        foliageColor="#244247"
        foliageHighlight="#36625f"
        glowBlossoms
        glowColor="#9ce0ff"
      />
      <StylizedTree
        position={sampleTrailPose(0.37, -5.8).position}
        scale={1.18}
        rotationY={0.3}
        foliageColor="#1e3c48"
        foliageHighlight="#315c64"
        glowBlossoms
        glowColor="#d4baff"
      />

      {/* Soft moonlight shaft grazing the memory frame */}
      <VolumetricLightBeam
        position={[beamPose.position[0] - 1.2, 6.8, beamPose.position[2]]}
        rotation={[0.18, 0.25, -0.22]}
        color="#d7e4ff"
        opacity={beamOpacity * 0.95}
        topRadius={0.6}
        bottomRadius={3.4}
        height={14}
      />
    </group>
  );
}
