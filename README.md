# A Little Journey Into 2027

An interactive 3D New Year storytelling web application created by **Sreejith** for **Aswathy**, built with React 19, TypeScript, Vite, Three.js, React Three Fiber, `@react-three/drei`, GSAP, and Tailwind CSS.

> **Current Stage — Stage 1 Foundation**
> This repository establishes the production architecture, centralized experience controller, responsive HUD shell, loading screen, graceful 2D WebGL fallback, procedural twilight lantern stage, GLB skeletal rig slots, and asset manifest. Final character GLBs, personal photographs, and soundtrack audio are intentionally **not** faked with placeholder avatars or generic images.

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Start local dev server (port 3000)
npm run dev

# 3. Type-check
npm run lint

# 4. Build for production
npm run build

# 5. Preview production build locally
npm run preview
```

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `Space` | Walk / pause along the story trail |
| `←` / `→` | Jump to previous / next chapter stop |
| `H` | Collapse or expand the HUD controls |
| `Esc` | Close the Asset Manifest drawer |

## Key Documentation

- **[`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md)** — Modular scene design, centralized controller state machine, spline coordinate contract, camera choreography, and WebGL fallback strategy.
- **[`docs/ASSETS_CHECKLIST.md`](./docs/ASSETS_CHECKLIST.md)** — Every GLB character model, photograph, audio file, and optional texture still to be supplied, along with optimization commands (`gltf-transform`, Draco, KTX2, WebP).

## Customizing Content

All story copy, trail waypoints, chapter stops, character rig paths, camera presets, and soundtrack configuration live in one data-driven file:

```text
src/data/experienceConfig.ts
```

To plug in real assets once prepared:
1. Place optimized files under `public/assets/` matching the paths listed in `docs/ASSETS_CHECKLIST.md` (or click **Assets** in the app header).
2. Update `modelUrl`, `photo.src`, or `soundtrack.url` in `src/data/experienceConfig.ts` from `null` to `/assets/...`.
3. Rebuild and verify loading states inside the Asset Manifest drawer.
