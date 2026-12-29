# Asset Supply & Optimization Checklist

This document lists every asset still needed to complete **A Little Journey Into 2027**. Live status is also visible inside the app via the **Assets** button in the top bar.

## 1. Required 3D Character Models

| Asset | Expected Path | Format | Triangle & Size Budget |
| --- | --- | --- | --- |
| Sreejith 3D Character | `public/assets/characters/sreejith.glb` | GLB (Draco + KTX2/WebP) | ≤ 15,000 tris · ≤ 2.5 MB · 1.74 m |
| Aswathy 3D Character | `public/assets/characters/aswathy.glb` | GLB (Draco + KTX2/WebP) | ≤ 15,000 tris · ≤ 2.5 MB · 1.63 m |

See **[`docs/CHARACTER_PIPELINE.md`](./CHARACTER_PIPELINE.md)** for full reviewed likeness descriptions, outfit palettes, skeletal bone lists, facial blendshape targets, and local GLB validation steps.

### Rigging & Export Requirements
- Origin `(0, 0, 0)` placed cleanly between the character's feet (`+Y` up, facing `+Z` forward; if facing `-Z`, set `headingOffsetRad: Math.PI` in `src/data/experienceConfig.ts`).
- Consistent stylized scale (`1.74 m` Sreejith, `1.63 m` Aswathy).
- Embedded PBR textures (max `1024×1024`, compressed to KTX2/WebP).
- Embedded skeletal animation clips mapped in `clipMap` (all 9 required):
  - `Idle`, `Walk` (in-place), `Wave`, `LookAround`, `TurnTowardPartner`, `Laugh`, `Point`, `Surprised`, `Celebrate`.

### Recommended GLB Optimization Command

Using `@gltf-transform/cli`:

```bash
npx @gltf-transform/cli optimize input.glb public/assets/characters/aswathy.glb \
  --compress draco \
  --texture-compress webp \
  --texture-size 1024
```

*(For KTX2/Basis textures, use `--texture-compress ktx2` and confirm decoder paths in `src/scene/loaders/gltfLoaderConfig.ts`.)*

## 2. Required Chapter Photographs

| Chapter | Expected Path | Aspect Ratio | Budget |
| --- | --- | --- | --- |
| Chapter 01 — First Light Along the Trail | `public/assets/photos/memory-01.webp` | `3:4` | 1024–1600px · ≤ 350 KB |
| Chapter 02 — Laughs Between the Pines | `public/assets/photos/memory-02.webp` | `4:3` | 1024–1600px · ≤ 350 KB |
| Chapter 03 — Quiet Conversations | `public/assets/photos/memory-03.webp` | `3:4` | 1024–1600px · ≤ 350 KB |
| Finale — Here Is to 2027 | `public/assets/photos/finale-2027.webp` | `1:1` | 1024–1600px · ≤ 350 KB |

Once placed in `public/assets/photos/`, update each chapter's `photo.src` in `src/data/experienceConfig.ts` (for example `src: '/assets/photos/memory-01.webp'`).

## 3. Optional Audio & Environment Upgrades

| Asset | Expected Path | Current Active Fallback |
| --- | --- | --- |
| Background Soundtrack | `public/assets/audio/twilight-theme.mp3` (MP3 128 kbps or OGG, ≤ 3 MB) | Subtle Web Audio chime cues on chapter change |
| Custom Lantern & Arch Props | `public/assets/models/props-pack.glb` (≤ 20k tris, ≤ 2 MB) | Procedural composite lanterns & iron arch gate |
| Custom Twilight HDRI | `public/assets/env/twilight-park.hdr` (1K equirectangular, ≤ 1.5 MB) | Procedural `<Environment>` with `<Lightformer>` panels |

## 4. Offline / Self-Hosted Decoder Note

By default, `src/scene/loaders/gltfLoaderConfig.ts` references official Draco (`gstatic`) and Basis (`jsdelivr`) decoder paths lazily only when a GLB URL is configured. For completely offline hosting, copy `node_modules/three/examples/jsm/libs/draco/gltf/` and `node_modules/three/examples/jsm/libs/basis/` into `public/decoders/` and update the two path constants.
