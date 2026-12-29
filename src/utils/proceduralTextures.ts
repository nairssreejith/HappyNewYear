import * as THREE from 'three';

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export interface StageTextures {
  groundColor: THREE.CanvasTexture;
  groundRoughness: THREE.CanvasTexture;
  stonePathColor: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Generates zero-404 procedural CanvasTextures for the stage terrain, stepping
 * path, and soft radial actor contact shadow. All color/albedo maps use
 * SRGBColorSpace; roughness stays linear.
 */
export function createStageTextures(maxAnisotropy = 4): StageTextures {
  const rand = createSeededRandom(2027);

  // 1. Twilight moss/meadow ground albedo
  const groundCanvas = document.createElement('canvas');
  groundCanvas.width = 512;
  groundCanvas.height = 512;
  const gCtx = groundCanvas.getContext('2d');
  if (gCtx) {
    gCtx.fillStyle = '#141e30';
    gCtx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4200; i += 1) {
      const x = rand() * 512;
      const y = rand() * 512;
      const r = 1 + rand() * 5.5;
      const tone = 18 + Math.floor(rand() * 20);
      gCtx.fillStyle = `rgba(${tone}, ${tone + 10}, ${tone + 26}, ${0.14 + rand() * 0.2})`;
      gCtx.beginPath();
      gCtx.arc(x, y, r, 0, Math.PI * 2);
      gCtx.fill();
    }
  }
  const groundColor = new THREE.CanvasTexture(groundCanvas);
  groundColor.colorSpace = THREE.SRGBColorSpace;
  groundColor.wrapS = THREE.RepeatWrapping;
  groundColor.wrapT = THREE.RepeatWrapping;
  groundColor.repeat.set(16, 16);
  groundColor.anisotropy = maxAnisotropy;

  // 2. Ground roughness map (linear space)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 256;
  roughCanvas.height = 256;
  const rCtx = roughCanvas.getContext('2d');
  if (rCtx) {
    rCtx.fillStyle = '#d8d8d8';
    rCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2000; i += 1) {
      const x = rand() * 256;
      const y = rand() * 256;
      const s = 2 + rand() * 8;
      const v = 185 + Math.floor(rand() * 60);
      rCtx.fillStyle = `rgb(${v},${v},${v})`;
      rCtx.fillRect(x, y, s, s);
    }
  }
  const groundRoughness = new THREE.CanvasTexture(roughCanvas);
  groundRoughness.colorSpace = THREE.NoColorSpace;
  groundRoughness.wrapS = THREE.RepeatWrapping;
  groundRoughness.wrapT = THREE.RepeatWrapping;
  groundRoughness.repeat.set(12, 12);

  // 3. Cobblestone / gravel trail albedo
  const stoneCanvas = document.createElement('canvas');
  stoneCanvas.width = 512;
  stoneCanvas.height = 512;
  const sCtx = stoneCanvas.getContext('2d');
  if (sCtx) {
    sCtx.fillStyle = '#2c3446';
    sCtx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 360; i += 1) {
      const x = rand() * 512;
      const y = rand() * 512;
      const rx = 10 + rand() * 24;
      const ry = 8 + rand() * 18;
      const rot = rand() * Math.PI;
      const lum = 54 + Math.floor(rand() * 34);
      sCtx.save();
      sCtx.translate(x, y);
      sCtx.rotate(rot);
      sCtx.fillStyle = `rgba(${lum + 8}, ${lum + 6}, ${lum + 14}, 0.55)`;
      sCtx.beginPath();
      sCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      sCtx.fill();
      sCtx.restore();
    }
  }
  const stonePathColor = new THREE.CanvasTexture(stoneCanvas);
  stonePathColor.colorSpace = THREE.SRGBColorSpace;
  stonePathColor.wrapS = THREE.RepeatWrapping;
  stonePathColor.wrapT = THREE.RepeatWrapping;
  stonePathColor.repeat.set(1, 20);
  stonePathColor.anisotropy = maxAnisotropy;

  // 4. Soft radial contact shadow sprite texture
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const shCtx = shadowCanvas.getContext('2d');
  if (shCtx) {
    const grad = shCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, 'rgba(6, 9, 18, 0.72)');
    grad.addColorStop(0.55, 'rgba(6, 9, 18, 0.28)');
    grad.addColorStop(1, 'rgba(6, 9, 18, 0)');
    shCtx.fillStyle = grad;
    shCtx.fillRect(0, 0, 128, 128);
  }
  const contactShadow = new THREE.CanvasTexture(shadowCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;

  return {
    groundColor,
    groundRoughness,
    stonePathColor,
    contactShadow,
    dispose: () => {
      groundColor.dispose();
      groundRoughness.dispose();
      stonePathColor.dispose();
      contactShadow.dispose();
    },
  };
}
