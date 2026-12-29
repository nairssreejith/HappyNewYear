import type { AssetManifestItem } from '../types/experience';
import { EXPERIENCE_CONFIG } from './experienceConfig';
import { FRAME_TYPE_META, MEMORIES_CONFIG } from './memories';

/**
 * Builds the live asset registry derived from `EXPERIENCE_CONFIG` and the
 * centralized `MEMORIES_CONFIG` registry. Nothing is faked as loaded:
 * assets without supplied files report `awaiting-asset` honestly.
 */
export function buildInitialAssetManifest(): Record<string, AssetManifestItem> {
  const items: AssetManifestItem[] = [
    // Approved 2.5D transparent cartoon character sprites
    {
      id: 'char-sreejith',
      label: 'Sreejith Character Sprite (2.5D)',
      category: 'character',
      expectedPath: EXPERIENCE_CONFIG.characters.sreejith.expectedPath,
      required: true,
      status: EXPERIENCE_CONFIG.characters.sreejith.modelUrl ? 'loading' : 'awaiting-asset',
      formatSpec: 'Transparent RGBA PNG (1024×1536, 2:3 exact aspect)',
      budgetNote: '1.74 m tall · GSAP 2.5D animated billboard',
      notes:
        'Approved cartoon sprite rendered directly with yaw-only billboarding, ambient tinting, and alternating footstep shadows.',
      runtimeUrl: EXPERIENCE_CONFIG.characters.sreejith.modelUrl,
    },
    {
      id: 'char-aswathy',
      label: 'Aswathy Character Sprite (2.5D)',
      category: 'character',
      expectedPath: EXPERIENCE_CONFIG.characters.aswathy.expectedPath,
      required: true,
      status: EXPERIENCE_CONFIG.characters.aswathy.modelUrl ? 'loading' : 'awaiting-asset',
      formatSpec: 'Transparent RGBA PNG (1024×1536, 2:3 exact aspect)',
      budgetNote: '1.63 m tall · GSAP 2.5D animated billboard',
      notes:
        'Approved cartoon sprite rendered directly with yaw-only billboarding, ambient tinting, and alternating footstep shadows.',
      runtimeUrl: EXPERIENCE_CONFIG.characters.aswathy.modelUrl,
    },

    // Optional environment upgrades (procedural stage is live today)
    {
      id: 'env-lantern-props',
      label: 'Custom Lantern & Arch Props (Optional)',
      category: 'environment',
      expectedPath: 'public/assets/models/props-pack.glb',
      required: false,
      status: 'procedural-ready',
      formatSpec: 'GLB (Meshopt or Draco)',
      budgetNote: '≤ 20k tris total · ≤ 2 MB',
      notes: 'Procedural composite lanterns and pine silhouettes are active as the base stage.',
      runtimeUrl: null,
    },
    {
      id: 'tex-stage-procedural',
      label: 'Stone Path & Ground Albedo Maps',
      category: 'texture',
      expectedPath: 'Generated in code (proceduralTextures.ts)',
      required: false,
      status: 'procedural-ready',
      formatSpec: '512px CanvasTexture (SRGBColorSpace)',
      budgetNote: '0 KB network download',
      notes: 'Zero-404 procedural maps active until custom KTX2 PBR textures are supplied.',
      runtimeUrl: null,
    },
    {
      id: 'tex-env-hdr',
      label: 'Custom Twilight HDRI (Optional)',
      category: 'texture',
      expectedPath: 'public/assets/env/twilight-park.hdr',
      required: false,
      status: 'procedural-ready',
      formatSpec: 'HDR / EXR (1K equirectangular)',
      budgetNote: '≤ 1.5 MB',
      notes: 'Procedural Lightformer studio rig provides live PBR reflections without external HDR.',
      runtimeUrl: null,
    },

    // Audio
    {
      id: 'audio-soundtrack',
      label: EXPERIENCE_CONFIG.soundtrack.title,
      category: 'audio',
      expectedPath: EXPERIENCE_CONFIG.soundtrack.expectedPath,
      required: false,
      status: EXPERIENCE_CONFIG.soundtrack.url ? 'loading' : 'awaiting-asset',
      formatSpec: 'MP3 (128 kbps) or OGG Vorbis',
      budgetNote: '≤ 3 MB (loopable, 90–150s)',
      notes: 'Soft Web Audio chime cues are active while the custom soundtrack awaits upload.',
      runtimeUrl: EXPERIENCE_CONFIG.soundtrack.url,
    },
  ];

  // Dynamically register every photograph from centralized MEMORIES_CONFIG
  const sortedMemories = [...MEMORIES_CONFIG].sort((a, b) => a.displayOrder - b.displayOrder);
  for (const memory of sortedMemories) {
    const frameMeta = FRAME_TYPE_META[memory.frameType];
    const chapter = EXPERIENCE_CONFIG.chapters.find((ch) => ch.id === memory.chapterId);
    items.push({
      id: `photo-${memory.id}`,
      label: `#${String(memory.displayOrder).padStart(2, '0')} · ${memory.subCaption ?? memory.id}`,
      category: 'photo',
      expectedPath: memory.expectedPath,
      required: true,
      status: memory.imageSrc ? 'loading' : 'awaiting-asset',
      formatSpec: `WebP or JPEG (${memory.orientationHint})`,
      budgetNote: '1024–1600px long edge · ≤ 350 KB',
      notes: `${frameMeta.label} in ${chapter?.title ?? memory.chapterId}.`,
      runtimeUrl: memory.imageSrc,
    });
  }

  return Object.fromEntries(items.map((item) => [item.id, item]));
}
