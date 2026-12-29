# Architecture — A Little Journey Into 2027

## System Overview

The application decouples React UI overlays from the persistent WebGL canvas through a centralized, framework-agnostic `ExperienceController` (implemented as an external store consumed via React 19 `useSyncExternalStore`).

```text
┌──────────────────────────────────────────────────────────────────────┐
│                         src/data/ (Single Source)                    │
│   experienceConfig.ts   ·   assetManifest.ts   ·   types/experience  │
└───────────────────────────────────┬──────────────────────────────────┘
                                    │
                                    ▼
┌──────────────────────────────────────────────────────────────────────┐
│                   ExperienceController (Singleton)                   │
│   • Active chapter & spline progress [0..1]                          │
│   • Mode: intro | playing | paused | manual | finale                 │
│   • Actor poses & target skeletal clips (sreejith, aswathy)          │
│   • Camera preset & GSAP transition counter                          │
│   • AudioEngine (chime cues + optional soundtrack URL)               │
│   • Loading lifecycle & live asset status registry                   │
│   • WebGL capability tier & fallback toggle                          │
└───────────────────┬──────────────────────────────────┬───────────────┘
                    │                                  │
                    ▼                                  ▼
┌────────────────────────────────────┐  ┌──────────────────────────────┐
│   Persistent R3F <Canvas>          │  │   Semantic DOM HUD Shell     │
│   • LightingRig (Lightformer IBL)  │  │   • LoadingScreen            │
│   • EnvironmentStage (spline path) │  │   • TopBar                   │
│   • MemoryStopAnchor (x5)          │  │   • ChapterPanel             │
│   • CharacterRig (GLB + Mixer)     │  │   • ControlDock (collapsible)│
│   • CameraRig (GSAP + OrbitCtrl)   │  │   • AssetManifestDrawer      │
└────────────────────────────────────┘  │   • WebGLFallback (2D mode)  │
                                        └──────────────────────────────┘
```

## Core Design Principles

### 1. Single Spline Coordinate System
All world placement derives from `STORY_CURVE` (`THREE.CatmullRomCurve3`) constructed from `EXPERIENCE_CONFIG.pathWaypoints` in `src/utils/splinePath.ts`:
- Stone trail ribbon and edging geometry
- Composite waymarker lanterns
- Chapter frame pedestals (`MemoryStopAnchor`)
- Side-by-side actor positions and facing tangents (`laneOffset: -0.68 / +0.68`)
- Camera `follow` and `stop-focus` keyframes

Updating waypoints automatically keeps every actor, lantern, frame, and camera synchronized.

### 2. Persistent 3D Canvas
`<ExperienceCanvas />` renders outside transient UI states (drawers, chapter panels, control dock toggles). Re-renders in HUD components never tear down or recreate the WebGL context.

### 3. GLB Character Rig Slots (No Fake Final Avatars)
`src/scene/components/CharacterRig.tsx` is built for real rigged GLB files:
- Shared `GLTFLoader` configured with `DRACOLoader` and `KTX2Loader` (`src/scene/loaders/gltfLoaderConfig.ts`)
- Cached promise loader (`gltfCache`) preventing duplicate fetches
- `THREE.AnimationMixer` with smooth `0.35s` crossfade transitions between canonical states (`idle`, `walk`, `wave`, `celebrate`)
- Per-character `clipMap` aliases so Mixamo, Blender, or custom rig clip names map without editing component code
- React `ErrorBoundary` + `Suspense` around every slot
- Honest **Awaiting Rig Marker** (brass footprint ring + facing chevron) while `modelUrl` is `null` or fails to load

### 4. Performance & Software WebGL Guardrails
`detectWebGLCapabilities()` probes WebGL support, renderer string (SwiftShader, llvmpipe, WARP), `MAX_TEXTURE_SIZE`, viewport size, and `prefers-reduced-motion`:
- `isSoftwareGl` scales **only** rendering cost (`dpr: 1`, `antialias: false`, `shadows: false`, `enableDamping: false`) while preserving identical scene geometry and UI.
- Procedural textures (`CanvasTexture`) avoid 404s and set `SRGBColorSpace` on albedo maps with linear `NoColorSpace` on roughness maps.
- Repeated pines use `THREE.InstancedMesh` with per-instance scale/tint variation and `computeBoundingSphere()`.
- `THREE.Vector3` scratch objects are pre-allocated at module scope inside `splinePath.ts` and `CameraRig.tsx` to eliminate per-frame GC allocation.
- Overlays avoid CSS `backdrop-filter` over the WebGL canvas so software WebGL frames never stall.

### 5. WebGL Context Loss & 2D Fallback
- `webglcontextlost` and `webglcontextrestored` listeners attach directly to the canvas DOM element.
- If WebGL is unavailable, context is lost, or the user toggles **2D View**, `<WebGLFallback />` renders an accessible, responsive storyboard driven by the exact same `EXPERIENCE_CONFIG` data.

### 6. Stage 2 Roadmap (Next Passes)
1. Plug in final rigged & compressed GLB character models (`sreejith.glb`, `aswathy.glb`).
2. Wire uploaded chapter photographs into animated 3D reveal cards synced with stop arrival and lighting cues.
3. Add New Year 2027 finale scene (custom sky fireworks particle burst, warm clearing lighting shift, synchronized celebrate animation clips).
4. Add custom ambient soundtrack and optional scroll-driven narrative mode.
