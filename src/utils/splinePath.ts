import * as THREE from 'three';
import { EXPERIENCE_CONFIG } from '../data/experienceConfig';
import type { Vec3Tuple } from '../types/experience';

const _point = new THREE.Vector3();
const _tangent = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

/**
 * Shared CatmullRomCurve3 built from `EXPERIENCE_CONFIG.pathWaypoints`.
 * Keeping one curve guarantees lanterns, pedestals, actors, and cameras stay aligned.
 */
export const STORY_CURVE = new THREE.CatmullRomCurve3(
  EXPERIENCE_CONFIG.pathWaypoints.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
  false,
  'catmullrom',
  0.5,
);

/**
 * Continuous deterministic ground height function.
 * The walking corridor stays flat (y = 0) along the spline while gentle hills
 * rise gracefully toward the outer edges to avoid a flat void floor.
 */
export function groundHeightAt(x: number, z: number): number {
  const sampleZ = THREE.MathUtils.clamp(z, -44, 16);
  const t = THREE.MathUtils.mapLinear(sampleZ, 14, -42, 0, 1);
  STORY_CURVE.getPointAt(THREE.MathUtils.clamp(t, 0, 1), _point);

  const dx = x - _point.x;
  const dz = z - _point.z;
  const distFromPath = Math.hypot(dx, dz);

  // Smooth bank starting well outside the stone trail width
  const corridorFlatRadius = 3.2;
  if (distFromPath <= corridorFlatRadius) return 0;

  const bank = Math.max(0, distFromPath - corridorFlatRadius);
  const gentleRoll =
    Math.sin(x * 0.14 + 0.4) * Math.cos(z * 0.11 - 0.3) * 0.5 + 0.5;
  return Math.min(8.5, Math.pow(bank * 0.13, 1.55) * (0.9 + gentleRoll * 1.4));
}

export interface SplinePose {
  position: Vec3Tuple;
  rotationY: number;
  tangent: Vec3Tuple;
  right: Vec3Tuple;
}

/**
 * Samples world position, heading, tangent, and lateral right vector along the trail.
 * Uses module-scope scratch vectors to stay GC-free.
 */
export function sampleTrailPose(tNormalized: number, lateralOffset = 0): SplinePose {
  const t = THREE.MathUtils.clamp(tNormalized, 0, 1);
  STORY_CURVE.getPointAt(t, _point);
  STORY_CURVE.getTangentAt(t, _tangent).normalize();

  // Cross(tangent, up) gives the path's right-hand normal in Three.js Y-up coords
  _right.crossVectors(_tangent, _up).normalize();

  const x = _point.x + _right.x * lateralOffset;
  const z = _point.z + _right.z * lateralOffset;
  const y = Math.abs(lateralOffset) <= 2.4 ? 0 : groundHeightAt(x, z);

  // Facing direction along the spline tangent (+Z is forward default for GLB characters)
  const rotationY = Math.atan2(_tangent.x, _tangent.z);

  return {
    position: [x, y, z],
    rotationY,
    tangent: [_tangent.x, _tangent.y, _tangent.z],
    right: [_right.x, _right.y, _right.z],
  };
}

export interface ChapterAnchorPlacement {
  position: Vec3Tuple;
  rotationY: number;
}

/**
 * Computes the exact world transform of a chapter's photograph frame pedestal
 * so MemoryStopAnchor and both characters' photo-reveal look-at targets share
 * a single source of truth.
 */
export function getChapterAnchorPlacement(
  splineProgress: number,
  side: 'left' | 'right',
  lateralOffset: number,
): ChapterAnchorPlacement {
  const signedOffset = (side === 'right' ? 1 : -1) * lateralOffset;
  const pose = sampleTrailPose(splineProgress, signedOffset);
  const inwardTurn = side === 'right' ? -0.42 : 0.42;
  return {
    position: pose.position,
    rotationY: pose.rotationY + Math.PI + inwardTurn,
  };
}
