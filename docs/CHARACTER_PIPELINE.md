# Character Asset Pipeline — Sreejith & Aswathy

> **Important Note on External 3D Asset Production**
> This web-application environment cannot sculpt, texture, rig, or export feature-film-grade humanoid skeletal `.glb` files from photographs. Therefore, both final characters **must be produced in an external 3D DCC pipeline** (e.g., Blender, Maya, Character Creator, or commissioned stylized 3D artist) using the reviewed specifications below, then exported to the exact file paths established here.

---

## 1. Required Output File Paths

| Character | Output GLB Path | Runtime URL | Target Height |
| --- | --- | --- | --- |
| **Sreejith** | `public/assets/characters/sreejith.glb` | `/assets/characters/sreejith.glb` | `1.74 m` |
| **Aswathy** | `public/assets/characters/aswathy.glb` | `/assets/characters/aswathy.glb` | `1.63 m` |

You can test exported `.glb` files immediately inside the running app via **Assets → Characters → Test Local GLB** before committing them to `public/assets/characters/`.

---

## 2. Art Direction & Reviewed Likeness Specifications

**Global Visual Direction:** Stylized modern animated feature-film proportions (`~5.5–6` heads tall), soft subsurface skin warmth, expressive dark eyes with clear specular catchlights, matte cloth roughness contrasting against subtle metallic accents (gold jewelry, watch bezels), and clean silhouettes that read beautifully against twilight lantern light.

### Sreejith
- **Reference Photograph Reviewed:** `public/assets/aistudio/1758129940882_1__d4db0449.jpg`
- **Recognizable Features:**
  - Rounded-square jawline framed cleanly by a neatly trimmed full beard and connected mustache
  - Thick, gently arched dark eyebrows matching the calm, warm expression in the reference
  - Expressive dark brown eyes with bright catchlights and relaxed lower lids when smiling
  - Balanced nose bridge and natural full lower lip suited to warm grins and subtle smirks
- **Hair & Facial Hair:** Short, dense jet-black hair swept lightly to the left side with natural volume along the front hairline; neatly sculpted full beard with soft fade along the cheekbones.
- **Skin Tone:** Warm medium-olive South Asian skin tone with subtle peach-amber warmth under lantern key light.
- **Expression Direction:** Grounded, friendly, observant warmth — relaxed smile at idle, bright open laugh during stops, gentle brow lift when pointing or surprised.
- **Casual Adventure Outfit:**
  - Rolled-sleeve sage-slate cotton canvas overshirt (`#3d5259`)
  - Warm ivory knit crewneck inner tee (`#ede4d5`)
  - Relaxed charcoal-navy tapered chinos (`#232c3d`)
  - Matte espresso-brown lace-up walking boots (`#4a372b`)
- **Personal Details to Preserve:**
  - Thin crimson-red woven thread bracelet (kalava) on right wrist (`#b8423a`)
  - Minimal matte-black rounded-square smartwatch on left wrist

### Aswathy
- **Reference Photograph Reviewed:** `public/assets/aistudio/20261216_132421_929c9114.jpg`
- **Recognizable Features:**
  - Warm oval face shape with soft rounded cheeks accentuated when smiling
  - Bright, expressive dark brown eyes with defined arched eyebrows and warm lash definition
  - Natural cheerful smile warmth matching the reference portrait
  - Small understated dark-red bindi centered subtly above the brow line
- **Hair:** Dark jet-black curly/wavy hair gathered in a soft half-up style at the crown with airy curls flowing behind the shoulders (preserve lively outer curl silhouette rather than flat smooth geometry).
- **Skin Tone:** Warm medium-golden South Asian skin tone with soft rose warmth on cheeks.
- **Expression Direction:** Cheerful, bright, and expressive — inviting smile at idle, lively eyes during laughs, animated open-eyed wonder on photo reveals and New Year fireworks.
- **Complementary Casual Adventure Outfit** *(no office lanyard or ID badge)*:
  - Flowing warm berry-crimson midi dress / kurta silhouette (`#9e2636`) with subtle antique-gold & pine-leaf neckline embroidery (`#cfa05e`)
  - Cozy cropped warm-oatmeal knit cardigan or shawl layer for evening air (`#dfd2c0`)
  - Comfortable warm-tan ankle boots or strapped flats for trail walking (`#6e4d3a`)
- **Personal Details to Preserve:**
  - Small antique-gold jhumka earrings (optional secondary bone or subtle sway)
  - Delicate thin gold chain with tiny heart pendant
  - Small square rose-gold wristwatch with brown leather strap on left wrist

---

## 3. Technical GLB Import Requirements

| Specification | Target |
| --- | --- |
| Format | glTF 2.0 Binary (`.glb`) |
| Geometry Compression | Draco (`DRACOLoader` enabled in `gltfLoaderConfig.ts`) |
| Texture Compression | KTX2/Basis Universal or embedded WebP (`≤ 1024×1024`) |
| Triangle Budget | `≤ 15,000` triangles per character |
| File Size Budget | `≤ 2.5 MB` per character (with all 9 animation clips embedded) |
| Coordinate System | Right-handed, **Y-up**, facing **+Z forward** |
| Origin / Pivot | `(0, 0, 0)` centered cleanly between both feet at ground plane (`y = 0`) |
| Skeleton | Standard humanoid rig (`≤ 65` bones, Mixamo-compatible or simplified Rigify game rig) |
| Skinning | Normalized vertex weights (`≤ 4` bone influences per vertex) |
| Materials | PBR `MeshStandardMaterial` (metallic-roughness workflow, non-flat roughness variation) |

### Required Core Bones
`Hips`, `Spine`, `Spine1`, `Neck`, `Head`, `LeftShoulder`, `LeftArm`, `LeftForeArm`, `LeftHand`, `RightShoulder`, `RightArm`, `RightForeArm`, `RightHand`, `LeftUpLeg`, `LeftLeg`, `LeftFoot`, `RightUpLeg`, `RightLeg`, `RightFoot`.

*(Optional secondary bones for Aswathy’s hair curls/earrings/dress hem are welcomed.)*

---

## 4. Required Skeletal Animation Clips (9 Clips)

All clips must be exported inside each character’s GLB (or remapped via `clipMap` in `src/data/experienceConfig.ts`):

| Canonical State | Accepted Clip Names (Case-Insensitive) | Loop | Duration | Story Usage |
| --- | --- | --- | --- | --- |
| `idle` | `Idle`, `Standing`, `BreathIdle` | Yes | `2.5–4.0s` | Calm breathing & shift at stops |
| `walk` | `Walk`, `Walking`, `Stroll` | Yes | `1.0–1.3s` | **In-place** walk cycle (spline moves world transform) |
| `wave` | `Wave`, `Greet`, `HandWave` | No | `1.8–2.6s` | Prologue lantern gate greeting |
| `lookAround` | `LookAround`, `look_around`, `Look`, `Admire` | No | `2.8–4.0s` | Admiring lanterns & surroundings |
| `turnTowardPartner` | `TurnTowardPartner`, `turn_partner`, `TurnLook`, `LookAtFriend` | No | `1.5–2.2s` | Warm eye-contact pause between stops |
| `laugh` | `Laugh`, `Laughing`, `Giggle` | No | `2.0–3.2s` | Shared joy at funny memories |
| `point` | `Point`, `Pointing`, `GesturePoint` | No | `1.6–2.4s` | Drawing attention to revealed photos |
| `surprised` | `Surprised`, `Surprise`, `Whoa`, `Amazed` | No | `1.4–2.0s` | Delighted awe at reveals / fireworks |
| `celebrate` | `Celebrate`, `Cheer`, `Happy`, `Victory` | Yes | `2.2–3.5s` | New Year 2027 finale cheer |

---

## 5. Facial Expressions (Morph Targets / Blendshapes)

`CharacterRig.tsx` automatically detects and smoothly blends facial shape keys (plus a natural idle blink every `~2.8–5.0s`) when present on any mesh in the GLB:

| Expression Key | Accepted Shape Key Substrings |
| --- | --- |
| `smile` | `smile`, `mouthSmile`, `happy`, `joy` |
| `laugh` | `laugh`, `mouthOpenSmile`, `joy_wide` |
| `surprised` | `surprised`, `jawOpen`, `eyeWide`, `o_mouth` |
| `blink` | `blink`, `eyeBlinkLeft`, `eyeBlinkRight`, `eyesClosed` |
| `browRaise` | `browInnerUp`, `browUp`, `eyebrowRaise` |

If a supplied GLB omits morph targets, the validator reports a warning and the runtime falls back cleanly to skeletal head/body animation without errors.

---

## 6. Optimization & Verification Workflow

1. Export each rigged character with all 9 NLA tracks from Blender/Maya as a `.glb`.
2. Compress geometry and textures with `@gltf-transform/cli`:
   ```bash
   npx @gltf-transform/cli optimize sreejith-raw.glb public/assets/characters/sreejith.glb \
     --compress draco \
     --texture-compress webp \
     --texture-size 1024

   npx @gltf-transform/cli optimize aswathy-raw.glb public/assets/characters/aswathy.glb \
     --compress draco \
     --texture-compress webp \
     --texture-size 1024
   ```
3. Preview both files live using **Assets → Characters → Test Local GLB** and confirm zero warnings in the live validation readout (triangle budget, bone count, origin grounding, clip matches, and morph targets).
4. Audition all 9 animation clips using the clip buttons in the drawer.
5. Once verified, set `modelUrl: '/assets/characters/sreejith.glb'` and `modelUrl: '/assets/characters/aswathy.glb'` inside `src/data/experienceConfig.ts`.
